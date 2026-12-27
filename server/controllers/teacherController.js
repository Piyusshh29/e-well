const db = require("../config/db");
const { buildTeacherAdvice } = require("../services/teacherAdvice");

const HIGH_STRESS = 7;
const MIN_GROUP = 3;
const TIME_SLOTS = ["Morning", "Afternoon", "Evening", "Night"];

const slotSql = `
  CASE
    WHEN EXTRACT(HOUR FROM s.created_at) BETWEEN 5 AND 11 THEN 'Morning'
    WHEN EXTRACT(HOUR FROM s.created_at) BETWEEN 12 AND 16 THEN 'Afternoon'
    WHEN EXTRACT(HOUR FROM s.created_at) BETWEEN 17 AND 20 THEN 'Evening'
    ELSE 'Night'
  END
`;

const workloadNote = (highCount, loggedCount, topTrigger) => {
  if (!loggedCount) {
    return "No stress logs this week yet.";
  }
  const share = highCount / loggedCount;
  if (share >= 0.4) {
    return "Many students have high stress. Reduce assignment load this week.";
  }
  if (topTrigger === "Work") {
    return "Work is the main trigger. Spread deadlines if you can.";
  }
  if (share >= 0.2) {
    return "Some students have high stress. Keep the load steady.";
  }
  return "Stress is in a manageable range. Keep the current load.";
};

