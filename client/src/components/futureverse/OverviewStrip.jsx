import { Box, Chip, Grid, Typography } from "@mui/material";
import { glass, originLabel } from "./tokens";

function Stat({ label, value, detail, chip }) {
  return (
    <Box sx={{ ...glass, p: 2, height: "100%" }}>
      <Chip
        size="small"
        label={chip}
        sx={{
          mb: 1.25,
          height: 22,
          color: chip === "Sample" ? "#FDE68A" : "#A5F3FC",
          bgcolor: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      />
      <Typography variant="body2" sx={{ color: "#94A3B8" }}>
        {label}
      </Typography>
      <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 700 }}>
        {value}
      </Typography>
      {detail ? (
        <Typography variant="caption" sx={{ color: "#94A3B8", display: "block", mt: 0.75 }}>
          {detail}
        </Typography>
      ) : null}
    </Box>
  );
}

function topMood(counts) {
  const entries = Object.entries(counts || {});
  if (!entries.length) return "None logged";
  entries.sort((a, b) => b[1] - a[1]);
  return `${entries[0][0]} · ${entries[0][1]}`;
}

export default function OverviewStrip({ simulation }) {
  const recorded = simulation.recorded;
  const chip = originLabel(simulation.source);
  const planned = simulation.academic_window.reduce(
    (sum, item) => sum + Number(item.remaining_hours || 0),
    0
  );
  const exams = simulation.academic_window.filter((item) =>
    ["exam", "viva", "lab"].includes(item.item_type)
  );

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <Stat
          chip={chip}
          label="Average sleep"
          value={recorded.avg_sleep == null ? "No log" : `${recorded.avg_sleep} h`}
          detail={
            recorded.sleep_days
              ? `${recorded.sleep_days} days in the log`
              : "Set sleep in the simulator"
          }
        />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <Stat
          chip={chip}
          label="Self-reported stress"
          value={recorded.avg_stress == null ? "No log" : `${recorded.avg_stress}/10`}
          detail={
            recorded.stress_direction
              ? `Trend ${recorded.stress_direction}`
              : "Trend needs 3 or more days"
          }
        />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <Stat
          chip={chip}
          label="Mood history"
          value={topMood(recorded.mood_counts)}
          detail={`${recorded.mood_count} logged moods`}
        />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <Stat
          chip={simulation.source === "demo" ? "Sample plan" : "Your plan"}
          label="Upcoming exams"
          value={String(exams.length)}
          detail={exams.length ? exams.map((item) => item.due_date.slice(5)).join(", ") : "None in this timeline"}
        />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <Stat
          chip="Planned"
          label="Deadline hours"
          value={`${Math.round(planned * 10) / 10} h`}
          detail={`${simulation.academic_window.length} items inside ${simulation.horizon_days} days`}
        />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <Stat
          chip={chip}
          label="Water log"
          value={
            recorded.avg_water_glasses == null
              ? "No log"
              : `${recorded.avg_water_glasses} glasses`
          }
          detail={recorded.water_days ? `${recorded.water_days} days averaged` : "Optional routine context"}
        />
      </Grid>
    </Grid>
  );
}
