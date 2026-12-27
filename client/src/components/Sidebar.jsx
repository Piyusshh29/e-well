import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { getCurrentUser, clearCampusOverview, clearCurrentUser } from "../campusCache";
import { isTeacher } from "../authUser";
import BrandMark from "./BrandMark";

import {
  Dashboard,
  AutoAwesome,
  Mood,
  LocalDrink,
  Bedtime,
  Event,
  SmartToy,
  Person,
  Logout,
  Psychology,
  SportsEsports,
  SelfImprovement,
  Assignment,
  Groups,
  Assessment,
  Notifications,
  FitnessCenter,
  WarningAmber,
} from "@mui/icons-material";

import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  IconButton,
} from "@mui/material";

const menuGroups = [
  {
    label: "Today",
    items: [
      { text: "Home", icon: <Dashboard />, path: "/dashboard" },
      { text: "Futureverse", icon: <AutoAwesome />, path: "/futureverse" },
      { text: "Mood", icon: <Mood />, path: "/mood" },
      { text: "Stress", icon: <Psychology />, path: "/stress" },
      { text: "Breathe", icon: <SelfImprovement />, path: "/meditation" },
    ],
  },
  {
    label: "Track",
    items: [
      { text: "Water", icon: <LocalDrink />, path: "/water" },
      { text: "Sleep", icon: <Bedtime />, path: "/sleep" },
      { text: "Reminders", icon: <Notifications />, path: "/reminders" },
      { text: "Fitness", icon: <FitnessCenter />, path: "/fitness" },
      { text: "Wellness RPG", icon: <SportsEsports />, path: "/rpg" },
    ],
  },
  {
    label: "Support",
    items: [
      { text: "AI companion", icon: <SmartToy />, path: "/ai-chat" },
      { text: "Burnout check", icon: <Assignment />, path: "/survey" },
      { text: "Reports", icon: <Assessment />, path: "/reports" },
      { text: "Batch pulse", icon: <Groups />, path: "/community" },
      { text: "Appointments", icon: <Event />, path: "/appointments" },
      { text: "Emergency", icon: <WarningAmber />, path: "/emergency" },
      { text: "Profile", icon: <Person />, path: "/profile" },
    ],
  },
];

function Sidebar({ onNavigate, groups = menuGroups }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const loadUser = async () => {
      try {
        const response = await getCurrentUser();
        if (response.data.success) {
          setUser(response.data.user);
          localStorage.setItem("user", JSON.stringify(response.data.user));
        }
      } catch {
        // 401 interceptor handles logout
      }
    };

    loadUser();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearCampusOverview();
    clearCurrentUser();
    navigate(isTeacher() ? "/teacher/login" : "/login");
  };

  return (
    <Box
      sx={{
        width: 272,
        height: "100vh",
        bgcolor: "#0F3D38",
        color: "#ECFDF8",
        display: "flex",
        flexDirection: "column",
        backgroundImage: "linear-gradient(180deg, #0F3D38 0%, #0B2F2B 100%)",
      }}
    >
      <Box sx={{ px: 2.5, pt: 3, pb: 2 }}>
        <BrandMark light />
      </Box>

      <List sx={{ px: 1.5, flexGrow: 1, overflowY: "auto" }}>
        {groups.map((group) => (
          <Box key={group.label} sx={{ mb: 1.5 }}>
            <Typography sx={{ px: 1.5, mb: 0.6, color: "#7EAAA0", fontSize: 11, letterSpacing: 1.3, textTransform: "uppercase", fontWeight: 800 }}>
              {group.label}
            </Typography>
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                style={{ textDecoration: "none" }}
              >
                {({ isActive }) => (
                  <ListItemButton
                    sx={{
                      mb: 0.4,
                      borderRadius: 3,
                      bgcolor: isActive ? "rgba(94, 234, 212, 0.16)" : "transparent",
                      color: isActive ? "#99F6E4" : "#D1FAE5",
                      border: isActive ? "1px solid rgba(94, 234, 212, 0.28)" : "1px solid transparent",
                      "&:hover": { bgcolor: "rgba(255,255,255,0.06)" },
                    }}
                  >
                    <ListItemIcon sx={{ color: "inherit", minWidth: 38 }}>
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.text}
                      primaryTypographyProps={{ fontSize: 14.5, fontWeight: isActive ? 800 : 600 }}
                    />
                  </ListItemButton>
                )}
              </NavLink>
            ))}
          </Box>
        ))}
      </List>

      <Box sx={{ p: 2 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            bgcolor: "rgba(255,255,255,0.06)",
            borderRadius: 4,
            p: 1.4,
          }}
        >
          <Avatar sx={{ width: 40, height: 40, bgcolor: "#14B8A6", mr: 1.5, fontWeight: 800 }}>
            {(user?.full_name || "U").charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flexGrow: 1, overflow: "hidden" }}>
            <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, color: "#ECFDF8" }}>
              {user?.full_name || "Student"}
            </Typography>
            <Typography variant="caption" noWrap sx={{ color: "#A7C4BC" }}>
              {user?.email || ""}
            </Typography>
          </Box>
          <IconButton
            aria-label="Logout"
            onClick={handleLogout}
            sx={{
              color: "#A7C4BC",
              "&:hover": { color: "#fff", bgcolor: "rgba(220, 38, 38, 0.35)" },
            }}
          >
            <Logout fontSize="small" />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
}

export default Sidebar;
