// import axios from "axios";
// import { getToken, getRefreshToken, setToken, logout, setSubscriptionExpired } from "./auth";

// const api = axios.create({
//   baseURL: "http://localhost:8080/api",
//   headers: { Accept: "application/json" },
// });

// api.interceptors.request.use((config) => {
//   const token = getToken();
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   if (config.data instanceof FormData) delete config.headers["Content-Type"];
//   else config.headers["Content-Type"] = "application/json";

//   // FIX: browser was serving GET /api/units (and other GETs) straight from
//   // disk cache when the URL was identical across logins (e.g. same
//   // ?page=0&size=10), regardless of a changed Authorization header. That
//   // meant a second admin's request never reached the backend at all, and
//   // they silently saw the first admin's cached response. Force no-cache
//   // on every request so the browser always revalidates with the server.
//   config.headers["Cache-Control"] = "no-cache";
//   config.headers["Pragma"] = "no-cache";

//   return config;
// });

// let isRefreshing = false;
// let failedQueue: {
//   resolve: (token: string) => void;
//   reject: (err: any) => void;
// }[] = [];

// const processQueue = (error: any, token: string | null = null) => {
//   failedQueue.forEach((p) => {
//     if (error) p.reject(error);
//     else p.resolve(token!);
//   });
//   failedQueue = [];
// };

// api.interceptors.response.use(
//   (res) => res,
//   async (err) => {
//     const orig = err.config;

//     // The backend's SubscriptionAccessFilter returns this shape when an
//     // ADMIN's hostel subscription has lapsed. Sync the local flag so
//     // AppLayout/ProtectedRoute redirect into My Subscription on the very
//     // next render, even if the frontend's own cached flag was stale.
//     if (err.response?.status === 403 && err.response?.data?.data?.subscriptionExpired) {
//       setSubscriptionExpired(true);
//     }

//     if (err.response?.status === 401 && !orig._retry) {
//       if (isRefreshing) {
//         return new Promise((resolve, reject) => {
//           failedQueue.push({ resolve, reject });
//         })
//           .then((token) => {
//             orig.headers.Authorization = `Bearer ${token}`;
//             return api(orig);
//           })
//           .catch((e) => Promise.reject(e));
//       }

//       orig._retry = true;
//       isRefreshing = true;

//       try {
//         const { data } = await axios.post("http://localhost:8080/api/auth/refresh", {
//           refreshToken: getRefreshToken(),
//         });
//         const token = data.data.token;
//         setToken(token);
//         api.defaults.headers.common.Authorization = `Bearer ${token}`;
//         orig.headers.Authorization = `Bearer ${token}`;
//         processQueue(null, token);
//         return api(orig);
//       } catch (refreshErr) {
//         processQueue(refreshErr, null);
//         logout();
//         return Promise.reject(refreshErr);
//       } finally {
//         isRefreshing = false;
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

  if (config.data instanceof FormData) {
    // IMPORTANT: never set a Content-Type ourselves for multipart bodies.
    // The browser has to generate this header itself (multipart/form-data;
    // boundary=...) once it sees the actual FormData payload at send time.
    // If we (or axios' default JSON transform) set *any* Content-Type
    // first — even just "multipart/form-data" with no boundary — the
    // browser will only patch in the boundary and leave any other
    // parameter (like a stray ";charset=UTF-8") in place, which is
    // exactly the header Spring's multipart parser rejects with
    // "Content-Type ... is not supported".
    //
    // config.headers is an AxiosHeaders instance here, not a plain
    // object — use its real delete() method rather than the `delete`
    // operator on a bracket key, which can silently no-op depending on
    // how the header was set upstream (instance defaults, a prior
    // interceptor, etc.).
    config.headers.delete("Content-Type");
    // Also bypass axios' own JSON transformRequest for this request, as
    // an extra guarantee it won't touch the Content-Type/body at all.
    config.transformRequest = (data) => data;
  } else {
    config.headers["Content-Type"] = "application/json";
  }

  // FIX: browser was serving GET /api/units (and other GETs) straight from
  // disk cache when the URL was identical across logins (e.g. same
  // ?page=0&size=10), regardless of a changed Authorization header. That
  // meant a second admin's request never reached the backend at all, and
  // they silently saw the first admin's cached response. Force no-cache
  // on every request so the browser always revalidates with the server.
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