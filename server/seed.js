const bcrypt = require("bcrypt");
const db = require("./config/db");

const DEMO_EMAIL = "demo@ewell.test";
const DEMO_PASSWORD = "ewelldemo";

const seed = async () => {
  try {
    const password = await bcrypt.hash(DEMO_PASSWORD, 10);
    const userResult = await db.query(
      `
      INSERT INTO users (full_name, email, password, role)
      VALUES ('Demo Student', $1, $2, 'student')
      ON CONFLICT (email)
      DO UPDATE SET full_name = EXCLUDED.full_name, password = EXCLUDED.password
      RETURNING id
      `,
      [DEMO_EMAIL, password]
    );
    const userId = userResult.rows[0].id;

    await db.query(
      `
      INSERT INTO user_profiles (user_id, age, height, weight, fitness_goals, exam_week, department, buddy_email, late_night_mode)
      VALUES ($1, 21, 172, 68, 'Sleep before exams and walk between classes', TRUE, 'CSE', 'buddy@ewell.test', TRUE)
      ON CONFLICT (user_id)
      DO UPDATE SET
        exam_week = TRUE,
        department = 'CSE',
        buddy_email = 'buddy@ewell.test',
        late_night_mode = TRUE
      `,
      [userId]
    );

    await db.query(
      `
      INSERT INTO user_rpg_stats (user_id, level, xp, hp, mp)
      VALUES ($1, 1, 40, 80, 60)
      ON CONFLICT (user_id) DO NOTHING
      `,
      [userId]
    );

    await db.query("DELETE FROM mood_entries WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM water_entries WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM sleep_entries WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM stress_entries WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM reminders WHERE user_id = $1", [userId]);

    const moods = ["Good", "Stressed", "Neutral", "Sad", "Good", "Stressed", "Happy"];
    const sleep = [
      [6.5, "Fair"],
      [5.5, "Poor"],
      [7, "Good"],
      [6, "Fair"],
      [8, "Excellent"],
      [5, "Poor"],
      [7.5, "Good"],
    ];

    for (let day = 6; day >= 0; day -= 1) {
      const mood = moods[6 - day];
      const [hours, quality] = sleep[6 - day];
      await db.query(
        `INSERT INTO mood_entries (user_id, mood, created_at)
         VALUES ($1, $2, CURRENT_DATE - ($3 || ' days')::interval + INTERVAL '9 hours')`,
        [userId, mood, day]
      );
      await db.query(
        `INSERT INTO sleep_entries (user_id, hours, quality, created_at)
         VALUES ($1, $2, $3, CURRENT_DATE - ($4 || ' days')::interval + INTERVAL '8 hours')`,
        [userId, hours, quality, day]
      );
      await db.query(
        `INSERT INTO water_entries (user_id, amount, created_at)
         VALUES ($1, 1, CURRENT_DATE - ($2 || ' days')::interval + INTERVAL '11 hours')`,
        [userId, day]
      );
      await db.query(
        `INSERT INTO stress_entries (user_id, level, triggers, created_at)
         VALUES ($1, $2, $3, CURRENT_DATE - ($4 || ' days')::interval + INTERVAL '18 hours')`,
        [userId, day % 2 === 0 ? 7 : 5, day % 2 === 0 ? ["Work", "Lack of Sleep"] : ["Work"], day]
      );
    }

    await db.query(
      `INSERT INTO reminders (user_id, title, medicine_name, dosage, remind_time, repeat_daily, notes)
       VALUES ($1, 'Morning tablet', 'Vitamin D', '1 tablet', '08:00', TRUE, 'After breakfast')`,
      [userId]
    );

    const staffPassword = await bcrypt.hash("ewellteacher", 10);
    const collegePassword = await bcrypt.hash("ewellcollege", 10);
    await db.query(
      `
      INSERT INTO users (full_name, email, password, role)
      VALUES ('Demo Teacher', 'teacher@ewell.test', $1, 'teacher')
      ON CONFLICT (email)
      DO UPDATE SET full_name = EXCLUDED.full_name, password = EXCLUDED.password, role = 'teacher'
      `,
      [staffPassword]
    );
    await db.query(
      `
      INSERT INTO users (full_name, email, password, role)
      VALUES ('College Office', 'college@ewell.test', $1, 'teacher')
      ON CONFLICT (email)
      DO UPDATE SET full_name = EXCLUDED.full_name, password = EXCLUDED.password, role = 'teacher'
      `,
      [collegePassword]
    );

    console.log(`Demo account ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
    console.log("Teacher account ready: teacher@ewell.test / ewellteacher");
    console.log("College account ready: college@ewell.test / ewellcollege");
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
};

seed();
