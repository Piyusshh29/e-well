import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import api from "../api";
import AuthScreen from "../components/AuthScreen";

function TeacherLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("/auth/login", form);
      if (res.data.user?.role !== "teacher") {
        setError("Use a teacher or college account.");
        return;
      }
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/teacher");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to log in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen eyebrow="Campus staff" title="Teacher login" subtitle="See campus stress counts. Student names stay private.">
      <Box component="form" onSubmit={handleSubmit}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TextField
          fullWidth
          label="Email"
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          label="Password"
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          required
          sx={{ mb: 3 }}
        />
        <Button type="submit" variant="contained" fullWidth size="large" disabled={loading} sx={{ mb: 2, py: 1.2 }}>
          {loading ? "Signing in..." : "Open campus view"}
        </Button>
        <Typography color="text.secondary" sx={{ mb: 1 }}>
          New teacher? <Link to="/teacher/register" style={{ color: "#0F766E", fontWeight: 800 }}>Create an account</Link>
        </Typography>
        <Typography color="text.secondary">
          Student? <Link to="/login" style={{ color: "#0F766E", fontWeight: 800 }}>Student login</Link>
        </Typography>
      </Box>
    </AuthScreen>
  );
}

export default TeacherLogin;
