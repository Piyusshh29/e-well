const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const resolvePythonPath = () => {
  const windowsPython = path.join(__dirname, "..", "futureverse", ".venv", "Scripts", "python.exe");
  const unixPython = path.join(__dirname, "..", "futureverse", ".venv", "bin", "python");
  if (process.platform === "win32" && fs.existsSync(windowsPython)) return windowsPython;
  if (fs.existsSync(unixPython)) return unixPython;
  if (fs.existsSync(windowsPython)) return windowsPython;
  return process.platform === "win32" ? "python" : "python3";
};

const pythonPath = resolvePythonPath();
const scriptPath = path.join(__dirname, "..", "futureverse", "engine.py");

let child = null;
let buffer = "";
let active = null;
const queue = [];

function settle(job, callback) {
  if (!job || job.settled) return;
  job.settled = true;
  clearTimeout(job.timer);
  callback();
}

function failAll(error) {
  const current = active;
  active = null;
  const waiting = queue.splice(0);
  settle(current, () => current.reject(error));
  waiting.forEach((job) => settle(job, () => job.reject(error)));
}

function start() {
  child = spawn(pythonPath, [scriptPath], {
    windowsHide: true,
    env: { ...process.env, PYTHONUNBUFFERED: "1", PYTHONIOENCODING: "utf-8" },
  });
  buffer = "";

  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let newline = buffer.indexOf("\n");
    while (newline !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
      if (!line || !active) continue;
      const job = active;
      active = null;
      try {
        const parsed = JSON.parse(line);
        if (!parsed.ok) {
          settle(job, () => job.reject(new Error(parsed.error || "Simulation failed")));
        } else {
          settle(job, () => job.resolve(parsed));
        }
      } catch (error) {
        settle(job, () => job.reject(error));
      }
      pump();
    }
  });

  child.stderr.on("data", (chunk) => {
    const text = chunk.toString("utf8").trim();
    if (text) console.error("Futureverse engine:", text);
  });

  child.on("error", (error) => {
    child = null;
    failAll(error);
  });

  child.on("exit", () => {
    child = null;
    if (active || queue.length) {
      failAll(new Error("Simulation engine stopped"));
    }
  });
}

function pump() {
  if (active || queue.length === 0) return;
  if (!child) {
    try {
      start();
    } catch (error) {
      failAll(error);
      return;
    }
  }
  active = queue.shift();
  active.timer = setTimeout(() => {
    const job = active;
    active = null;
    settle(job, () => job.reject(new Error("Simulation timed out")));
    if (child) {
      child.kill();
      child = null;
    }
  }, 20000);
  child.stdin.write(`${JSON.stringify(active.payload)}\n`);
}

function simulate(payload) {
  return new Promise((resolve, reject) => {
    queue.push({
      payload,
      settled: false,
      timer: null,
      resolve,
      reject,
    });
    pump();
  });
}

function parseCalendar(filePath, today) {
  const parserPath = path.join(__dirname, "..", "futureverse", "parse_calendar.py");
  return new Promise((resolve, reject) => {
    const childProcess = spawn(pythonPath, [parserPath, filePath, today], {
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    });
    let out = "";
    let err = "";
    childProcess.stdout.on("data", (chunk) => {
      out += chunk.toString("utf8");
    });
    childProcess.stderr.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    childProcess.on("error", reject);
    childProcess.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(err || "Calendar reader failed"));
        return;
      }
      try {
        resolve(JSON.parse(out));
      } catch (error) {
        reject(error);
      }
    });
  });
}

module.exports = { simulate, parseCalendar };
