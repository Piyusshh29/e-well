import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const QUEUE_KEY = "ewell_offline_queue";
const QUEUEABLE = ["/mood", "/water", "/sleep", "/stress", "/reminders"];

const readQueue = () => {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
  } catch {
    return [];
  }
};

const writeQueue = (queue) => {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
};

export const flushOfflineQueue = async () => {
  const queue = readQueue();
  if (!queue.length || !navigator.onLine) return;
  const remaining = [];
  for (const item of queue) {
    try {
      await api.request(item);
    } catch {
      remaining.push(item);
    }
  }
  writeQueue(remaining);
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const config = error.config || {};
    const method = (config.method || "get").toLowerCase();
    const url = config.url || "";
    const canQueue =
      !error.response &&
      method !== "get" &&
      QUEUEABLE.some((path) => url.startsWith(path));

    if (canQueue) {
      const queue = readQueue();
      queue.push({
        url: config.url,
        method: config.method,
        data: config.data,
      });
      writeQueue(queue);
    }

    if (error.response?.status === 401 && !url.includes("/auth/")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      import("./campusCache").then(({ clearCampusOverview, clearCurrentUser }) => {
        clearCampusOverview();
        clearCurrentUser();
      });
      const loginPath = window.location.pathname.startsWith("/teacher") ? "/teacher/login" : "/login";
      if (window.location.pathname !== loginPath) {
        window.location.assign(loginPath);
      }
    }
    return Promise.reject(error);
  }
);

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    flushOfflineQueue();
  });
}

export default api;
