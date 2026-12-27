import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import api from "../api";
import AuthScreen from "../components/AuthScreen";

function TeacherRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
  });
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
      await api.post("/auth/register", { ...form, role: "teacher" });
      navigate("/teacher/login");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to register");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen eyebrow="Campus staff" title="Teacher account" subtitle="Create a staff account to see campus stress counts.">
      <Box component="form" onSubmit={handleSubmit}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TextField
          fullWidth
          label="Full name"
          name="full_name"
          value={form.full_name}
          onChange={handleChange}
          required
          sx={{ mb: 2 }}
        />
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
          inputProps={{ minLength: 6 }}
          required
          sx={{ mb: 3 }}
        />
        <Button type="submit" variant="contained" fullWidth size="large" disabled={loading} sx={{ mb: 2, py: 1.2 }}>
          {loading ? "Creating account..." : "Create teacher account"}
        </Button>
        <Typography color="text.secondary" sx={{ mb: 1 }}>
          Already registered? <Link to="/teacher/login" style={{ color: "#0F766E", fontWeight: 800 }}>Teacher login</Link>
        </Typography>
        <Typography color="text.secondary">
          Student? <Link to="/register" style={{ color: "#0F766E", fontWeight: 800 }}>Student account</Link>
        </Typography>
      </Box>
    </AuthScreen>
  );
}

export default TeacherRegister;
