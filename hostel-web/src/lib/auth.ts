// import { Role } from "./types";

// export const getToken = (): string | null =>
//   sessionStorage.getItem("token");

// export const getRefreshToken = (): string | null =>
//   sessionStorage.getItem("refreshToken");

// export const setToken = (token: string) =>
//   sessionStorage.setItem("token", token);

// export const getUserRole = (): Role | null => {
//   const role = sessionStorage.getItem("role");
//   if (role === "SUPER_ADMIN" || role === "ADMIN" || role === "WARDEN" || role === "TENANT") {
//     return role as Role;
//   }
//   return null;
// };

// export const logout = () => {
//   sessionStorage.removeItem("token");
//   sessionStorage.removeItem("refreshToken");
//   sessionStorage.removeItem("role");
//   sessionStorage.removeItem("branchId");
//   window.location.href = "/";
// };














import { Role } from "./types";

export const getToken = (): string | null =>
  sessionStorage.getItem("token");

export const getRefreshToken = (): string | null =>
  sessionStorage.getItem("refreshToken");

export const setToken = (token: string) =>
  sessionStorage.setItem("token", token);

export const getUserRole = (): Role | null => {
  const role = sessionStorage.getItem("role");
  if (role === "SUPER_ADMIN" || role === "ADMIN" || role === "WARDEN" || role === "TENANT") {
    return role as Role;
  }
  return null;
};

// ─── NEW: profile getters/setters ──────────────────────────
export const setUserProfile = (data: {
  email?: string;
  name?: string;
  phone?: string;
  hostelId?: number | null;
  hostelName?: string | null;
}) => {
  if (data.email) sessionStorage.setItem("email", data.email);
  if (data.name)  sessionStorage.setItem("displayName", data.name);
  if (data.phone) sessionStorage.setItem("phone", data.phone);
  // hostelId/hostelName are only meaningful for ADMIN accounts, and can
  // legitimately be null (no hostel assigned yet) — always sync so a
  // reassignment or a login by an unassigned admin doesn't leave a stale
  // value from a previous session.
  if (data.hostelId != null) sessionStorage.setItem("hostelId", String(data.hostelId));
  else sessionStorage.removeItem("hostelId");
  if (data.hostelName) sessionStorage.setItem("hostelName", data.hostelName);
  else sessionStorage.removeItem("hostelName");
};

export const getUserEmail = (): string =>
  sessionStorage.getItem("email") ?? sessionStorage.getItem("userEmail") ?? "";

export const getUserDisplayName = (): string =>
  sessionStorage.getItem("displayName") ?? "";

export const getUserPhone = (): string =>
  sessionStorage.getItem("phone") ?? "";

export const getUserHostelId = (): number | null => {
  const v = sessionStorage.getItem("hostelId");
  return v ? Number(v) : null;
};

export const getUserHostelName = (): string | null =>
  sessionStorage.getItem("hostelName");
// ─────────────────────────────────────────────────────────

export const logout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("refreshToken");
  sessionStorage.removeItem("role");
  sessionStorage.removeItem("branchId");
  sessionStorage.removeItem("email");
  sessionStorage.removeItem("displayName");
  sessionStorage.removeItem("phone");
  sessionStorage.removeItem("hostelId");
  sessionStorage.removeItem("hostelName");
  window.location.href = "/";
};