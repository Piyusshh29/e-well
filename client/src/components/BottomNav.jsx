import { BottomNavigation, BottomNavigationAction, Paper } from "@mui/material";
import { Home, Mood, LocalDrink, SelfImprovement, WarningAmber } from "@mui/icons-material";
import { useLocation, useNavigate } from "react-router-dom";

const studentItems = [
  { label: "Home", path: "/dashboard", icon: <Home /> },
  { label: "Mood", path: "/mood", icon: <Mood /> },
  { label: "Water", path: "/water", icon: <LocalDrink /> },
  { label: "Breathe", path: "/meditation", icon: <SelfImprovement /> },
  { label: "Help", path: "/emergency", icon: <WarningAmber /> },
];

export default function BottomNav({ items = studentItems }) {
  const location = useLocation();
  const navigate = useNavigate();
  const current = items.some((item) => item.path === location.pathname)
    ? location.pathname
    : false;

  return (
    <Paper
      elevation={0}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1200,
        borderTop: "1px solid",
        borderColor: "divider",
        display: { xs: "block", md: "none" },
        pb: "env(safe-area-inset-bottom)",
        bgcolor: "background.paper",
      }}
    >
      <BottomNavigation
        showLabels
        value={current}
        onChange={(_, path) => navigate(path)}
        sx={{
          height: 68,
          bgcolor: "transparent",
          "& .Mui-selected": { color: "primary.main" },
        }}
      >
        {items.map((item) => (
          <BottomNavigationAction
            key={item.path}
            label={item.label}
            value={item.path}
            icon={item.icon}
          />
        ))}
      </BottomNavigation>
    </Paper>
  );
}
