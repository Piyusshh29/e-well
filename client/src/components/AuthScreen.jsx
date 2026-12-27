import { Box, Paper, Stack, Typography } from "@mui/material";
import { FavoriteBorder, Nightlight, Spa, WaterDrop } from "@mui/icons-material";
import BrandMark from "./BrandMark";

const highlights = [
  { icon: <Spa />, text: "Daily mood, stress, and breathing check-ins" },
  { icon: <Nightlight />, text: "Sleep protection for hostel and exam nights" },
  { icon: <WaterDrop />, text: "Water, reminders, and recovery in one place" },
  { icon: <FavoriteBorder />, text: "A trusted buddy and campus help when needed" },
];

export default function AuthScreen({ title, subtitle, eyebrow = "Student wellness", children }) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "1.08fr 0.92fr" },
        bgcolor: "background.default",
      }}
    >
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          justifyContent: "space-between",
          p: 6,
          color: "#F4FFFB",
          background: "linear-gradient(160deg, #0B2F2B 0%, #0F766E 58%, #14958A 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box sx={{ position: "absolute", width: 280, height: 280, borderRadius: "50%", bgcolor: "rgba(255,255,255,0.06)", top: -80, right: -40 }} />
        <Box sx={{ position: "absolute", width: 220, height: 220, borderRadius: "50%", bgcolor: "rgba(251,191,36,0.12)", bottom: 40, left: -60 }} />
        <BrandMark light />
        <Box sx={{ position: "relative", zIndex: 1 }}>
          <Typography variant="h3" sx={{ maxWidth: 460, mb: 2, color: "#fff" }}>
            A calmer campus routine for study weeks and recovery days.
          </Typography>
          <Typography sx={{ color: "#D1FAE5", maxWidth: 440, mb: 3 }}>
            E-WELL helps engineering students notice stress early, protect sleep, and get support without leaving the daily grind.
          </Typography>
          <Stack spacing={1.4}>
            {highlights.map((item) => (
              <Box key={item.text} sx={{ display: "flex", alignItems: "center", gap: 1.2, color: "#ECFDF8" }}>
                <Box sx={{ width: 34, height: 34, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "rgba(255,255,255,0.1)" }}>
                  {item.icon}
                </Box>
                <Typography>{item.text}</Typography>
              </Box>
            ))}
          </Stack>
        </Box>
        <Typography sx={{ color: "#A7F3D0", position: "relative", zIndex: 1 }}>
          Engineering Wellness · built for student life
        </Typography>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", p: { xs: 2, md: 6 } }}>
        <Paper elevation={0} sx={{ width: "100%", maxWidth: 440, p: { xs: 3, md: 4 }, borderRadius: 5, border: "1px solid", borderColor: "divider" }}>
          <Box sx={{ display: { xs: "block", md: "none" }, mb: 3 }}>
            <BrandMark compact />
          </Box>
          <Typography variant="overline" color="primary" fontWeight={800} letterSpacing={1.2}>
            {eyebrow}
          </Typography>
          <Typography variant="h4" gutterBottom>
            {title}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {subtitle}
          </Typography>
          {children}
        </Paper>
      </Box>
    </Box>
  );
}
