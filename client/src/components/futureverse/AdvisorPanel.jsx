import { Box, Chip, Typography } from "@mui/material";
import { glass } from "./tokens";

export default function AdvisorPanel({ questions, selected, onSelect }) {
  const current = questions.find((item) => item.id === selected) || questions[0];

  return (
    <Box sx={{ ...glass, p: { xs: 2, md: 2.5 } }}>
      <Typography variant="overline" sx={{ color: "#C4B5FD", letterSpacing: 1.4 }}>
        Rule-based advisor
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
        Talk to your future self
      </Typography>
      <Typography variant="body2" sx={{ color: "#94A3B8", mb: 2 }}>
        Answers are filled from your records, the deadlines in this timeline, and the formulas above. This is not a generative chatbot.
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
        {questions.map((item) => (
          <Chip
            key={item.id}
            label={item.prompt}
            clickable
            onClick={() => onSelect(item.id)}
            sx={{
              color: item.id === current.id ? "#041016" : "#E2E8F0",
              bgcolor: item.id === current.id ? "#67E8F9" : "rgba(255,255,255,0.06)",
              height: "auto",
              "& .MuiChip-label": { whiteSpace: "normal", py: 0.75 },
            }}
          />
        ))}
      </Box>
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: "rgba(15, 23, 42, 0.65)",
          border: "1px solid rgba(167, 139, 250, 0.35)",
        }}
      >
        <Typography variant="body1" sx={{ lineHeight: 1.7 }}>
          {current.answer}
        </Typography>
      </Box>
    </Box>
  );
}
