const fs = require("fs");
const model = require("../models/futureverseModel");
const engine = require("../services/futureverseEngine");

const HORIZONS = new Set([7, 15, 30]);
const ITEM_TYPES = new Set(["exam", "assignment", "project", "lab", "viva"]);

function serverToday() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function parseDate(value, maxDays) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (Math.abs(parsed.getTime() - Date.now()) > maxDays * 24 * 60 * 60 * 1000) return null;
  return value;
}

function cleanControls(source) {
  const sleep = Number(source?.sleep_hours);
  const study = Number(source?.study_hours);
  const breaks = Number(source?.breaks);
  const exercise = Number(source?.exercise_minutes);
  if (![sleep, study, breaks, exercise].every(Number.isFinite)) return null;
  if (sleep < 1 || sleep > 10) return null;
  if (study < 1 || study > 10) return null;
  if (breaks < 0 || breaks > 8) return null;
  if (exercise < 0 || exercise > 120) return null;
  return {
    sleep_hours: Math.round(sleep * 10) / 10,
    study_hours: Math.round(study * 10) / 10,
    breaks: Math.round(breaks),
    exercise_minutes: Math.round(exercise),
  };
}

function cleanHorizon(value) {
  const horizon = Number(value);
  return HORIZONS.has(horizon) ? horizon : null;
}

function cleanScenario(value) {
  if (value === "balanced" || value === "emergency" || value === "current") return value;
  return "current";
}

