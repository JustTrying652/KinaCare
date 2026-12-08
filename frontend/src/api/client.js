const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";
const ACCESS_KEY = "mamacare.access";
const REFRESH_KEY = "mamacare.refresh";

export const tokens = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

let onAuthFailure = () => {};
export function setAuthFailureHandler(fn) { onAuthFailure = fn; }

// ---------- turning DRF error bodies into readable text ----------
function prettify(field) {
  return field.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function extractMessage(data) {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(" ");
  if (data.detail) return String(data.detail);
  return Object.entries(data)
    .map(([field, msgs]) => {
      const text = Array.isArray(msgs) ? msgs.join(" ") : String(msgs);
      return field === "non_field_errors" ? text : `${prettify(field)}: ${text}`;
    })
    .join(" ");
}

export function fieldErrors(err) {
  const out = {};
  if (err?.data && typeof err.data === "object" && !Array.isArray(err.data)) {
    for (const [key, value] of Object.entries(err.data)) {
      out[key] = Array.isArray(value) ? value.join(" ") : String(value);
    }
  }
  return out;
}

// ---------- token refresh (one refresh at a time) ----------
let refreshing = null;

async function refreshAccessToken() {
  if (!tokens.refresh) return false;
  try {
    const res = await fetch(`${API_URL}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: tokens.refresh }),
    });
    if (!res.ok) return false;
    tokens.set(await res.json());
    return true;
  } catch {
    return false;
  }
}

function refreshOnce() {
  if (!refreshing) {
    refreshing = refreshAccessToken().finally(() => { refreshing = null; });
  }
  return refreshing;
}

// ---------- core request ----------
async function request(path, { method = "GET", body, auth = true } = {}, retry = true) {
  const headers = { "Content-Type": "application/json" };
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check that the backend is running.", 0, null);
  }

  if (res.status === 401 && auth && retry && tokens.refresh) {
    if (await refreshOnce()) return request(path, { method, body, auth }, false);
    tokens.clear();
    onAuthFailure();
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(extractMessage(data) || "Something went wrong.", res.status, data);
  }
  return data;
}

const post = (path, body) => request(path, { method: "POST", body });

// ---------- every endpoint the app uses ----------
export const api = {
  // auth
  login: (username, password) =>
    request("/auth/login/", { method: "POST", body: { username, password }, auth: false }),
  register: (payload) =>
    request("/auth/register/", { method: "POST", body: payload, auth: false }),
  me: () => request("/auth/me/"),

  // pregnancy
  getProfile: () => request("/pregnancy/profile/"),
  saveProfile: (payload, exists) =>
    request("/pregnancy/profile/", { method: exists ? "PATCH" : "POST", body: payload }),
  getContacts: () => request("/pregnancy/contacts/"),
  markAttended: (id, date) =>
    request(`/pregnancy/contacts/${id}/`, { method: "PATCH", body: { attended_on: date } }),
  getDangerSigns: () => request("/pregnancy/danger-signs/"),
  checkDangerSigns: (signs) => post("/pregnancy/danger-check/", { signs }),

  // facilities + appointments
  getFacilities: (search = "") =>
    request(`/facilities/${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  getAppointments: (query = "") => request(`/appointments/${query}`),
  getAppointment: (id) => request(`/appointments/${id}/`),
  createAppointment: (payload) => post("/appointments/", payload),
  cancelAppointment: (id, reason = "") => post(`/appointments/${id}/cancel/`, { reason }),
  rescheduleAppointment: (id, date) => post(`/appointments/${id}/reschedule/`, { date }),
  setAppointmentStatus: (id, status) => post(`/appointments/${id}/status/`, { status }),
  proposeAppointment: (id, date, time) => post(`/appointments/${id}/propose/`, { date, time }),
  acceptProposal: (id) => post(`/appointments/${id}/accept/`, {}),
  rejectProposal: (id) => post(`/appointments/${id}/reject/`, {}),

  // payments (Delivery Fund)
  getFund: () => request("/payments/fund/"),
  saveFund: (goalAmount, exists) =>
    request("/payments/fund/", {
      method: exists ? "PATCH" : "POST",
      body: { goal_amount: goalAmount },
    }),
  getFundTransactions: () => request("/payments/fund/transactions/"),
  getPublicFund: (token) => request(`/payments/public/${token}/`, { auth: false }),
  contribute: (token, payload) =>
    request(`/payments/public/${token}/contribute/`, { method: "POST", body: payload, auth: false }),
  contributionStatus: (token, checkoutId) =>
    request(`/payments/public/${token}/status/${checkoutId}/`, { auth: false }),
};