const loadCampusOverview = async () => {
  const [studentsRes, latestRes, examRes, hotspotRes, dateRes, datedHotspotRes] = await Promise.all([
    db.query(`SELECT COUNT(*)::int AS count FROM users WHERE role = 'student'`),
    db.query(
      `SELECT DISTINCT ON (s.user_id)
          s.level,
          s.triggers,
          COALESCE(NULLIF(p.department, ''), 'Unset') AS department
       FROM stress_entries s
       JOIN users u ON u.id = s.user_id AND u.role = 'student'
       LEFT JOIN user_profiles p ON p.user_id = s.user_id
       WHERE s.created_at >= CURRENT_DATE - INTERVAL '6 days'
       ORDER BY s.user_id, s.created_at DESC`
    ),
    db.query(
      `SELECT COUNT(*)::int AS count
       FROM user_profiles p
       JOIN users u ON u.id = p.user_id
       WHERE u.role = 'student' AND COALESCE(p.exam_week, FALSE) = TRUE`
    ),
    db.query(
      `SELECT
          COALESCE(NULLIF(p.department, ''), 'Unset') AS department,
          ${slotSql} AS slot,
          COUNT(DISTINCT s.user_id)::int AS students,
          COUNT(*)::int AS logs,
          ROUND(AVG(s.level)::numeric, 1) AS average,
          COUNT(*) FILTER (WHERE s.level >= ${HIGH_STRESS})::int AS high
       FROM stress_entries s
       JOIN users u ON u.id = s.user_id AND u.role = 'student'
       LEFT JOIN user_profiles p ON p.user_id = s.user_id
       WHERE s.created_at >= CURRENT_DATE - INTERVAL '6 days'
       GROUP BY 1, 2`
    ),
    db.query(
      `SELECT
          TO_CHAR(DATE(s.created_at), 'YYYY-MM-DD') AS day,
          COALESCE(NULLIF(p.department, ''), 'Unset') AS department,
          COUNT(DISTINCT s.user_id)::int AS students,
          ROUND(AVG(s.level)::numeric, 1) AS average,
          COUNT(*) FILTER (WHERE s.level >= ${HIGH_STRESS})::int AS high
       FROM stress_entries s
       JOIN users u ON u.id = s.user_id AND u.role = 'student'
       LEFT JOIN user_profiles p ON p.user_id = s.user_id
       WHERE s.created_at >= CURRENT_DATE - INTERVAL '6 days'
       GROUP BY 1, 2
       ORDER BY 1, 2`
    ),
    db.query(
      `SELECT
          TO_CHAR(DATE(s.created_at), 'YYYY-MM-DD') AS day,
          COALESCE(NULLIF(p.department, ''), 'Unset') AS department,
          ${slotSql} AS slot,
          COUNT(DISTINCT s.user_id)::int AS students,
          ROUND(AVG(s.level)::numeric, 1) AS average,
          COUNT(*) FILTER (WHERE s.level >= ${HIGH_STRESS})::int AS high
       FROM stress_entries s
       JOIN users u ON u.id = s.user_id AND u.role = 'student'
       LEFT JOIN user_profiles p ON p.user_id = s.user_id
       WHERE s.created_at >= CURRENT_DATE - INTERVAL '6 days'
       GROUP BY 1, 2, 3`
    ),
  ]);

  const latest = latestRes.rows;
  const loggedCount = latest.length;
  const highCount = latest.filter((row) => Number(row.level) >= HIGH_STRESS).length;
  const avgStress = loggedCount
    ? Math.round((latest.reduce((sum, row) => sum + Number(row.level), 0) / loggedCount) * 10) / 10
    : null;

  const triggerCounts = {};
  latest.forEach((row) => {
    (row.triggers || []).forEach((trigger) => {
      triggerCounts[trigger] = (triggerCounts[trigger] || 0) + 1;
    });
  });
  const triggers = Object.entries(triggerCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5);

  const departments = {};
  latest.forEach((row) => {
    if (!departments[row.department]) {
      departments[row.department] = { department: row.department, logged: 0, high: 0, total: 0 };
    }
    departments[row.department].logged += 1;
    departments[row.department].total += Number(row.level);
    if (Number(row.level) >= HIGH_STRESS) departments[row.department].high += 1;
  });

  const departmentRows = Object.values(departments)
    .filter((row) => row.logged >= MIN_GROUP)
    .map((row) => ({
      department: row.department,
      logged: row.logged,
      high: row.high,
      average: Math.round((row.total / row.logged) * 10) / 10,
    }))
    .sort((a, b) => b.high - a.high || a.department.localeCompare(b.department));

  const examWeekCount = examRes.rows[0].count;
  const topTrigger = triggers[0]?.name || null;

  const hotspotCells = hotspotRes.rows
    .filter((row) => row.students >= MIN_GROUP)
    .map((row) => ({
      department: row.department,
      slot: row.slot,
      students: row.students,
      logs: row.logs,
      average: Number(row.average),
      high: row.high,
    }));

  const dateCells = dateRes.rows
    .filter((row) => row.students >= MIN_GROUP)
    .map((row) => ({
      day: row.day,
      department: row.department,
      students: row.students,
      average: Number(row.average),
      high: row.high,
    }));

  const datedCells = datedHotspotRes.rows
    .filter((row) => row.students >= MIN_GROUP)
    .map((row) => ({
      day: row.day,
      department: row.department,
      slot: row.slot,
      students: row.students,
      average: Number(row.average),
      high: row.high,
    }));

  const hotspotDepartments = [...new Set(hotspotCells.map((cell) => cell.department))].sort();
  const dateDays = [...new Set(dateCells.map((cell) => cell.day))].sort();
  const dateDepartments = [...new Set(dateCells.map((cell) => cell.department))].sort();
  const hottest = [...hotspotCells].sort(
    (a, b) => b.average - a.average || b.high - a.high || b.students - a.students
  )[0] || null;
  const datedHottest = [...datedCells].sort(
    (a, b) => b.average - a.average || b.high - a.high || b.students - a.students
  )[0] || null;

  const hotspotNote = datedHottest
    ? `${datedHottest.department} on ${datedHottest.day} ${datedHottest.slot.toLowerCase()} is the hotspot. Keep that time lighter.`
    : hottest
      ? `${hottest.department} ${hottest.slot.toLowerCase()} is the hotspot. Keep that time lighter.`
      : "Not enough logs yet to mark a hotspot.";

  return {
    students: studentsRes.rows[0].count,
    logged: loggedCount,
    highStress: highCount,
    averageStress: avgStress,
    examWeek: examWeekCount >= MIN_GROUP ? examWeekCount : null,
    departments: departmentRows,
    triggers,
    note: workloadNote(highCount, loggedCount, topTrigger),
    hotspot: {
      slots: TIME_SLOTS,
      departments: hotspotDepartments,
      cells: hotspotCells,
      hottest,
      days: dateDays,
      dateDepartments,
      dates: dateCells,
      datedHottest,
      note: hotspotNote,
    },
    private: true,
  };
};

const getCampusStress = async (req, res) => {
  try {
    const overview = await loadCampusOverview();
    res.json({ success: true, overview });
  } catch (error) {
    console.error("Campus stress error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to load campus stress.",
    });
  }
};

const getTeacherAdvice = async (req, res) => {
  try {
    const overview = await loadCampusOverview();
    const advice = await buildTeacherAdvice(overview);
    res.json({ success: true, advice });
  } catch (error) {
    console.error("Teacher advice error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to suggest next steps.",
    });
  }
};

module.exports = { getCampusStress, getTeacherAdvice };
