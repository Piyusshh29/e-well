import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";
import api from "../api";

import FutureSelfPanel from "../components/futureverse/FutureSelfPanel";
import ScenarioBoard from "../components/futureverse/ScenarioBoard";
import WhatIfControls from "../components/futureverse/WhatIfControls";
import { glass } from "../components/futureverse/tokens";

const BALANCED_CONTROLS = {
  sleep_hours: 7,
  study_hours: 5,
  breaks: 4,
  exercise_minutes: 30,
};

function localToday() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function nextStep(scenario) {
  if (!scenario) return "";
  const firstGap = scenario.unmet?.[0];
  if (firstGap) {
    return `Start ${firstGap.title}. Keep sleep at ${scenario.sleep_hours} hours.`;
  }
  const day = scenario.timeline?.find((entry) => entry.sessions?.length);
  if (day?.sessions?.length) {
    const session = day.sessions[0];
    return `On ${day.date}, study ${session.title} for ${session.hours} hours. Sleep ${scenario.sleep_hours} hours.`;
  }
  return `Sleep ${scenario.sleep_hours} hours and study up to ${scenario.study_hours} hours.`;
}

export default function Futureverse() {
  const fileRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [controls, setControls] = useState(BALANCED_CONTROLS);
  const [active, setActive] = useState("balanced");
  const [simulation, setSimulation] = useState(null);
  const [items, setItems] = useState([]);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.get("/futureverse/context")
      .then((response) => {
        if (cancelled) return;
        setItems(response.data.academic_items || []);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load Futureverse.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    const handle = setTimeout(async () => {
      try {
        const response = await api.post("/futureverse/simulate", {
          demo,
          horizon_days: 15,
          controls,
          today: localToday(),
        });
        if (!cancelled) {
          setSimulation(response.data.simulation);
          setError("");
        }
      } catch {
        if (!cancelled) setError("Could not calculate the routine.");
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [ready, demo, revision, controls]);

  const upload = async (file) => {
    if (!file) return;
    const data = new FormData();
    data.append("calendar", file);
    setUploading(true);
    setError("");
    try {
      const response = await api.post("/futureverse/calendar", data);
      setItems(response.data.academic_items || []);
      setDemo(false);
      setNotice(response.data.message || "Calendar read.");
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not read that calendar.");
    } finally {
      setUploading(false);
    }
  };

  const removeItem = async (id) => {
    await api.delete(`/futureverse/academics/${id}`);
    setItems((current) => current.filter((item) => item.id !== id));
    setRevision((value) => value + 1);
  };

  const scenarios = simulation?.scenarios;
  const suggested = scenarios
    ? ["balanced", "current", "emergency"].reduce((best, id) =>
        scenarios[id].balance_score > scenarios[best].balance_score ? id : best
      )
    : "balanced";
  const plan = scenarios?.[active];
  const routine = plan?.timeline?.slice(0, 7) || [];
  const dates = demo ? simulation?.academic_window || [] : items;

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1.5} sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4">Futureverse</Typography>
          <Typography variant="body2" color="text.secondary">
            Upload a calendar. Move the hours to see the next days.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" disabled={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? "Reading..." : "Upload"}
          </Button>
          <Button variant="outlined" onClick={() => { setDemo(true); setNotice("Sample calendar."); }}>
            Sample
          </Button>
          <input
            ref={fileRef}
            hidden
            type="file"
            accept=".pdf,.ics,.csv,.txt"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              upload(file);
            }}
          />
        </Stack>
      </Stack>

      {notice ? <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice("")}>{notice}</Alert> : null}
      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}

      {!plan ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <WhatIfControls controls={controls} onChange={setControls} />

          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Suggested: {scenarios[suggested].name}. A good score is 70 or above.
            </Typography>
            <ScenarioBoard
              scenarios={scenarios}
              active={active}
              suggested={suggested}
              onSelect={setActive}
            />
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "220px 1fr" }, gap: 2, mt: 2 }}>
            <FutureSelfPanel scenario={plan} />
            <Box sx={{ ...glass, p: 2 }}>
              <Typography variant="overline" color="primary">Next</Typography>
              <Typography variant="h6" sx={{ my: 0.5 }}>{nextStep(plan)}</Typography>
              <Typography variant="body2" color="text.secondary">
                Balance {plan.balance_score}. {plan.balance_score >= 70 ? "Good." : "Below 70."}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ ...glass, p: 2, mt: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Routine</Typography>
            {routine.map((day) => (
              <Box key={day.date} sx={{ py: 1, borderTop: "1px solid", borderColor: "divider" }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{day.date}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Sleep {day.sleep_hours}h · {day.break_count} breaks
                  {day.study_hours > 0 ? ` · ${day.study_hours}h study` : ""}
                </Typography>
                {day.sessions.map((session) => (
                  <Typography key={`${day.date}-${session.title}`} variant="body2">
                    {session.title}: {session.hours}h
                  </Typography>
                ))}
                {day.deadlines.length ? (
                  <Typography variant="caption" color="secondary">Due: {day.deadlines.join(", ")}</Typography>
                ) : null}
              </Box>
            ))}
          </Box>

          <Box sx={{ ...glass, p: 2, mt: 2 }}>
            <Typography variant="h6">Dates</Typography>
            {dates.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                No dates yet.
              </Typography>
            ) : (
              dates.map((item) => (
                <Box
                  key={item.id || `${item.title}-${item.due_date}`}
                  sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 1, borderTop: "1px solid", borderColor: "divider" }}
                >
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{item.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.due_date}</Typography>
                  </Box>
                  {!demo && item.id ? (
                    <Button onClick={() => removeItem(item.id)}>Remove</Button>
                  ) : null}
                </Box>
              ))
            )}
          </Box>
        </>
      )}
    </Box>
  );
}
