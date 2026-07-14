// import axios from "axios";
// import { getToken, getRefreshToken, setToken, logout } from "./auth";

// const api = axios.create({
//   baseURL: "http://localhost:8080/api",
//   headers: { Accept: "application/json" },
// });

// api.interceptors.request.use((config) => {
//   const token = getToken();
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   if (config.data instanceof FormData) delete config.headers["Content-Type"];
//   else config.headers["Content-Type"] = "application/json";
//   return config;
// });

// api.interceptors.response.use(
//   (res) => res,
//   async (err) => {
//     const orig = err.config;
//     if (err.response?.status === 401 && !orig._retry) {
//       orig._retry = true;
//       try {
//         const { data } = await axios.post("http://localhost:8080/api/auth/refresh", {
//           refreshToken: getRefreshToken(),
//         });
//         const token = data.data.token;
//         setToken(token);
//         orig.headers.Authorization = `Bearer ${token}`;
//         return api(orig);
//       } catch {
//         logout();
//       }
//     }
//     return Promise.reject(err);
//   }
// );

// export default api;







import axios from "axios";
import { getToken, getRefreshToken, setToken, logout, setSubscriptionExpired } from "./auth";

const api = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (config.data instanceof FormData) delete config.headers["Content-Type"];
  else config.headers["Content-Type"] = "application/json";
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

    // The backend's SubscriptionAccessFilter returns this shape when an
    // ADMIN's hostel subscription has lapsed. Sync the local flag so
    // AppLayout/ProtectedRoute redirect into My Subscription on the very
    // next render, even if the frontend's own cached flag was stale.
    if (err.response?.status === 403 && err.response?.data?.data?.subscriptionExpired) {
      setSubscriptionExpired(true);
    }

    if (err.response?.status === 401 && !orig._retry) {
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
        const { data } = await axios.post("http://localhost:8080/api/auth/refresh", {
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

    return Promise.reject(err);
  }
);

export default api;