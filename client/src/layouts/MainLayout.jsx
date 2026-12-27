import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Box, Drawer, IconButton, useMediaQuery, useTheme } from "@mui/material";
import { Menu as MenuIcon } from "@mui/icons-material";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import SetupDialog from "../components/SetupDialog";
import api from "../api";
import { getCampusOverview, clearCampusOverview } from "../campusCache";

function MainLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lateNight, setLateNight] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  useEffect(() => {
    getCampusOverview()
      .then((response) => {
        if (response.data.success) setLateNight(Boolean(response.data.overview?.lateNight?.active));
      })
      .catch(() => {});

    if (localStorage.getItem("ewell_setup_done") === "1") return;

    api.get("/profile")
      .then((response) => {
        if (response.data.success && !response.data.profile?.department) {
          setSetupOpen(true);
        } else if (response.data.success) {
          localStorage.setItem("ewell_setup_done", "1");
        }
      })
      .catch((err) => {
        if (err.response?.status === 404) setSetupOpen(true);
      });
  }, []);

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: lateNight ? "#071614" : "background.default",
        backgroundImage: lateNight
          ? "radial-gradient(circle at top, rgba(20, 184, 166, 0.08), transparent 36%)"
          : "radial-gradient(circle at top left, rgba(94, 234, 212, 0.16), transparent 28%), radial-gradient(circle at top right, rgba(251, 191, 36, 0.10), transparent 22%)",
      }}
    >
      {isMobile ? (
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          PaperProps={{ sx: { bgcolor: "transparent", boxShadow: "none" } }}
        >
          <Sidebar onNavigate={() => setMobileOpen(false)} />
        </Drawer>
      ) : (
        <Box sx={{ position: "fixed", left: 0, top: 0 }}>
          <Sidebar />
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

      {isMobile && <BottomNav />}

      <SetupDialog
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        onSaved={() => {
          clearCampusOverview();
          getCampusOverview({ force: true })
            .then((response) => {
              if (response.data.success) setLateNight(Boolean(response.data.overview?.lateNight?.active));
            })
            .catch(() => {});
        }}
      />
    </Box>
  );
}

export default MainLayout;
