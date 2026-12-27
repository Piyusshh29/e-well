import { useState } from "react";
import {
  Box,
  Button,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { glass } from "./tokens";

const TYPES = [
  { value: "exam", label: "Internal / exam" },
  { value: "assignment", label: "Assignment" },
  { value: "project", label: "Project" },
  { value: "lab", label: "Lab record" },
  { value: "viva", label: "Viva" },
];

const emptyForm = {
  title: "",
  item_type: "exam",
  due_date: "",
  estimated_hours: "4",
  completed_hours: "0",
};

export default function PlannerPanel({ items, simulations, demo, onCreate, onDelete, onOpen }) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await onCreate({
        ...form,
        estimated_hours: Number(form.estimated_hours),
        completed_hours: Number(form.completed_hours || 0),
      });
      setForm(emptyForm);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save that deadline.");
    }
  };

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1.2fr 0.8fr" } }}>
      <Box sx={{ ...glass, p: 2.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Academic schedule
        </Typography>
        <Typography variant="body2" sx={{ color: "#94A3B8", mb: 2 }}>
          Deadlines saved here belong to your account. Demo mode keeps its sample calendar separate and does not write these rows.
        </Typography>
        <Box
          component="form"
          onSubmit={submit}
          sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}
        >
          <TextField
            label="Title"
            value={form.title}
            disabled={demo}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            required
            sx={{ gridColumn: { sm: "1 / -1" } }}
          />
          <TextField
            select
            label="Type"
            value={form.item_type}
            disabled={demo}
            onChange={(event) => setForm({ ...form, item_type: event.target.value })}
          >
            {TYPES.map((type) => (
              <MenuItem key={type.value} value={type.value}>
                {type.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Due date"
            type="date"
            value={form.due_date}
            disabled={demo}
            onChange={(event) => setForm({ ...form, due_date: event.target.value })}
            InputLabelProps={{ shrink: true }}
            required
          />
          <TextField
            label="Estimated hours"
            type="number"
            inputProps={{ min: 0.5, max: 40, step: 0.5 }}
            value={form.estimated_hours}
            disabled={demo}
            onChange={(event) => setForm({ ...form, estimated_hours: event.target.value })}
          />
          <TextField
            label="Hours already done"
            type="number"
            inputProps={{ min: 0, max: 40, step: 0.5 }}
            value={form.completed_hours}
            disabled={demo}
            onChange={(event) => setForm({ ...form, completed_hours: event.target.value })}
          />
          <Button type="submit" variant="contained" disabled={demo} sx={{ gridColumn: { sm: "1 / -1" } }}>
            Save deadline
          </Button>
        </Box>
        {error ? (
          <Typography variant="body2" sx={{ color: "#FDE68A", mt: 1 }}>
            {error}
          </Typography>
        ) : null}
        <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1 }}>
          {items.length === 0 ? (
            <Typography variant="body2" sx={{ color: "#94A3B8" }}>
              No deadlines saved on this account yet.
            </Typography>
          ) : (
            items.map((item) => (
              <Box
                key={item.id}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 1,
                  alignItems: "center",
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: "rgba(255,255,255,0.04)",
                }}
              >
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {item.title}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#94A3B8" }}>
                    {item.item_type} · {item.due_date} · {item.estimated_hours - item.completed_hours}h left
                  </Typography>
                </Box>
                <Button color="inherit" onClick={() => onDelete(item.id)}>
                  Remove
                </Button>
              </Box>
            ))
          )}
        </Box>
      </Box>

      <Box sx={{ ...glass, p: 2.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Saved simulations
        </Typography>
        <Typography variant="body2" sx={{ color: "#94A3B8", mb: 2 }}>
          Opening one restores its inputs and recalculates from your current records, or from the sample student if it was saved in demo mode.
        </Typography>
        {simulations.length === 0 ? (
          <Typography variant="body2" sx={{ color: "#94A3B8" }}>
            Nothing saved yet.
          </Typography>
        ) : (
          simulations.map((item) => (
            <Box key={item.id} sx={{ py: 1.25, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {item.is_demo ? "Sample run" : "Your records"} · {item.horizon_days} days
              </Typography>
              <Typography variant="caption" sx={{ color: "#94A3B8", display: "block" }}>
                {new Date(item.created_at).toLocaleString()} · balance {item.balance_score ?? "—"} · pressure {item.avg_pressure ?? "—"}
              </Typography>
              <Button size="small" sx={{ mt: 0.5, color: "#67E8F9" }} onClick={() => onOpen(item.id)}>
                Open
              </Button>
            </Box>
          ))
        )}
      </Box>
    </Box>
  );
}
