// src/api/apiClient.js
import axios from "axios";

const API_BASE = "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// helper state for refresh logic
let isRefreshing = false;
let subscribers = [];

function onRefreshed(token) {
  subscribers.forEach(cb => cb(token));
  subscribers = [];
}
function addSubscriber(cb) {
  subscribers.push(cb);
}

api.interceptors.request.use(cfg => {
  const access = localStorage.getItem("access_token");
  if (access) cfg.headers["Authorization"] = `Bearer ${access}`;
  return cfg;
});

// response interceptor: when 401, try refresh and retry the original request
api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;
    // guard: original might be undefined for some errors
    if (!original) return Promise.reject(err);

    if (err.response && err.response.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem("refresh_token");
      if (!refresh) return Promise.reject(err);

      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const r = await axios.post(`${API_BASE}/token/refresh/`, { refresh });
          const newAccess = r.data.access;
          localStorage.setItem("access_token", newAccess);
          // update axios instance default so next requests use new token
          api.defaults.headers.common["Authorization"] = `Bearer ${newAccess}`;
          isRefreshing = false;
          onRefreshed(newAccess);
        } catch (e) {
          isRefreshing = false;
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          // clear default header too
          delete api.defaults.headers.common["Authorization"];
          return Promise.reject(e);
        }
      }

      // queue requests while refresh is in progress
      return new Promise((resolve, reject) => {
        addSubscriber(token => {
          original.headers["Authorization"] = `Bearer ${token}`;
          resolve(axios(original));
        });
      });
    }
    return Promise.reject(err);
  }
);

export default api;
