import { Box, Typography } from "@mui/material";
import { motion, useReducedMotion } from "framer-motion";
import { glass } from "./tokens";

export default function FutureSelfPanel({ scenario }) {
  const reduce = useReducedMotion();

  return (
    <Box sx={{ ...glass, p: 2, height: "100%", textAlign: "center" }}>
      <Typography variant="overline" color="primary">
        {scenario.name}
      </Typography>
      <Box sx={{ display: "flex", justifyContent: "center", my: 1 }}>
        <Box sx={{ position: "relative", width: 160, height: 160 }}>
          <motion.div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "2px dashed #0F766E",
            }}
            animate={reduce ? undefined : { rotate: 360 }}
            transition={reduce ? undefined : { duration: 28, repeat: Infinity, ease: "linear" }}
          />
          <Box
            sx={{
              position: "absolute",
              inset: 16,
              borderRadius: "50%",
              bgcolor: "#F3F7F4",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography sx={{ fontSize: 32, fontWeight: 800, color: "primary.main", lineHeight: 1 }}>
              {scenario.balance_score}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              balance
            </Typography>
          </Box>
        </Box>
      </Box>
      <Typography variant="body2" color="text.secondary">
        Sleep {scenario.sleep_hours}h · study {scenario.study_hours}h
      </Typography>
    </Box>
  );
}