function seedStudy(items, today) {
  const start = new Date(`${today}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 14);
  const hours = items.reduce((sum, item) => {
    const due = new Date(`${item.due_date}T00:00:00Z`);
    if (due < start || due > end) return sum;
    return sum + Math.max(0, item.estimated_hours - item.completed_hours);
  }, 0);
  if (hours <= 0) return 4;
  return Math.round(Math.min(8, Math.max(2, hours / 15)) * 10) / 10;
}

async function runForUser(userId, { demo, horizon, controls, today }) {
  const records = demo ? {} : await model.getRecords(userId);
  const academicItems = demo ? [] : await model.listAcademic(userId);
  return engine.simulate({
    today,
    horizon_days: horizon,
    demo,
    controls,
    records,
    academic_items: academicItems,
  });
}

const getContext = async (req, res) => {
  try {
    await model.ensureSchema();
    const today = serverToday();
    const [items, simulations, seed] = await Promise.all([
      model.listAcademic(req.user.id),
      model.listSimulations(req.user.id),
      model.getSeed(req.user.id),
    ]);

    res.status(200).json({
      success: true,
      academic_items: items,
      simulations,
      seed: {
        sleep_hours: seed.sleep_hours,
        sleep_days: seed.sleep_days,
        study_hours: seedStudy(items, today),
      },
    });
  } catch (error) {
    console.error("Futureverse context error:", error.message);
    res.status(500).json({ success: false, message: "Unable to load Futureverse." });
  }
};

const simulate = async (req, res) => {
  try {
    await model.ensureSchema();
    const controls = cleanControls(req.body.controls);
    const horizon = cleanHorizon(req.body.horizon_days);
    const today = parseDate(req.body.today, 2) || serverToday();
    if (!controls || !horizon) {
      return res.status(400).json({
        success: false,
        message: "Sleep, study, breaks, exercise, and timeline length need to stay inside the allowed ranges.",
      });
    }

    const result = await runForUser(req.user.id, {
      demo: Boolean(req.body.demo),
      horizon,
      controls,
      today,
    });

    res.status(200).json({ success: true, simulation: result });
  } catch (error) {
    console.error("Futureverse simulate error:", error.message);
    res.status(500).json({ success: false, message: "Unable to calculate the simulation." });
  }
};

const saveSimulation = async (req, res) => {
  try {
    await model.ensureSchema();
    const controls = cleanControls(req.body.controls);
    const horizon = cleanHorizon(req.body.horizon_days);
    const today = parseDate(req.body.today, 2) || serverToday();
    const active = cleanScenario(req.body.active_scenario);
    if (!controls || !horizon) {
      return res.status(400).json({
        success: false,
        message: "The simulation inputs are incomplete.",
      });
    }

    const demo = Boolean(req.body.demo);
    const result = await runForUser(req.user.id, { demo, horizon, controls, today });
    const saved = await model.saveSimulation(req.user.id, {
      isDemo: demo,
      horizonDays: horizon,
      inputs: { controls, active_scenario: active, today },
      assumptions: result.assumptions,
      result,
    });

    res.status(201).json({ success: true, simulation: saved });
  } catch (error) {
    console.error("Futureverse save error:", error.message);
    res.status(500).json({ success: false, message: "Unable to save the simulation." });
  }
};

const listSimulations = async (req, res) => {
  try {
    await model.ensureSchema();
    const simulations = await model.listSimulations(req.user.id);
    res.status(200).json({ success: true, simulations });
  } catch (error) {
    console.error("Futureverse list error:", error.message);
    res.status(500).json({ success: false, message: "Unable to load saved simulations." });
  }
};

const getSavedSimulation = async (req, res) => {
  try {
    await model.ensureSchema();
    const simulationId = Number(req.params.id);
    if (!Number.isInteger(simulationId)) {
      return res.status(400).json({ success: false, message: "Invalid simulation." });
    }
    const saved = await model.getSimulation(req.user.id, simulationId);
    if (!saved) {
      return res.status(404).json({ success: false, message: "Simulation not found." });
    }
    res.status(200).json({
      success: true,
      simulation: {
        id: saved.id,
        is_demo: saved.is_demo,
        horizon_days: saved.horizon_days,
        created_at: saved.created_at,
        inputs: saved.inputs,
        assumptions: saved.assumptions,
      },
    });
  } catch (error) {
    console.error("Futureverse read error:", error.message);
    res.status(500).json({ success: false, message: "Unable to open that simulation." });
  }
};

const createAcademic = async (req, res) => {
  try {
    await model.ensureSchema();
    const title = String(req.body.title || "").trim();
    const itemType = String(req.body.item_type || "").toLowerCase();
    const dueDate = parseDate(req.body.due_date, 400);
    const estimated = Number(req.body.estimated_hours);
    const completed = Number(req.body.completed_hours ?? 0);

    if (
      title.length < 2 ||
      title.length > 200 ||
      !ITEM_TYPES.has(itemType) ||
      !dueDate ||
      !Number.isFinite(estimated) ||
      estimated < 0.5 ||
      estimated > 40 ||
      !Number.isFinite(completed) ||
      completed < 0 ||
      completed > estimated
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a title, a deadline type, a due date, and hours between 0.5 and 40.",
      });
    }

    const item = await model.createAcademic(req.user.id, {
      title,
      item_type: itemType,
      due_date: dueDate,
      estimated_hours: estimated,
      completed_hours: completed,
    });
    res.status(201).json({ success: true, item });
  } catch (error) {
    console.error("Futureverse academic create error:", error.message);
    res.status(500).json({ success: false, message: "Unable to save that deadline." });
  }
};

const deleteAcademic = async (req, res) => {
  try {
    await model.ensureSchema();
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId)) {
      return res.status(400).json({ success: false, message: "Invalid deadline." });
    }
    const removed = await model.deleteAcademic(req.user.id, itemId);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Deadline not found." });
    }
    res.status(200).json({ success: true, id: removed.id });
  } catch (error) {
    console.error("Futureverse academic delete error:", error.message);
    res.status(500).json({ success: false, message: "Unable to remove that deadline." });
  }
};

const uploadCalendar = async (req, res) => {
  const filePath = req.file?.path;
  try {
    await model.ensureSchema();
    if (!filePath) {
      return res.status(400).json({
        success: false,
        message: "Choose a PDF, ICS, CSV, or TXT calendar.",
      });
    }

    const today = serverToday();
    const parsed = await engine.parseCalendar(filePath, today);
    if (!parsed.ok || !parsed.items?.length) {
      return res.status(400).json({
        success: false,
        message: parsed.message || "No dates were found in that file.",
      });
    }

    await model.replaceCalendar(req.user.id, parsed.items);
    const items = await model.listAcademic(req.user.id);
    res.status(200).json({
      success: true,
      message: parsed.message,
      academic_items: items,
    });
  } catch (error) {
    console.error("Futureverse calendar error:", error.message);
    res.status(500).json({ success: false, message: "Unable to read that calendar." });
  } finally {
    if (filePath) {
      fs.unlink(filePath, () => {});
    }
  }
};

module.exports = {
  getContext,
  simulate,
  saveSimulation,
  listSimulations,
  getSavedSimulation,
  createAcademic,
  deleteAcademic,
  uploadCalendar,
};
