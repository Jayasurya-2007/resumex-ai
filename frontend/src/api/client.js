import axios from "axios";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE,
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

const TOKEN_KEY = "resumex_token";

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setStoredToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
};

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (!err) return fallback;
  if (err.response?.data?.detail) {
    if (typeof err.response.data.detail === "string") {
      return err.response.data.detail;
    }
    return JSON.stringify(err.response.data.detail);
  }
  if (err.code === "ECONNABORTED") {
    return "Request timed out. The server may be waking up — please retry.";
  }
  if (err.message === "Network Error") {
    return "Unable to reach the RESUMEX AI server. Ensure the backend API is running.";
  }
  return err.message || fallback;
}

// ── Health ─────────────────────────────────────────────────────────────────────
export const healthAPI = {
  check: () => api.get("/api/health").then((r) => r.data),
};

// ── Authentication ─────────────────────────────────────────────────────────────
export const authAPI = {
  register: (payload) => api.post("/api/auth/register", payload).then((r) => r.data),
  login: (payload) => api.post("/api/auth/login", payload).then((r) => r.data),
  me: () => api.get("/api/auth/me").then((r) => r.data),
  updateMe: (payload) => api.patch("/api/auth/me", payload).then((r) => r.data),
  deleteMe: () => api.delete("/api/auth/me").then((r) => r.data),
};

// ── Resume Analysis & Improvement ──────────────────────────────────────────────
export const resumeAPI = {
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post("/api/resume/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  analyze: (payload) => api.post("/api/resume/analyze", payload).then((r) => r.data),
  improve: (payload) => api.post("/api/resume/improve", payload).then((r) => r.data),
  history: () => api.get("/api/resume/history").then((r) => r.data),
  getById: (id) => api.get(`/api/resume/${id}`).then((r) => r.data),
  remove: (id) => api.delete(`/api/resume/${id}`).then((r) => r.data),
  downloadReport: async (id, filename = "RESUMEX_AI_Report.pdf") => {
    const response = await api.get(`/api/resume/${id}/report`, {
      responseType: "blob",
    });
    const blob = new Blob([response.data], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const disposition = response.headers["content-disposition"];
    let downloadName = filename;
    if (disposition) {
      const match = disposition.match(/filename="?([^"]+)"?/i);
      if (match?.[1]) downloadName = match[1];
    }
    link.setAttribute("download", downloadName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default api;
