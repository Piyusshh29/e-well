import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Grid, Alert, Button, Collapse, Box, Typography } from "@mui/material";
import { Bedtime, LocalDrink, Mood, Psychology, ExpandMore, ExpandLess } from "@mui/icons-material";
import api from "../api";
import { getCampusOverview, clearCampusOverview } from "../campusCache";
import PageLoader from "../components/PageLoader";

import StatCard from "../components/StatCard";
import HealthChart from "../components/HealthChart";
import AppointmentCard from "../components/AppointmentCard";
import AIHealthCard from "../components/AIHealthCard";
import ActivityTimeline from "../components/ActivityTimeline";
import QuickActions from "../components/QuickActions";
import WellnessCoach from "../components/WellnessCoach";
import ExamWarningCard from "../components/ExamWarningCard";
import WindDownCard from "../components/WindDownCard";
import RecoveryPlanCard from "../components/RecoveryPlanCard";
import LateNightCard from "../components/LateNightCard";
import BuddyCard from "../components/BuddyCard";
import WelcomeHero from "../components/WelcomeHero";

function FutureverseEntry() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        p: { xs: 2, md: 2.5 },
        borderRadius: 4,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
      }}
    >
      <Typography variant="h6">Futureverse</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ my: 0.5 }}>
        See the next days if sleep or study changes.
      </Typography>
      <Button variant="contained" onClick={() => navigate("/futureverse")}>
        Open
      </Button>
    </Box>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState({
    sleep: "0",
    water: "0",
    mood: "Not Logged",
    stress: null,
  });
  const [weeklyHealth, setWeeklyHealth] = useState([]);
  const [upcomingAppointment, setUpcomingAppointment] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [examRisk, setExamRisk] = useState(null);
  const [campus, setCampus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMore, setShowMore] = useState(false);
  const userName = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null")?.full_name || "";
    } catch {
      return "";
    }
  })();

  const loadDashboard = async (forceCampus = false) => {
    try {
      const [statsResponse, campusResponse] = await Promise.all([
        api.get("/dashboard/stats"),
        getCampusOverview({ force: forceCampus }),
      ]);

      if (statsResponse.data.success) {
        if (statsResponse.data.stats) {
          setStats((previous) => ({
            ...previous,
            ...statsResponse.data.stats,
          }));
        }
        setWeeklyHealth(statsResponse.data.weeklyHealth || []);
        setUpcomingAppointment(statsResponse.data.upcomingAppointment || null);
        setRecentActivity(statsResponse.data.recentActivity || []);
        setExamRisk(statsResponse.data.examRisk || null);
      }

      if (campusResponse.data.success) {
        setCampus(campusResponse.data.overview);
        if (campusResponse.data.overview?.examRisk) {
          setExamRisk(campusResponse.data.overview.examRisk);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard stats.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const toggleExamWeek = async () => {
    try {
      const response = await api.post("/dashboard/exam-week", {
        exam_week: !examRisk?.examWeek,
      });
      if (response.data.success) {
        setExamRisk(response.data.examRisk);
        clearCampusOverview();
        await loadDashboard(true);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update exam week mode.");
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  const examNeedsAttention = Boolean(
    examRisk?.examWeek || examRisk?.band === "Watch" || examRisk?.band === "Needs support"
  );
  const lateNightActive = Boolean(campus?.lateNight?.active);
  const buddyNeedsAttention = Boolean(campus?.buddy?.incoming?.length);
  return (
    <Grid container spacing={3}>
      {error && (
        <Grid item xs={12}>
          <Alert severity="error">{error}</Alert>
        </Grid>
      )}

      <Grid item xs={12}>
        <WelcomeHero name={userName} examRisk={examRisk} stats={stats} />
      </Grid>

      <Grid item xs={12}>
        <FutureverseEntry />
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <StatCard title="Sleep" value={`${stats.sleep} hrs`} hint="Today" icon={<Bedtime />} accent="#7C3AED" />
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <StatCard title="Water" value={`${stats.water} L`} hint="Today" icon={<LocalDrink />} accent="#0D9488" />
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <StatCard title="Mood" value={stats.mood} hint="Latest check-in" icon={<Mood />} accent="#15803D" />
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <StatCard
          title="Stress"
          value={stats.stress ? `${stats.stress}/10` : "Not logged"}
          hint="Today"
          icon={<Psychology />}
          accent="#D97706"
        />
      </Grid>

      {examNeedsAttention && (
        <Grid item xs={12}>
          <ExamWarningCard examRisk={examRisk} onToggleExamWeek={toggleExamWeek} />
        </Grid>
      )}

      {lateNightActive && (
        <Grid item xs={12}>
          <LateNightCard lateNight={campus.lateNight} />
        </Grid>
      )}

      {campus?.windDown?.visible && (
        <Grid item xs={12} md={6}>
          <WindDownCard
            windDown={campus.windDown}
            onUpdated={(windDown) => setCampus((previous) => ({ ...previous, windDown }))}
          />
        </Grid>
      )}

      {campus?.recoveryPlan && (
        <Grid item xs={12} md={campus?.windDown?.visible ? 6 : 12}>
          <RecoveryPlanCard plan={campus.recoveryPlan} />
        </Grid>
      )}

      {buddyNeedsAttention && (
        <Grid item xs={12}>
          <BuddyCard buddy={campus?.buddy} examRisk={examRisk} onChanged={() => loadDashboard(true)} />
        </Grid>
      )}

      <Grid item xs={12}>
        <Button
          onClick={() => setShowMore((open) => !open)}
          endIcon={showMore ? <ExpandLess /> : <ExpandMore />}
          sx={{ px: 0 }}
        >
          {showMore ? "Hide extra tools" : "See more for today"}
        </Button>
      </Grid>

      <Grid item xs={12}>
        <Collapse in={showMore}>
          <Grid container spacing={3}>
            {!examNeedsAttention && examRisk && (
              <Grid item xs={12}>
                <ExamWarningCard examRisk={examRisk} onToggleExamWeek={toggleExamWeek} />
              </Grid>
            )}

            {campus?.lateNight?.enabled && !lateNightActive && (
              <Grid item xs={12}>
                <LateNightCard lateNight={campus.lateNight} />
              </Grid>
            )}

            {!buddyNeedsAttention && (
              <Grid item xs={12}>
                <BuddyCard buddy={campus?.buddy} examRisk={examRisk} onChanged={() => loadDashboard(true)} />
              </Grid>
            )}

            <Grid item xs={12} md={8}>
              <HealthChart data={weeklyHealth} />
            </Grid>

            <Grid item xs={12} md={4}>
              <AppointmentCard appointment={upcomingAppointment} />
            </Grid>

            <Grid item xs={12}>
              <WellnessCoach />
            </Grid>

            <Grid item xs={12} md={6}>
              <AIHealthCard />
            </Grid>

            <Grid item xs={12} md={6}>
              <ActivityTimeline activities={recentActivity} />
            </Grid>

            <Grid item xs={12}>
              <QuickActions />
            </Grid>
          </Grid>
        </Collapse>
      </Grid>
    </Grid>
  );
}
