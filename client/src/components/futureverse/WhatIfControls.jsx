import { Box, Slider, Typography } from "@mui/material";
import { glass } from "./tokens";

const FIELDS = [
  { key: "sleep_hours", label: "Sleep", min: 1, max: 10, step: 0.5, unit: " h" },
  { key: "study_hours", label: "Study", min: 1, max: 10, step: 0.5, unit: " h" },
  { key: "breaks", label: "Breaks", min: 0, max: 8, step: 1, unit: "" },
  { key: "exercise_minutes", label: "Move", min: 0, max: 120, step: 5, unit: " min" },
];

export default function WhatIfControls({ controls, onChange }) {
  return (
    <Box sx={{ ...glass, p: 2 }}>
      <Typography variant="h6">What if</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Sleep can go from 1 hour to 10.
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, minmax(0, 1fr))" }, gap: 2 }}>
        {FIELDS.map((field) => (
          <Box key={field.key}>
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Typography variant="body2">{field.label}</Typography>
              <Typography variant="body2" color="primary">
                {controls[field.key]}
                {field.unit}
              </Typography>
            </Box>
            <Slider
              aria-label={field.label}
              value={controls[field.key]}
              min={field.min}
              max={field.max}
              step={field.step}
              onChange={(_, value) => onChange({ ...controls, [field.key]: value })}
            />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
