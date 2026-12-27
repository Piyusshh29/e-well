const db = require("../config/db");

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS academic_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  item_type VARCHAR(40) NOT NULL,
  due_date DATE NOT NULL,
  estimated_hours NUMERIC NOT NULL CHECK (estimated_hours > 0 AND estimated_hours <= 80),
  completed_hours NUMERIC NOT NULL DEFAULT 0 CHECK (completed_hours >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE academic_items ADD COLUMN IF NOT EXISTS source VARCHAR(20) DEFAULT 'manual';

CREATE TABLE IF NOT EXISTS future_simulations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  horizon_days INTEGER NOT NULL,
  inputs JSONB NOT NULL,
  assumptions JSONB NOT NULL,
  result JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

let schemaReady = null;

function ensureSchema() {
  if (!schemaReady) {
    schemaReady = db.query(SCHEMA_SQL).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

function dateOnly(value) {
  if (!value) return null;
  if (typeof value === "string") return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}

function mapAcademic(row) {
  return {
    id: row.id,
    title: row.title,
    item_type: row.item_type,
    due_date: dateOnly(row.due_date),
    estimated_hours: Number(row.estimated_hours),
    completed_hours: Number(row.completed_hours),
    source: row.source || "manual",
    created_at: row.created_at,
  };
}

async function getRecords(userId) {
  const [sleep, stress, mood, water] = await Promise.all([
    db.query(
      `SELECT hours::float AS hours, created_at
       FROM sleep_entries
       WHERE user_id = $1
       ORDER BY created_at ASC
       LIMIT 90`,
      [userId]
    ),
    db.query(
      `SELECT level, created_at
       FROM stress_entries
       WHERE user_id = $1
       ORDER BY created_at ASC
       LIMIT 90`,
      [userId]
    ),
    db.query(
      `SELECT mood, created_at
       FROM mood_entries
       WHERE user_id = $1
       ORDER BY created_at ASC
       LIMIT 60`,
      [userId]
    ),
    db.query(
      `SELECT amount, created_at
       FROM water_entries
       WHERE user_id = $1
       ORDER BY created_at ASC
       LIMIT 90`,
      [userId]
    ),
  ]);

  return {
    sleep: sleep.rows.map((row) => ({
      hours: Number(row.hours),
      created_at: row.created_at,
    })),
    stress: stress.rows.map((row) => ({
      level: Number(row.level),
      created_at: row.created_at,
    })),
    mood: mood.rows.map((row) => ({
      mood: row.mood,
      created_at: row.created_at,
    })),
    water: water.rows.map((row) => ({
      amount: Number(row.amount),
      created_at: row.created_at,
    })),
  };
}

async function getSeed(userId) {
  const sleep = await db.query(
    `SELECT AVG(daily_hours)::float AS avg_sleep, COUNT(*)::int AS sleep_days
     FROM (
       SELECT AVG(hours)::float AS daily_hours
       FROM sleep_entries
       WHERE user_id = $1
       GROUP BY created_at::date
     ) days`,
    [userId]
  );
  const row = sleep.rows[0] || {};
  return {
    sleep_hours: row.avg_sleep == null ? null : Math.round(Number(row.avg_sleep) * 10) / 10,
    sleep_days: Number(row.sleep_days || 0),
  };
}

async function listAcademic(userId) {
  const result = await db.query(
    `SELECT id, title, item_type, to_char(due_date, 'YYYY-MM-DD') AS due_date,
            estimated_hours, completed_hours, source, created_at
     FROM academic_items
     WHERE user_id = $1
     ORDER BY due_date ASC, id ASC`,
    [userId]
  );
  return result.rows.map(mapAcademic);
}

async function createAcademic(userId, item) {
  const result = await db.query(
    `INSERT INTO academic_items
      (user_id, title, item_type, due_date, estimated_hours, completed_hours)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, title, item_type, to_char(due_date, 'YYYY-MM-DD') AS due_date,
               estimated_hours, completed_hours, created_at`,
    [
      userId,
      item.title,
      item.item_type,
      item.due_date,
      item.estimated_hours,
      item.completed_hours,
    ]
  );
  return mapAcademic(result.rows[0]);
}

async function replaceCalendar(userId, items) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `DELETE FROM academic_items WHERE user_id = $1 AND source = 'calendar'`,
      [userId]
    );
    const saved = [];
    for (const item of items) {
      const result = await client.query(
        `INSERT INTO academic_items
          (user_id, title, item_type, due_date, estimated_hours, completed_hours, source)
         VALUES ($1, $2, $3, $4, $5, 0, 'calendar')
         RETURNING id, title, item_type, to_char(due_date, 'YYYY-MM-DD') AS due_date,
                   estimated_hours, completed_hours, source, created_at`,
        [userId, item.title, item.item_type, item.due_date, item.estimated_hours]
      );
      saved.push(mapAcademic(result.rows[0]));
    }
    await client.query("COMMIT");
    return saved;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function deleteAcademic(userId, itemId) {
  const result = await db.query(
    `DELETE FROM academic_items
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [itemId, userId]
  );
  return result.rows[0] || null;
}

function summarizeSimulation(row) {
  const inputs = row.inputs || {};
  const active = inputs.active_scenario || "current";
  const scenario = row.result?.scenarios?.[active] || {};
  return {
    id: row.id,
    is_demo: row.is_demo,
    horizon_days: row.horizon_days,
    created_at: row.created_at,
    active_scenario: active,
    controls: inputs.controls || null,
    balance_score: scenario.balance_score ?? null,
    avg_pressure: scenario.avg_pressure ?? null,
    unmet_hours: scenario.unmet_hours ?? null,
  };
}

async function saveSimulation(userId, payload) {
  const result = await db.query(
    `INSERT INTO future_simulations
      (user_id, is_demo, horizon_days, inputs, assumptions, result)
     VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb)
     RETURNING id, is_demo, horizon_days, inputs, result, created_at`,
    [
      userId,
      payload.isDemo,
      payload.horizonDays,
      JSON.stringify(payload.inputs),
      JSON.stringify(payload.assumptions),
      JSON.stringify(payload.result),
    ]
  );
  return summarizeSimulation(result.rows[0]);
}

async function listSimulations(userId) {
  const result = await db.query(
    `SELECT id, is_demo, horizon_days, inputs, result, created_at
     FROM future_simulations
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 20`,
    [userId]
  );
  return result.rows.map(summarizeSimulation);
}

async function getSimulation(userId, simulationId) {
  const result = await db.query(
    `SELECT id, is_demo, horizon_days, inputs, assumptions, created_at
     FROM future_simulations
     WHERE id = $1 AND user_id = $2`,
    [simulationId, userId]
  );
  return result.rows[0] || null;
}

module.exports = {
  ensureSchema,
  getRecords,
  getSeed,
  listAcademic,
  createAcademic,
  replaceCalendar,
  deleteAcademic,
  saveSimulation,
  listSimulations,
  getSimulation,
};
