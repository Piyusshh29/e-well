import { Box, Typography } from "@mui/material";
import { glass } from "./tokens";

const ORDER = [
  ["current", "Current"],
  ["balanced", "Balanced"],
  ["emergency", "Exam"],
];

export default function ScenarioBoard({ scenarios, active, onSelect, suggested }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 1 }}>
      {ORDER.map(([id, label]) => {
        const scenario = scenarios[id];
        const selected = active === id;
        const isSuggested = suggested === id;
        return (
          <Box
            key={id}
            component="button"
            type="button"
            onClick={() => onSelect(id)}
            sx={{
              ...glass,
              p: 1.25,
              m: 0,
              width: "100%",
              minWidth: 0,
              textAlign: "left",
              cursor: "pointer",
              color: "text.primary",
              borderColor: isSuggested ? "primary.main" : selected ? "secondary.main" : "divider",
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 800, color: isSuggested ? "primary.main" : "text.secondary" }}>
              {isSuggested ? "Suggested" : label}
            </Typography>
            <Typography sx={{ fontSize: 22, fontWeight: 800, color: "primary.main", lineHeight: 1.2 }}>
              {scenario.balance_score}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
              {scenario.sleep_hours}h sleep
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
