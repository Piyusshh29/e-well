import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Grid,
  LinearProgress,
  Typography,
} from "@mui/material";
import { Psychology } from "@mui/icons-material";
import api from "../api";
import PageHeader from "../components/PageHeader";
import PageLoader from "../components/PageLoader";
import StatCard from "../components/StatCard";
import SoftCard from "../components/SoftCard";

export default function TeacherDashboard() {
  const [overview, setOverview] = useState(null);
  const [advice, setAdvice] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/teacher/stress")
      .then((response) => {
        if (response.data.success) setOverview(response.data.overview);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Unable to load campus stress.");
      })
      .finally(() => setLoading(false));

    api.get("/teacher/advice")
      .then((response) => {
        if (response.data.success) setAdvice(response.data.advice);
      })
      .catch(() => {});
  }, []);

  if (loading) return <PageLoader />;

  return (
    <Box sx={{ maxWidth: 1100 }}>
      <PageHeader
        title="Campus stress"
        subtitle="Counts only. Student names stay private."
        icon={<Psychology />}
      />

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {overview && (
        <Grid container spacing={2}>
          <Grid item xs={6} md={3}>
            <StatCard title="Students" value={overview.students} hint="On campus" />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard title="Logged" value={overview.logged} hint="This week" />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard title="High stress" value={overview.highStress} hint="Score 7 or above" accent="#D97706" />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard
              title="Average"
              value={overview.averageStress == null ? "—" : overview.averageStress}
              hint="This week"
            />
          </Grid>

          <Grid item xs={12}>
            <SoftCard sx={{ p: 2.5 }}>
              <Typography variant="h6">Next steps</Typography>
              {!advice?.steps?.length ? (
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  Preparing suggestions from campus counts.
                </Typography>
              ) : (
                advice.steps.map((step) => (
                  <Typography key={step} color="text.secondary" sx={{ mt: 0.8 }}>
                    {step}
                  </Typography>
                ))
              )}
            </SoftCard>
          </Grid>

          <Grid item xs={12}>
            <SoftCard sx={{ p: 2.5 }}>
              <Typography variant="h6">Workload</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                {overview.note}
              </Typography>
              {overview.examWeek != null && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  {overview.examWeek} students are in exam week.
                </Typography>
              )}
            </SoftCard>
          </Grid>

          <Grid item xs={12} md={6}>
            <SoftCard sx={{ p: 2.5, height: "100%" }}>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Departments</Typography>
              {overview.departments.length === 0 ? (
                <Typography color="text.secondary">Not enough logs to show a department.</Typography>
              ) : (
                overview.departments.map((dept) => (
                  <Box key={dept.department} sx={{ mb: 1.5 }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                      <Typography variant="body2">{dept.department}</Typography>
                      <Typography variant="body2">{dept.high} high · {dept.logged} logged</Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={dept.logged ? Math.round((dept.high / dept.logged) * 100) : 0}
                      sx={{ height: 8, borderRadius: 4, mt: 0.6 }}
                    />
                  </Box>
                ))
              )}
            </SoftCard>
          </Grid>

          <Grid item xs={12}>
            <SoftCard sx={{ p: 2.5 }}>
              <Typography variant="h6">Hotspots</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                {overview.hotspot?.note || "Not enough logs yet to mark a hotspot."}
              </Typography>
              {!overview.hotspot?.departments?.length ? (
                <Typography color="text.secondary">Need more logs in a branch and time slot.</Typography>
              ) : (
                <Box sx={{ overflowX: "auto" }}>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: `120px repeat(${overview.hotspot.slots.length}, minmax(88px, 1fr))`,
                      gap: 1,
                      minWidth: 520,
                    }}
                  >
                    <Box />
                    {overview.hotspot.slots.map((slot) => (
                      <Typography key={slot} variant="body2" fontWeight={700} textAlign="center">
                        {slot}
                      </Typography>
                    ))}
                    {overview.hotspot.departments.map((department) => (
                      <Box key={department} sx={{ display: "contents" }}>
                        <Typography variant="body2" fontWeight={700} sx={{ alignSelf: "center" }}>
                          {department}
                        </Typography>
                        {overview.hotspot.slots.map((slot) => {
                          const cell = overview.hotspot.cells.find(
                            (item) => item.department === department && item.slot === slot
                          );
                          const hot = cell && overview.hotspot.hottest
                            && cell.department === overview.hotspot.hottest.department
                            && cell.slot === overview.hotspot.hottest.slot;
                          return (
                            <Box
                              key={`${department}-${slot}`}
                              sx={{
                                p: 1,
                                borderRadius: 2,
                                textAlign: "center",
                                border: "1px solid",
                                borderColor: hot ? "primary.main" : "divider",
                                bgcolor: !cell
                                  ? "transparent"
                                  : cell.average >= 7
                                    ? "rgba(217, 119, 6, 0.18)"
                                    : "rgba(15, 118, 110, 0.12)",
                              }}
                            >
                              <Typography variant="body2" fontWeight={800}>
                                {cell ? cell.average : "—"}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {cell ? `${cell.students} students` : "Hidden"}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Box>
                    ))}
                  </Box>
                </Box>
              )}
            </SoftCard>
          </Grid>

          <Grid item xs={12}>
            <SoftCard sx={{ p: 2.5 }}>
              <Typography variant="h6">Dates</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                Average stress by day and branch.
              </Typography>
              {!overview.hotspot?.days?.length ? (
                <Typography color="text.secondary">Need more logs to show a date.</Typography>
              ) : (
                <Box sx={{ overflowX: "auto" }}>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: `120px repeat(${overview.hotspot.dateDepartments.length}, minmax(88px, 1fr))`,
                      gap: 1,
                      minWidth: 420,
                    }}
                  >
                    <Box />
                    {overview.hotspot.dateDepartments.map((department) => (
                      <Typography key={department} variant="body2" fontWeight={700} textAlign="center">
                        {department}
                      </Typography>
                    ))}
                    {overview.hotspot.days.map((day) => (
                      <Box key={day} sx={{ display: "contents" }}>
                        <Typography variant="body2" fontWeight={700} sx={{ alignSelf: "center" }}>
                          {day}
                        </Typography>
                        {overview.hotspot.dateDepartments.map((department) => {
                          const cell = overview.hotspot.dates.find(
                            (item) => item.day === day && item.department === department
                          );
                          return (
                            <Box
                              key={`${day}-${department}`}
                              sx={{
                                p: 1,
                                borderRadius: 2,
                                textAlign: "center",
                                border: "1px solid",
                                borderColor: "divider",
                                bgcolor: !cell
                                  ? "transparent"
                                  : cell.average >= 7
                                    ? "rgba(217, 119, 6, 0.18)"
                                    : "rgba(15, 118, 110, 0.12)",
                              }}
                            >
                              <Typography variant="body2" fontWeight={800}>
                                {cell ? cell.average : "—"}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {cell ? `${cell.students} students` : "Hidden"}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Box>
                    ))}
                  </Box>
                </Box>
              )}
            </SoftCard>
          </Grid>

          <Grid item xs={12} md={6}>
            <SoftCard sx={{ p: 2.5, height: "100%" }}>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Main triggers</Typography>
              {overview.triggers.length === 0 ? (
                <Typography color="text.secondary">No triggers logged this week.</Typography>
              ) : (
                overview.triggers.map((trigger) => (
                  <Box key={trigger.name} sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                    <Typography variant="body2">{trigger.name}</Typography>
                    <Typography variant="body2">{trigger.count}</Typography>
                  </Box>
                ))
              )}
            </SoftCard>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
