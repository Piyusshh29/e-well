import { Box, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { glass, originLabel } from "./tokens";

const tooltipStyle = {
  background: "#0F172A",
  border: "1px solid rgba(125, 211, 252, 0.35)",
  borderRadius: 12,
  color: "#E2E8F0",
};

export default function TimelinePanel({ simulation, active, horizon, onHorizon }) {
  const scenario = simulation.scenarios[active];
  const chart = scenario.timeline.map((day) => ({
    date: day.date.slice(5),
    study: day.study_hours,
    recovery: day.planned_recovery_hours,
    pressure: day.estimated_workload_pressure,
  }));
  const stress = simulation.recorded.stress_series || [];
  const stressLabel = `${originLabel(simulation.source)} stress log`;

  return (
    <Box sx={{ ...glass, p: { xs: 2, md: 2.5 } }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {scenario.name} timeline
          </Typography>
          <Typography variant="body2" sx={{ color: "#94A3B8" }}>
            Bars and the pressure line are simulated. They are planning estimates, not a medical reading.
          </Typography>
        </Box>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={horizon}
          onChange={(_, value) => value && onHorizon(value)}
          aria-label="Timeline length"
        >
          {[7, 15, 30].map((days) => (
            <ToggleButton key={days} value={days} sx={{ color: "#E2E8F0", px: 1.5 }}>
              {days} days
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      <Box sx={{ width: "100%", height: { xs: 240, md: 300 } }}>
        <ResponsiveContainer>
          <ComposedChart data={chart}>
            <CartesianGrid stroke="rgba(148,163,184,0.15)" vertical={false} />
            <XAxis dataKey="date" stroke="#94A3B8" tick={{ fill: "#94A3B8", fontSize: 12 }} />
            <YAxis
              yAxisId="hours"
              stroke="#94A3B8"
              tick={{ fill: "#94A3B8", fontSize: 12 }}
              width={36}
            />
            <YAxis
              yAxisId="pressure"
              orientation="right"
              domain={[0, 100]}
              stroke="#94A3B8"
              tick={{ fill: "#94A3B8", fontSize: 12 }}
              width={32}
            />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            <Bar
              yAxisId="hours"
              dataKey="study"
              name="Simulated study hours"
              fill="#22D3EE"
              radius={[4, 4, 0, 0]}
            />
            <Line
              yAxisId="hours"
              dataKey="recovery"
              name="Planned recovery hours"
              stroke="#34D399"
              strokeWidth={2}
              dot={false}
            />
            <Line
              yAxisId="pressure"
              dataKey="pressure"
              name="Estimated workload pressure"
              stroke="#C4B5FD"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </Box>

      <Box sx={{ display: "flex", gap: 1.25, overflowX: "auto", py: 2, width: "100%", maxWidth: "100%" }}>
        {scenario.timeline.map((day) => (
          <Box
            key={day.date}
            sx={{
              minWidth: 168,
              p: 1.25,
              borderRadius: 2,
              bgcolor: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <Typography variant="caption" sx={{ color: "#67E8F9" }}>
              {day.date} · simulated
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {day.study_hours}h study · {day.break_count} breaks
            </Typography>
            <Typography variant="caption" sx={{ color: "#94A3B8", display: "block" }}>
              Sleep {day.sleep_hours}h · recovery {day.planned_recovery_hours}h
            </Typography>
            {day.deadlines.length ? (
              <Typography variant="caption" sx={{ color: "#FDE68A", display: "block", mt: 0.5 }}>
                Due: {day.deadlines.join(", ")}
              </Typography>
            ) : null}
            {day.sessions.slice(0, 3).map((session) => (
              <Typography key={session.title} variant="caption" sx={{ display: "block", color: "#CBD5E1" }}>
                {session.title}: {session.hours}h
              </Typography>
            ))}
          </Box>
        ))}
      </Box>

      <Typography variant="subtitle2" sx={{ mt: 1 }}>
        {stressLabel}
      </Typography>
      {stress.length >= 2 ? (
        <Box sx={{ width: "100%", height: 180, mt: 1 }}>
          <ResponsiveContainer>
            <LineChart data={stress.map((point) => ({ date: point.date.slice(5), level: point.level }))}>
              <CartesianGrid stroke="rgba(148,163,184,0.15)" vertical={false} />
              <XAxis dataKey="date" stroke="#94A3B8" tick={{ fill: "#94A3B8", fontSize: 12 }} />
              <YAxis domain={[0, 10]} stroke="#94A3B8" tick={{ fill: "#94A3B8", fontSize: 12 }} width={28} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line
                dataKey="level"
                name={stressLabel}
                stroke="#F9A8D4"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Box>
      ) : (
        <Typography variant="body2" sx={{ color: "#94A3B8", mt: 1 }}>
          At least two recorded stress days are needed before a trend line is drawn.
        </Typography>
      )}
    </Box>
  );
}
