import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Box, Drawer, IconButton, useMediaQuery, useTheme } from "@mui/material";
import { Menu as MenuIcon, Psychology } from "@mui/icons-material";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";

const teacherGroups = [
  {
    label: "Campus",
    items: [
      { text: "Campus stress", icon: <Psychology />, path: "/teacher" },
    ],
  },
];

const teacherNav = [
  { label: "Campus", path: "/teacher", icon: <Psychology /> },
];

export default function TeacherLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
        backgroundImage: "radial-gradient(circle at top left, rgba(94, 234, 212, 0.16), transparent 28%), radial-gradient(circle at top right, rgba(251, 191, 36, 0.10), transparent 22%)",
      }}
    >
      {isMobile ? (
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          PaperProps={{ sx: { bgcolor: "transparent", boxShadow: "none" } }}
        >
          <Sidebar groups={teacherGroups} onNavigate={() => setMobileOpen(false)} />
        </Drawer>
      ) : (
        <Box sx={{ position: "fixed", left: 0, top: 0 }}>
          <Sidebar groups={teacherGroups} />
        </Box>
      )}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          ml: { xs: 0, md: "272px" },
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          minWidth: 0,
        }}
      >
        <Navbar
          startAction={
            isMobile ? (
              <IconButton
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                sx={{ mr: 1 }}
              >
                <MenuIcon />
              </IconButton>
            ) : null
          }
        />

        <Box sx={{ p: { xs: 2, md: 3.5 }, pb: { xs: 12, md: 3.5 }, flexGrow: 1, maxWidth: 1280, width: "100%", minWidth: 0 }}>
          <Outlet />
        </Box>
      </Box>

      {isMobile && <BottomNav items={teacherNav} />}
    </Box>
  );
}
