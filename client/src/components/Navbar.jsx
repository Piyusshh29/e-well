import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  TextField,
  InputAdornment,
  Box,
  Menu,
  MenuItem,
  Tooltip,
  Popover,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import { useThemeContext } from "../theme/ThemeContext";
import { clearCampusOverview, clearCurrentUser } from "../campusCache";
import { isTeacher } from "../authUser";

import {
  Search,
  LightMode,
  DarkMode,
} from "@mui/icons-material";

const pageTitles = {
  "/dashboard": "Home",
  "/teacher": "Campus stress",
  "/futureverse": "Futureverse",
  "/mood": "Mood",
  "/stress": "Stress",
  "/rpg": "Wellness RPG",
  "/meditation": "Breathe",
  "/survey": "Burnout check",
  "/community": "Batch pulse",
  "/reports": "Reports",
  "/reminders": "Reminders",
  "/water": "Water",
  "/sleep": "Sleep",
  "/fitness": "Fitness",
  "/appointments": "Appointments",
  "/ai-chat": "AI companion",
  "/emergency": "Emergency help",
  "/profile": "Profile",
};

const pageHints = {
  "/dashboard": "Your daily wellness space",
  "/teacher": "Campus stress counts. Names stay private.",
  "/futureverse": "A simple look at the next days",
  "/mood": "A quick check-in can change the day",
  "/stress": "Name the pressure, then take one next step",
  "/rpg": "Turn healthy habits into small wins",
  "/meditation": "A short reset for a busy campus day",
  "/survey": "See how heavy this week feels",
  "/community": "Anonymous support from your batch",
  "/reports": "Patterns from sleep, water, and mood",
  "/reminders": "Keep medicine and self-care on time",
  "/water": "Small sips, steadier energy",
  "/sleep": "Protect rest during study weeks",
  "/fitness": "Move a little, even between classes",
  "/appointments": "Book time with campus care",
  "/ai-chat": "Talk through stress, sleep, or study load",
  "/emergency": "Help is close if you need a person now",
  "/profile": "Keep your wellness details up to date",
};

function Navbar({ startAction }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleColorMode, mode } = useThemeContext();
  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();
  const [anchorEl, setAnchorEl] = useState(null);
  const [search, setSearch] = useState("");
  const [searchAnchor, setSearchAnchor] = useState(null);
  const [mobileSearchAnchor, setMobileSearchAnchor] = useState(null);

  const searchResults = Object.entries(pageTitles)
    .filter(([path]) => (isTeacher() ? path === "/teacher" : path !== "/teacher"))
    .filter(([, label]) => label.toLowerCase().includes(search.trim().toLowerCase()))
    .slice(0, 6);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearCampusOverview();
    clearCurrentUser();
    handleClose();
    navigate(isTeacher() ? "/teacher/login" : "/login");
  };

  const handleProfile = () => {
    handleClose();
    navigate("/profile");
  };

  const goToPage = (path) => {
    navigate(path);
    setSearch("");
    setSearchAnchor(null);
    setMobileSearchAnchor(null);
  };

  const renderSearchField = (mobile = false) => (
    <TextField
      size="small"
      placeholder="Find a page..."
      value={search}
      autoFocus={mobile}
      onChange={(e) => {
        setSearch(e.target.value);
        if (!mobile) setSearchAnchor(e.currentTarget);
      }}
      onFocus={(e) => {
        if (!mobile) setSearchAnchor(e.currentTarget);
      }}
      sx={{
        width: mobile ? "100%" : 280,
        "& .MuiOutlinedInput-root": {
          borderRadius: 999,
          bgcolor: mode === "light" ? "#F3F7F4" : "#0B1F1C",
        },
      }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Search />
          </InputAdornment>
        ),
      }}
    />
  );

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        background: mode === "light" ? "rgba(255,255,255,0.82)" : "rgba(18, 48, 43, 0.88)",
        color: "text.primary",
        borderBottom: "1px solid",
        borderColor: "divider",
        backdropFilter: "blur(16px)",
      }}
    >
      <Toolbar
        sx={{
          display: "flex",
          justifyContent: "space-between",
          gap: 2,
          minHeight: { xs: 72, md: 80 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", minWidth: 0 }}>
          {startAction}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontFamily: "'Fraunces', serif", fontWeight: 600 }}>
              E-WELL
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {pageHints[location.pathname] || "Student wellness"}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: { xs: "none", md: "block" } }}>
          {renderSearchField()}
        </Box>
        <Popover
          open={Boolean(searchAnchor) && search.trim().length > 0}
          anchorEl={searchAnchor}
          onClose={() => setSearchAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
          disableAutoFocus
          disableEnforceFocus
        >
          <Box sx={{ minWidth: 280, py: 1 }}>
            {searchResults.length === 0 ? (
              <Typography sx={{ px: 2, py: 1 }} color="text.secondary">No matching pages.</Typography>
            ) : (
              searchResults.map(([path, label]) => (
                <MenuItem key={path} onClick={() => goToPage(path)}>
                  {label}
                </MenuItem>
              ))
            )}
          </Box>
        </Popover>

        <Box display="flex" alignItems="center" gap={0.5}>
          <Tooltip title="Find a page">
            <IconButton
              aria-label="Find a page"
              onClick={(event) => setMobileSearchAnchor(event.currentTarget)}
              sx={{ display: { xs: "inline-flex", md: "none" } }}
            >
              <Search />
            </IconButton>
          </Tooltip>
          <Popover
            open={Boolean(mobileSearchAnchor)}
            anchorEl={mobileSearchAnchor}
            onClose={() => {
              setMobileSearchAnchor(null);
              setSearch("");
            }}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
          >
            <Box sx={{ p: 1.5, width: 260 }}>
              {renderSearchField(true)}
              <Box sx={{ mt: 1 }}>
                {search.trim().length === 0 ? (
                  <Typography sx={{ px: 1, py: 1 }} color="text.secondary" variant="body2">
                    Type a page name.
                  </Typography>
                ) : searchResults.length === 0 ? (
                  <Typography sx={{ px: 1, py: 1 }} color="text.secondary">No matching pages.</Typography>
                ) : (
                  searchResults.map(([path, label]) => (
                    <MenuItem key={path} onClick={() => goToPage(path)}>
                      {label}
                    </MenuItem>
                  ))
                )}
              </Box>
            </Box>
          </Popover>

          <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
            <IconButton onClick={toggleColorMode} aria-label="Toggle theme">
              {mode === "dark" ? <LightMode /> : <DarkMode />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Account">
            <IconButton onClick={handleMenuOpen} aria-label="Account menu">
              <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36, fontWeight: 800 }}>
                {(storedUser?.full_name || "S").charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
          </Tooltip>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleClose}
          >
            {!isTeacher() && <MenuItem onClick={handleProfile}>Profile</MenuItem>}
            <MenuItem onClick={handleLogout}>Logout</MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
}

export default Navbar;
