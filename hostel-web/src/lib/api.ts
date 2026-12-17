import axios from "axios";
import { getToken, getRefreshToken, setToken, logout } from "./auth";

const API_URL = "https://hostel-service-jgls.onrender.com/api";

const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;

  if (config.data instanceof FormData) {
    config.headers.delete("Content-Type");
    config.transformRequest = (data) => data;
  } else {
    config.headers["Content-Type"] = "application/json";
  }

  config.headers["Cache-Control"] = "no-cache";
  config.headers["Pragma"] = "no-cache";

  return config;
});

let isRefreshing = false;
let failedQueue: {
  resolve: (token: string) => void;
  reject: (err: any) => void;
}[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token!);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const orig = err.config;

    if (err.response?.headers?.["x-account-deactivated"] === "true") {
      logout();
      return Promise.reject(err);
    }

    // Login / refresh calls answer 401 for a wrong password or a dead refresh token;
    // unauthenticated /public calls also must never kick visitors to /login.
    const isAuthCall = typeof orig?.url === "string" && orig.url.includes("/auth/");
    const isPublicCall = typeof orig?.url === "string" && orig.url.includes("/public/");
    const hasSession = Boolean(getToken() || getRefreshToken());

    if (err.response?.status === 401 && !orig._retry && !isAuthCall && !isPublicCall && hasSession) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            orig.headers.Authorization = `Bearer ${token}`;
            return api(orig);
          })
          .catch((e) => Promise.reject(e));
      }

      orig._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken: getRefreshToken(),
        });
        const token = data.data.token;
        setToken(token);
        api.defaults.headers.common.Authorization = `Bearer ${token}`;
        orig.headers.Authorization = `Bearer ${token}`;
        processQueue(null, token);
        return api(orig);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        logout();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    // A 403 usually means the Super Admin just switched a page OFF for this
    // user. Tell the app shell so it can re-read permissions and, if needed,
    // move the user off the page they can no longer use.
    if (err.response?.status === 403) {
      if (err.response?.data?.code === "MODULE_LOCKED") {
        // Plan-based lock (self-registered customer): show the upgrade notice, and re-read the plan.
        window.dispatchEvent(new CustomEvent("hms:module-locked", { detail: { module: err.response.data.module } }));
      } else {
        window.dispatchEvent(new Event("hms:permissions-stale"));
      }
    }

    return Promise.reject(err);
  }
);

export default api;