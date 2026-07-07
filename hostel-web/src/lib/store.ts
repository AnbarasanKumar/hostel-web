// import { setUserProfile } from "./auth";
// import api from "./api";
// import {
//   Room, Bed, EBReading, Rent, Tenant, Flat, FlatRequest, Role,
//   PaymentMode, TenantEBBill, Branch, BranchRequest, TenantRequest,
//   LoginResponse, User, Complaint, ComplaintStatus, FoodTimetable,
//   FoodTimetableRequest, Announcement, AnnouncementRequest, Admin,
//   AdminPageResponse, AdminRequest, RegisterUserRequest,
//   Hostel, HostelRequest,PaymentTransaction,
// } from "./types";

// /* ── Shared helpers ───────────────────────────────────────────────────── */

// /** Unwrap paginated API response into a consistent shape. */
// const page = (res: any) => ({
//   content:       res.data?.data?.content ?? res.data?.content ?? [],
//   totalElements: res.data?.data?.totalElements ?? res.data?.totalElements ?? 0,
// });

// /** Unwrap `.data.data` from any response. */
// const d = (res: any) => res.data.data;

// /** Throw if the current user lacks write access.
//  *  FIX: removed stray leading space before "SUPER_ADMIN" that was
//  *  causing guard() to reject the SUPER_ADMIN role and throw
//  *  "Access denied" before any API call was made. */
// const guard = () => {
//   const role = getUserRole();
//   if (!["SUPER_ADMIN", "ADMIN", "WARDEN", "TENANT"].includes(role))
//     throw new Error("Access denied");
// };

// /** Fetch every page of a paginated endpoint and return all items. */
// export async function fetchAllPages<T>(
//   fetcher: (page: number, size: number) => Promise<{ content: T[]; totalElements: number }>,
//   pageSize = 10
// ): Promise<T[]> {
//   const first = await fetcher(0, pageSize);
//   if (first.totalElements <= pageSize) return first.content;
//   const rest = await Promise.all(
//     Array.from({ length: Math.ceil(first.totalElements / pageSize) - 1 }, (_, i) =>
//       fetcher(i + 1, pageSize)
//     )
//   );
//   return [...first.content, ...rest.flatMap((r) => r.content)];
// }

// /* ── Auth ─────────────────────────────────────────────────────────────── */

// export const loginUser = async (email: string, password: string): Promise<LoginResponse> => {
//   const res = d(await api.post("/auth/login", { email, password }));
//   sessionStorage.setItem("token", res.token);
//   sessionStorage.setItem("refreshToken", res.refreshToken);
//   sessionStorage.setItem("role", res.role);

//   // FIX: clear any tenantId cached under a PRIOR session. Without this,
//   // logging in as a different tenant in the same tab reuses the old
//   // tenant's id from sessionStorage, which the backend then correctly
//   // rejects with 403 ("you can only view your own records") on
//   // /rents/tenant/{id} and /payments/tenant/{id} — surfacing as
//   // "Failed to load pending dues" / "Failed to load payment history"
//   // on the Payments page even though the Dashboard (which resolves its
//   // tenant context independently) shows the correct figures.
//   sessionStorage.removeItem("tenantId");
//   sessionStorage.removeItem("tenantIdToken");

//   if (res.branchId != null) sessionStorage.setItem("branchId", String(res.branchId));
//   setUserProfile({
//     email: res.email,
//     name: res.name,
//     phone: res.phone,
//     hostelId: res.hostelId ?? null,
//     hostelName: res.hostelName ?? null,
//   });
//   return res;
// };

// /* ── My Profile (cached + de-duplicated) ──────────────────────────────
//    AppLayout and ProfilePage both call getMyProfile() independently on
//    every mount, which was firing duplicate /users/me requests on every
//    navigation (visible in the network tab). This caches the resolved
//    profile briefly and collapses concurrent calls into one request.

//    The cache is keyed by the current auth token rather than cleared via
//    a cross-import from auth.ts (which would create a circular dependency:
//    auth.ts -> store.ts -> auth.ts). Instead, if the token in sessionStorage
//    changes — e.g. logout() clears it, or a different user logs in — the
//    cache simply detects the mismatch and refetches automatically. */

// let profileCache: { data: User; ts: number; token: string | null } | null = null;
// let profileInFlight: Promise<User> | null = null;
// const PROFILE_CACHE_MS = 30_000; // 30s — covers a page's mounts without going stale

// export const getMyProfile = async (forceRefresh = false): Promise<User> => {
//   const currentToken = sessionStorage.getItem("token");
//   const now = Date.now();

//   const cacheValid =
//     !forceRefresh &&
//     profileCache !== null &&
//     profileCache.token === currentToken &&
//     now - profileCache.ts < PROFILE_CACHE_MS;

//   if (cacheValid) {
//     return profileCache!.data;
//   }

//   // If a different user's token is now active, any stale in-flight
//   // request belongs to the old session — don't reuse it.
//   if (!forceRefresh && profileInFlight && profileCache?.token === currentToken) {
//     return profileInFlight;
//   }

//   profileInFlight = (async () => {
//     try {
//       const data = await d(await api.get("/users/me"));
//       profileCache = { data, ts: Date.now(), token: currentToken };
//       return data;
//     } finally {
//       profileInFlight = null;
//     }
//   })();

//   return profileInFlight;
// };

// export const updateMyProfile = async (data: { name: string; phone: string }): Promise<User> => {
//   const updated = d(await api.put("/users/me", data));
//   // Invalidate immediately so the next getMyProfile() call refetches
//   // instead of serving the pre-edit cached copy.
//   profileCache = null;
//   return updated;
// };

// export const getUserRole = (): Role => {
//   const role = sessionStorage.getItem("role");
//   return (["SUPER_ADMIN", "ADMIN", "WARDEN", "TENANT"].includes(role!)
//     ? role
//     : "WARDEN") as Role;
// };

// export const isTokenExpired = (token?: string): boolean => {
//   if (!token) return true;
//   try {
//     return Date.now() >= JSON.parse(atob(token.split(".")[1])).exp * 1000;
//   } catch {
//     return true;
//   }
// };

// /* ── Tenant identity (cached + token-bound) ───────────────────────────
//    Resolves the logged-in tenant's own tenantId, used by PaymentsPage
//    and any other tenant-scoped screen. Bound to the current auth token
//    so switching accounts in the same tab can never leak a stale id into
//    a new session — the moment the token differs, the cache is ignored
//    and a fresh /dashboard/tenant lookup is made. */

// export const getCachedTenantId = (): number | null => {
//   const currentToken = sessionStorage.getItem("token");
//   const cachedToken   = sessionStorage.getItem("tenantIdToken");
//   const cachedId      = Number(sessionStorage.getItem("tenantId") || 0);

//   if (cachedId && cachedToken === currentToken) return cachedId;
//   return null;
// };

// export const setCachedTenantId = (tenantId: number): void => {
//   sessionStorage.setItem("tenantId", String(tenantId));
//   sessionStorage.setItem("tenantIdToken", sessionStorage.getItem("token") ?? "");
// };

// export const resolveTenantId = async (): Promise<number | null> => {
//   const cached = getCachedTenantId();
//   if (cached) return cached;

//   const res = await api.get("/dashboard/tenant");
//   const tid = res.data?.data?.tenantId ?? res.data?.tenantId ?? null;
//   if (tid) setCachedTenantId(tid);
//   return tid;
// };

// /* ── Generic paginated fetcher factory ───────────────────────────────── */

// const pageFetch = (path: string) =>
//   async (pg = 0, size = 10) => page(await api.get(path, { params: { page: pg, size } }));

// /* ── Rooms ────────────────────────────────────────────────────────────── */

// export const fetchRooms = pageFetch("/rooms");
// export const getRooms   = fetchRooms;

// export const createRoom = async (data: {
//   roomNumber: string; hostelType: string; totalBeds: number;
//   rentPerBed: number; unitId: number; flatId?: number | null;
// }): Promise<Room> => { guard(); return d(await api.post("/rooms", data)); };

// export const editRoom   = async (roomId: number, data: Partial<Room>): Promise<Room> =>
//   { guard(); return d(await api.put(`/rooms/${roomId}`, data)); };

// export const removeRoom = async (roomId: number): Promise<void> =>
//   { guard(); await api.delete(`/rooms/${roomId}`); };

// /* ── Beds ─────────────────────────────────────────────────────────────── */

// export const fetchBeds = pageFetch("/beds");
// export const getBeds   = fetchBeds;

// export const updateBedStatus = async (bedId: number, isOccupied: boolean): Promise<Bed> =>
//   { guard(); return d(await api.put(`/beds/${bedId}`, { occupied: isOccupied })); };

// /* ── Tenants ──────────────────────────────────────────────────────────── */

// export const fetchTenants = pageFetch("/tenants");
// export const getTenants   = fetchTenants;

// export const getActiveTenants = async (pg = 0, size = 10): Promise<Tenant[]> =>
//   (await fetchTenants(pg, size)).content.filter((t: Tenant) => t.status === "Active");

// export const getActiveTenantsByRoom = async (roomId: number): Promise<Tenant[]> =>
//   (await getActiveTenants()).filter((t) => Number(t.roomId) === Number(roomId));

// export const addTenant = async (data: TenantRequest | FormData): Promise<Tenant> =>
//   { guard(); return d(await api.post("/tenants", data)); };

// export const importTenantsExcel = async (file: File): Promise<string> => {
//   guard();
//   const fd = new FormData();
//   fd.append("file", file);
//   return d(await api.post("/tenants/import", fd));
// };

// export const deleteTenant = async (tenantId: number | string): Promise<void> => {
//   guard();
//   if (!tenantId) throw new Error("Invalid tenant ID");
//   await api.delete(`/tenants/${tenantId}`);
// };

// export const checkoutTenant = async (
//   tenantId: number,
//   currentReading?: number | null,
//   acFinalReading?: number | null
// ): Promise<Tenant> => {
//   guard();
//   return d(await api.put(`/tenants/${tenantId}/checkout`, {
//     finalReading: currentReading ?? null,
//     acFinalReading: acFinalReading ?? null,
//   }));
// };

// export const updateTenant = async (
//   tenantId: number | string, data: TenantRequest | FormData
// ): Promise<Tenant> => d(await api.put(`/tenants/${tenantId}`, data));

// /* ── EB Readings ──────────────────────────────────────────────────────── */

// export const fetchEBReadings = pageFetch("/eb-readings");
// export const getEBReadings   = fetchEBReadings;

// export const addEBReading = async (data: EBReading): Promise<EBReading> =>
//   { guard(); return d(await api.post("/eb-readings", data)); };

// export const updateEBReading = async (id: string, data: Partial<EBReading>): Promise<EBReading> =>
//   { guard(); return d(await api.put(`/eb-readings/${id}`, data)); };

// export const deleteEBReading = async (id: string): Promise<void> =>
//   { guard(); await api.delete(`/eb-readings/${id}`); };

// /* ── Rents ────────────────────────────────────────────────────────────── */

// export const fetchRents = pageFetch("/rents");
// export const getRents   = fetchRents;

// export const generateRent = async (data: {
//   tenantId: string; roomId: string; rentMonth: number;
//   rentYear: number; rentAmount: number; ebAmount: number;
// }): Promise<Rent> => { guard(); return d(await api.post("/rents/generate", data)); };

// export const recordRentPayment = async (
//   rentId: string | number,
//   paymentMode: PaymentMode,
//   paymentStatus: "PENDING" | "PAID" | "PARTIAL"
// ): Promise<Rent> => {
//   guard();
//   return d(await api.put(`/rents/${rentId}/payment`, { paymentMode, paymentStatus }));
// };

// export const deleteRent = async (rentId: string): Promise<void> =>
//   { guard(); await api.delete(`/rents/${rentId}`); };

// /* ── Tenant EB Bill ───────────────────────────────────────────────────── */

// export const getTenantWiseEBBill = async ({
//   roomId, flatId,
// }: { roomId?: number | null; flatId?: number | null }): Promise<TenantEBBill[]> => {
//   if (!roomId && !flatId) throw new Error("roomId or flatId required");
//   const url = roomId
//     ? `/eb-readings/tenant-wise-bill/room?roomId=${roomId}`
//     : `/eb-readings/tenant-wise-bill/flat?flatId=${flatId}`;
//   return (await api.get(url)).data?.data ?? [];
// };

// /* ── Record Payment ───────────────────────────────────────────────────── */

// export const recordPayment = async (
//   rentId: string | number, paymentMode: string, amount: number, transactionId?: string
// ) => (await api.put(`/rents/${rentId}/payment`, { paymentMode, amount, transactionId })).data;

// /* ── Checkout Summary ─────────────────────────────────────────────────── */

// export const getCheckoutSummary = async (tenantId: string | number) => {
//   const id = Number(tenantId);
//   const { content } = await fetchTenants(0, 500);
//   const tenant = content.find((t: Tenant) => Number(t.id) === id);
//   if (!tenant) return null;
//   const rents: Rent[] = (await api.get(`/rents/tenant/${id}`)).data?.data ?? [];
//   const pendingRents  = rents.filter((r) => r.paymentStatus !== "PAID");
//   return { tenant, pendingRents, totalRentDue: pendingRents.reduce((s, r) => s + (r.rentAmount ?? 0), 0), advancePaid: tenant.advance ?? 0 };
// };

// /* ── Hostels (parent of Branches) ────────────────────────────────────────
//    HOSTEL → BRANCH → Rooms/Beds/Tenants/Rent/EB/Complaints ...
//    Every branch must belong to exactly one hostel.

//    FIX (duplicate network calls): React.StrictMode double-invokes effects
//    in development, so any component that calls fetchHostels() inside a
//    plain useEffect fires it twice in quick succession (visible in the
//    Network tab as two identical "hostels?page=0&size=X" requests). The
//    in-flight map below collapses concurrent calls with identical
//    page/size params into a single network request, the same pattern
//    already used for getMyProfile() above.                                */

// const hostelsInFlight = new Map<string, Promise<{ content: Hostel[]; totalElements: number }>>();

// export const fetchHostels = async (pg = 0, size = 50): Promise<{ content: Hostel[]; totalElements: number }> => {
//   const key = `${pg}-${size}`;

//   if (hostelsInFlight.has(key)) return hostelsInFlight.get(key)!;

//   const promise = (async () => {
//     try {
//       const res = await api.get("/hostels", { params: { page: pg, size } });
//       const raw = res.data?.data;

//       let rawContent: any[];
//       let totalElements: number;

//       if (Array.isArray(raw)) {
//         rawContent    = raw;
//         totalElements = raw.length;
//       } else if (raw?.content !== undefined) {
//         rawContent    = raw.content ?? [];
//         totalElements = raw.totalElements ?? rawContent.length;
//       } else {
//         rawContent    = [];
//         totalElements = 0;
//       }

//       return { content: rawContent as Hostel[], totalElements };
//     } finally {
//       hostelsInFlight.delete(key);
//     }
//   })();

//   hostelsInFlight.set(key, promise);
//   return promise;
// };

// export const getHostels = fetchHostels;

// export const getHostelById = async (id: number): Promise<Hostel> =>
//   (await api.get(`/hostels/${id}`)).data.data;

// export const createHostel = async (data: HostelRequest): Promise<Hostel> =>
//   { guard(); return (await api.post("/hostels", data)).data.data; };

// export const updateHostel = async (id: number, data: HostelRequest): Promise<Hostel> =>
//   { guard(); return (await api.put(`/hostels/${id}`, data)).data.data; };

// export const deleteHostel = async (id: number): Promise<void> =>
//   { guard(); await api.delete(`/hostels/${id}`); };

// /* ── Branches / Units ─────────────────────────────────────────────────── */

// export const fetchBranches = async (pg = 0, size = 50): Promise<{ content: Branch[]; totalElements: number }> => {
//   const res = await api.get("/units", { params: { page: pg, size } });

//   const raw = res.data?.data;

//   let rawContent: any[];
//   let totalElements: number;

//   if (Array.isArray(raw)) {
//     rawContent    = raw;
//     totalElements = raw.length;
//   } else if (raw?.content !== undefined) {
//     rawContent    = raw.content ?? [];
//     totalElements = raw.totalElements ?? rawContent.length;
//   } else if (Array.isArray(res.data?.content)) {
//     rawContent    = res.data.content;
//     totalElements = res.data.totalElements ?? rawContent.length;
//   } else if (Array.isArray(res.data)) {
//     rawContent    = res.data;
//     totalElements = res.data.length;
//   } else {
//     rawContent    = [];
//     totalElements = 0;
//   }

//   /**
//    * NORMALIZE each branch object so both unitName and unit_name are set.
//    * This means all downstream helpers (getBranchDisplayName, branchName())
//    * will find the field regardless of which casing the backend sends.
//    */
//   const content: Branch[] = rawContent.map((b: any) => {
//     const name =
//       b?.unitName   ??   // camelCase (Jackson default)
//       b?.unit_name  ??   // snake_case (if Jackson is configured that way)
//       b?.name       ??   // generic fallback
//       b?.branchName ??
//       "";
//     const hostelId =
//       b?.hostelId  ??
//       b?.hostel_id ??
//       b?.hostel?.id ??
//       undefined;
//     const hostelName =
//       b?.hostelName  ??
//       b?.hostel_name ??
//       b?.hostel?.name ??
//       undefined;
//     return {
//       ...b,
//       unitName:  name,   // ensure camelCase field is always populated
//       unit_name: name,   // ensure snake_case field is always populated too
//       hostelId,
//       hostelName,
//     } as Branch;
//   });

//   return { content, totalElements };
// };

// export const getBranches = fetchBranches;

// export const getBranchId = (): number | null => {
//   const id = sessionStorage.getItem("branchId");
//   return id ? Number(id) : null;
// };

// export const createBranch = async (data: BranchRequest): Promise<Branch> => {
//   guard();
//   const res = await api.post("/units", data);
//   return res.data?.data ?? res.data;
// };

// export const updateBranch = async (id: number, data: BranchRequest): Promise<Branch> => {
//   guard();
//   const res = await api.put(`/units/${id}`, data);
//   return res.data?.data ?? res.data;
// };

// export const deleteBranch = async (id: number): Promise<void> =>
//   { guard(); await api.delete(`/units/${id}`); };

// /* ── WhatsApp ─────────────────────────────────────────────────────────── */

// export const sendEBBillWhatsApp = async (roomNumber: string): Promise<void> => {
//   guard();
//   if (!roomNumber) throw new Error("Room number is required");
//   return d(await api.post("/whatsapp/send-eb-bill", { roomNumber }));
// };

// /* ── Dashboard ────────────────────────────────────────────────────────── */

// export const getDashboard = async () => d(await api.get("/dashboard"));

// /* ── Complaints ───────────────────────────────────────────────────────── */

// export const createComplaint = async (data: { subject: string; description: string }): Promise<Complaint> => {
//   if (getUserRole() !== "TENANT") throw new Error("Only tenants can create complaints");
//   return (await api.post("/complaints", data)).data;
// };

// export const getMyComplaints = async (): Promise<Complaint[]> => {
//   if (getUserRole() !== "TENANT") throw new Error("Access denied");
//   return (await api.get("/complaints/my")).data ?? [];
// };

// export const getAllComplaints = async (): Promise<Complaint[]> =>
//   (await api.get("/complaints")).data ?? [];

// export const updateComplaintStatus = async (id: number, status: ComplaintStatus): Promise<Complaint> =>
//   (await api.put(`/complaints/${id}/status`, null, { params: { status } })).data;

// /* ── Flats ────────────────────────────────────────────────────────────── */

// export const fetchFlats = pageFetch("/flats");
// export const getFlats   = fetchFlats;

// export const fetchFlatsByBranch = async (branchId: number, pg = 0, size = 10): Promise<Flat[]> =>
//   (await api.get(`/flats/branch/${branchId}`, { params: { page: pg, size } })).data?.data?.content ?? [];
// export const getFlatsByBranch = fetchFlatsByBranch;

// export const createFlat = async (data: FlatRequest): Promise<Flat> =>
//   { guard(); return d(await api.post("/flats", data)); };

// export const updateFlat = async (id: number, data: FlatRequest): Promise<Flat> =>
//   { guard(); return d(await api.put(`/flats/${id}`, data)); };

// export const deleteFlat = async (id: number): Promise<void> =>
//   { guard(); await api.delete(`/flats/${id}`); };

// export const deleteEBReadingsByFlat = async (flatId: number): Promise<void> =>
//   { guard(); await api.delete("/eb-readings/by-flat", { params: { flatId } }); };

// export const deleteEBReadingsByRoom = async (roomId: number): Promise<void> =>
//   { guard(); await api.delete("/eb-readings/by-room", { params: { roomId } }); };

// /* ── Food Timetable ───────────────────────────────────────────────────── */

// export const fetchFoodSchedules    = async (): Promise<FoodTimetable[]>    => (await api.get("/food-timetable")).data?.data ?? [];
// export const getFoodSchedules      = fetchFoodSchedules;
// export const getFoodScheduleById   = async (id: number): Promise<FoodTimetable> => d(await api.get(`/food-timetable/${id}`));
// export const createFoodSchedule    = async (data: FoodTimetableRequest): Promise<FoodTimetable> => { guard(); return d(await api.post("/food-timetable", data)); };
// export const updateFoodSchedule    = async (id: number, data: FoodTimetableRequest): Promise<FoodTimetable> => { guard(); return d(await api.put(`/food-timetable/${id}`, data)); };
// export const deleteFoodSchedule    = async (id: number): Promise<void> => { guard(); await api.delete(`/food-timetable/${id}`); };

// /* ── Announcements ────────────────────────────────────────────────────── */

// export const fetchAnnouncements    = async (): Promise<Announcement[]>    => (await api.get("/announcements")).data?.data ?? [];
// export const getAnnouncements      = fetchAnnouncements;
// export const getAnnouncementById   = async (id: number): Promise<Announcement> => d(await api.get(`/announcements/${id}`));
// export const createAnnouncement    = async (data: AnnouncementRequest): Promise<Announcement> => { guard(); return d(await api.post("/announcements", data)); };
// export const updateAnnouncement    = async (id: number, data: AnnouncementRequest): Promise<Announcement> => { guard(); return d(await api.put(`/announcements/${id}`, data)); };
// export const deleteAnnouncement    = async (id: number): Promise<void> => { guard(); await api.delete(`/announcements/${id}`); };
// export const shareAnnouncementWhatsApp = async (id: number) => d(await api.post(`/announcements/${id}/share-whatsapp`));

// /* =====================================================
//    SUPER ADMIN API
// ===================================================== */

// export const getSuperAdminBranchId = (): number | null => {
//   const v = sessionStorage.getItem("branchId");
//   return v ? parseInt(v, 10) : null;
// };

// export const createAdmin = async (data: AdminRequest): Promise<Admin> =>
//   d(await api.post("/super-admin/admins", data));

// /* FIX (duplicate network calls): same StrictMode double-invoke issue as
//    fetchHostels() above — SuperAdminPage's `useEffect(() => { load() },
//    [page])` fires twice on mount in dev, producing two identical
//    "admins?page=X&size=Y" requests. Collapsed via an in-flight map. */

// const adminsInFlight = new Map<string, Promise<AdminPageResponse>>();

// export const getAllAdmins = async (pg = 0, size = 10): Promise<AdminPageResponse> => {
//   const key = `${pg}-${size}`;

//   if (adminsInFlight.has(key)) return adminsInFlight.get(key)!;

//   const promise = (async () => {
//     try {
//       return page(await api.get("/super-admin/admins", { params: { page: pg, size } })) as AdminPageResponse;
//     } finally {
//       adminsInFlight.delete(key);
//     }
//   })();

//   adminsInFlight.set(key, promise);
//   return promise;
// };

// export const getAdminById = async (id: number): Promise<Admin> =>
//   d(await api.get(`/super-admin/admins/${id}`));

// export const updateAdmin = async (id: number, data: AdminRequest): Promise<Admin> =>
//   d(await api.put(`/super-admin/admins/${id}`, data));

// export const deleteAdmin = async (id: number): Promise<void> => {
//   await api.delete(`/super-admin/admins/${id}`);
// };

// export const activateAdmin = async (id: number): Promise<Admin> =>
//   d(await api.put(`/super-admin/admins/${id}/activate`));

// export const deactivateAdmin = async (id: number): Promise<Admin> =>
//   d(await api.put(`/super-admin/admins/${id}/deactivate`));

// // ── Assign / reassign the hostel an admin is scoped to ─────────────────
// // All of that admin's screens (Branch page, dashboard, etc.) become
// // scoped to this hostel once set.
// export const assignHostel = async (adminId: number, hostelId: number): Promise<Admin> =>
//   d(await api.put(`/super-admin/admins/${adminId}/assign-hostel`, null, { params: { hostelId } }));

// // ── FRAUD DETECTION ──────────────────────────────────────────────────────

// export const checkFraud = async (
//   phone?: string,
//   idProofNumber?: string
// ): Promise<import("./types").FraudCheckResponse> => {
//   const params: Record<string, string> = {};
//   if (phone)         params.phone         = phone;
//   if (idProofNumber) params.idProofNumber = idProofNumber;
//   const res = await api.get("/tenants/fraud-check", { params });
//   return res.data?.data ?? { fraud: false, records: [] };
// };

// export const markAbsconded = async (
//   tenantId: number,
//   reason?: string
// ): Promise<import("./types").Tenant> => {
//   guard();
//   const params: Record<string, string> = {};
//   if (reason?.trim()) params.reason = reason.trim();
//   const res = await api.put(`/tenants/${tenantId}/mark-absconded`, null, { params });
//   return d(res);
// };

// /* ── Users ────────────────────────────────────────────────────────────── */

// export const registerUser = async (data: RegisterUserRequest) =>
//   (await api.post("/register", data)).data;

// export const getUsers = async (pg = 0, size = 10) => {
//   const res = await api.get("/users", { params: { page: pg, size } });
//   return {
//     content:       res.data?.data?.content ?? res.data?.data ?? [],
//     totalElements: res.data?.data?.totalElements ?? res.data?.totalElements ?? 0,
//   };
// };

// export const getUserById  = async (id: number): Promise<User>  => d(await api.get(`/users/${id}`));
// export const deleteUser   = async (id: number): Promise<void>  => { guard(); await api.delete(`/users/${id}`); };
// export const updateUser   = async (id: number, data: RegisterUserRequest): Promise<User> =>
//   { guard(); return d(await api.put(`/users/${id}`, data)); };



// /* ── Payments ─────────────────────────────────────────────────────────── */

// /** Tenant's own rents (used for "Pending Dues" on PaymentsPage). */
// export const getTenantRents = async (tenantId: number): Promise<Rent[]> =>
//   (await api.get(`/rents/tenant/${tenantId}`)).data?.data ?? [];

// /** Tenant's own submitted payment history. */
// export const getTenantPaymentHistory = async (
//   tenantId: number
// ): Promise<PaymentTransaction[]> =>
//   (await api.get(`/payments/tenant/${tenantId}`)).data?.data ?? [];

// /** Tenant submits a payment (rentId/amount/mode/proof) for verification. */
// export const submitPayment = async (data: FormData): Promise<PaymentTransaction> =>
//   d(await api.post("/payments/submit", data));

// /** Admin/Warden: payments awaiting verification. */
// export const getPendingPayments = async (): Promise<PaymentTransaction[]> =>
//   (await api.get("/payments/pending")).data?.data ?? [];

// /** Admin/Warden: full payment transaction history. */
// export const getAllPayments = async (): Promise<PaymentTransaction[]> =>
//   (await api.get("/payments")).data?.data ?? [];

// /** Approve a pending payment — applies it to the tenant's rent. */
// export const approvePayment = async (id: number): Promise<PaymentTransaction> =>
//   d(await api.put(`/payments/${id}/approve`));

// /** Reject a pending payment with a reason shown to the tenant. */
// export const rejectPayment = async (
//   id: number,
//   remarks: string
// ): Promise<PaymentTransaction> => d(await api.put(`/payments/${id}/reject`, { remarks }));



































import { setUserProfile, setUserPermissions } from "./auth";
import api from "./api";
import {
  Room, Bed, EBReading, Rent, Tenant, Flat, FlatRequest, Role,
  PaymentMode, TenantEBBill, Branch, BranchRequest, TenantRequest,
  LoginResponse, User, Complaint, ComplaintStatus, FoodTimetable,
  FoodTimetableRequest, Announcement, AnnouncementRequest, Admin,
  AdminPageResponse, AdminRequest, RegisterUserRequest,
  Hostel, HostelRequest, PaymentTransaction,
  PermissionCatalogItem, UserPermissionsResponse,
} from "./types";

/* ── Shared helpers ───────────────────────────────────────────────────── */

/** Unwrap paginated API response into a consistent shape. */
const page = (res: any) => ({
  content:       res.data?.data?.content ?? res.data?.content ?? [],
  totalElements: res.data?.data?.totalElements ?? res.data?.totalElements ?? 0,
});

/** Unwrap `.data.data` from any response. */
const d = (res: any) => res.data.data;

/** Throw if the current user lacks write access. */
const guard = () => {
  const role = getUserRole();
  if (!["SUPER_ADMIN", "ADMIN", "WARDEN", "TENANT"].includes(role))
    throw new Error("Access denied");
};

/** Fetch every page of a paginated endpoint and return all items. */
export async function fetchAllPages<T>(
  fetcher: (page: number, size: number) => Promise<{ content: T[]; totalElements: number }>,
  pageSize = 10
): Promise<T[]> {
  const first = await fetcher(0, pageSize);
  if (first.totalElements <= pageSize) return first.content;
  const rest = await Promise.all(
    Array.from({ length: Math.ceil(first.totalElements / pageSize) - 1 }, (_, i) =>
      fetcher(i + 1, pageSize)
    )
  );
  return [...first.content, ...rest.flatMap((r) => r.content)];
}

/* ── Auth ─────────────────────────────────────────────────────────────── */

export const loginUser = async (email: string, password: string): Promise<LoginResponse> => {
  const res = d(await api.post("/auth/login", { email, password }));
  sessionStorage.setItem("token", res.token);
  sessionStorage.setItem("refreshToken", res.refreshToken);
  sessionStorage.setItem("role", res.role);

  sessionStorage.removeItem("tenantId");
  sessionStorage.removeItem("tenantIdToken");

  if (res.branchId != null) sessionStorage.setItem("branchId", String(res.branchId));
  setUserProfile({
    email: res.email,
    name: res.name,
    phone: res.phone,
    hostelId: res.hostelId ?? null,
    hostelName: res.hostelName ?? null,
  });
  return res;
};

/* ── My Profile (cached + de-duplicated) ──────────────────────────────── */

let profileCache: { data: User; ts: number; token: string | null } | null = null;
let profileInFlight: Promise<User> | null = null;
const PROFILE_CACHE_MS = 30_000;

export const getMyProfile = async (forceRefresh = false): Promise<User> => {
  const currentToken = sessionStorage.getItem("token");
  const now = Date.now();

  const cacheValid =
    !forceRefresh &&
    profileCache !== null &&
    profileCache.token === currentToken &&
    now - profileCache.ts < PROFILE_CACHE_MS;

  if (cacheValid) {
    return profileCache!.data;
  }

  if (!forceRefresh && profileInFlight && profileCache?.token === currentToken) {
    return profileInFlight;
  }

  profileInFlight = (async () => {
    try {
      const data = await d(await api.get("/users/me"));
      profileCache = { data, ts: Date.now(), token: currentToken };
      setUserPermissions(data.permissions ?? []);
      return data;
    } finally {
      profileInFlight = null;
    }
  })();

  return profileInFlight;
};

export const updateMyProfile = async (data: { name: string; phone: string }): Promise<User> => {
  const updated = d(await api.put("/users/me", data));
  profileCache = null;
  return updated;
};

export const getUserRole = (): Role => {
  const role = sessionStorage.getItem("role");
  return (["SUPER_ADMIN", "ADMIN", "WARDEN", "TENANT"].includes(role!)
    ? role
    : "WARDEN") as Role;
};

export const isTokenExpired = (token?: string): boolean => {
  if (!token) return true;
  try {
    return Date.now() >= JSON.parse(atob(token.split(".")[1])).exp * 1000;
  } catch {
    return true;
  }
};

/* ── Tenant identity (cached + token-bound) ───────────────────────────── */

export const getCachedTenantId = (): number | null => {
  const currentToken = sessionStorage.getItem("token");
  const cachedToken   = sessionStorage.getItem("tenantIdToken");
  const cachedId      = Number(sessionStorage.getItem("tenantId") || 0);

  if (cachedId && cachedToken === currentToken) return cachedId;
  return null;
};

export const setCachedTenantId = (tenantId: number): void => {
  sessionStorage.setItem("tenantId", String(tenantId));
  sessionStorage.setItem("tenantIdToken", sessionStorage.getItem("token") ?? "");
};

export const resolveTenantId = async (): Promise<number | null> => {
  const cached = getCachedTenantId();
  if (cached) return cached;

  const res = await api.get("/dashboard/tenant");
  const tid = res.data?.data?.tenantId ?? res.data?.tenantId ?? null;
  if (tid) setCachedTenantId(tid);
  return tid;
};

/* ── Generic paginated fetcher factory ───────────────────────────────── */

const pageFetch = (path: string) =>
  async (pg = 0, size = 10) => page(await api.get(path, { params: { page: pg, size } }));

/* ── Rooms ────────────────────────────────────────────────────────────── */

export const fetchRooms = pageFetch("/rooms");
export const getRooms   = fetchRooms;

export const createRoom = async (data: {
  roomNumber: string; hostelType: string; totalBeds: number;
  rentPerBed: number; unitId: number; flatId?: number | null;
}): Promise<Room> => { guard(); return d(await api.post("/rooms", data)); };

export const editRoom   = async (roomId: number, data: Partial<Room>): Promise<Room> =>
  { guard(); return d(await api.put(`/rooms/${roomId}`, data)); };

export const removeRoom = async (roomId: number): Promise<void> =>
  { guard(); await api.delete(`/rooms/${roomId}`); };

/* ── Beds ─────────────────────────────────────────────────────────────── */

export const fetchBeds = pageFetch("/beds");
export const getBeds   = fetchBeds;

export const updateBedStatus = async (bedId: number, isOccupied: boolean): Promise<Bed> =>
  { guard(); return d(await api.put(`/beds/${bedId}`, { occupied: isOccupied })); };

/* ── Tenants ──────────────────────────────────────────────────────────── */

export const fetchTenants = pageFetch("/tenants");
export const getTenants   = fetchTenants;

export const getActiveTenants = async (pg = 0, size = 10): Promise<Tenant[]> =>
  (await fetchTenants(pg, size)).content.filter((t: Tenant) => t.status === "Active");

export const getActiveTenantsByRoom = async (roomId: number): Promise<Tenant[]> =>
  (await getActiveTenants()).filter((t) => Number(t.roomId) === Number(roomId));

export const addTenant = async (data: TenantRequest | FormData): Promise<Tenant> =>
  { guard(); return d(await api.post("/tenants", data)); };

export const importTenantsExcel = async (file: File): Promise<string> => {
  guard();
  const fd = new FormData();
  fd.append("file", file);
  return d(await api.post("/tenants/import", fd));
};

export const deleteTenant = async (tenantId: number | string): Promise<void> => {
  guard();
  if (!tenantId) throw new Error("Invalid tenant ID");
  await api.delete(`/tenants/${tenantId}`);
};

export const checkoutTenant = async (
  tenantId: number,
  currentReading?: number | null,
  acFinalReading?: number | null
): Promise<Tenant> => {
  guard();
  return d(await api.put(`/tenants/${tenantId}/checkout`, {
    finalReading: currentReading ?? null,
    acFinalReading: acFinalReading ?? null,
  }));
};

export const updateTenant = async (
  tenantId: number | string, data: TenantRequest | FormData
): Promise<Tenant> => d(await api.put(`/tenants/${tenantId}`, data));

/* ── EB Readings ──────────────────────────────────────────────────────── */

export const fetchEBReadings = pageFetch("/eb-readings");
export const getEBReadings   = fetchEBReadings;

export const addEBReading = async (data: EBReading): Promise<EBReading> =>
  { guard(); return d(await api.post("/eb-readings", data)); };

export const updateEBReading = async (id: string, data: Partial<EBReading>): Promise<EBReading> =>
  { guard(); return d(await api.put(`/eb-readings/${id}`, data)); };

export const deleteEBReading = async (id: string): Promise<void> =>
  { guard(); await api.delete(`/eb-readings/${id}`); };

/* ── Rents ────────────────────────────────────────────────────────────── */

export const fetchRents = pageFetch("/rents");
export const getRents   = fetchRents;

export const generateRent = async (data: {
  tenantId: string; roomId: string; rentMonth: number;
  rentYear: number; rentAmount: number; ebAmount: number;
}): Promise<Rent> => { guard(); return d(await api.post("/rents/generate", data)); };

export const recordRentPayment = async (
  rentId: string | number,
  paymentMode: PaymentMode,
  paymentStatus: "PENDING" | "PAID" | "PARTIAL"
): Promise<Rent> => {
  guard();
  return d(await api.put(`/rents/${rentId}/payment`, { paymentMode, paymentStatus }));
};

export const deleteRent = async (rentId: string): Promise<void> =>
  { guard(); await api.delete(`/rents/${rentId}`); };

/* ── Tenant EB Bill ───────────────────────────────────────────────────── */

export const getTenantWiseEBBill = async ({
  roomId, flatId,
}: { roomId?: number | null; flatId?: number | null }): Promise<TenantEBBill[]> => {
  if (!roomId && !flatId) throw new Error("roomId or flatId required");
  const url = roomId
    ? `/eb-readings/tenant-wise-bill/room?roomId=${roomId}`
    : `/eb-readings/tenant-wise-bill/flat?flatId=${flatId}`;
  return (await api.get(url)).data?.data ?? [];
};

/* ── Record Payment ───────────────────────────────────────────────────── */

export const recordPayment = async (
  rentId: string | number, paymentMode: string, amount: number, transactionId?: string
) => (await api.put(`/rents/${rentId}/payment`, { paymentMode, amount, transactionId })).data;

/* ── Checkout Summary ─────────────────────────────────────────────────── */

export const getCheckoutSummary = async (tenantId: string | number) => {
  const id = Number(tenantId);
  const { content } = await fetchTenants(0, 500);
  const tenant = content.find((t: Tenant) => Number(t.id) === id);
  if (!tenant) return null;
  const rents: Rent[] = (await api.get(`/rents/tenant/${id}`)).data?.data ?? [];
  const pendingRents  = rents.filter((r) => r.paymentStatus !== "PAID");
  return { tenant, pendingRents, totalRentDue: pendingRents.reduce((s, r) => s + (r.rentAmount ?? 0), 0), advancePaid: tenant.advance ?? 0 };
};

/* ── Hostels (parent of Branches) ────────────────────────────────────────
   FIX (duplicate network calls): React.StrictMode double-invokes effects
   in development. In-flight map collapses concurrent identical calls. */

const hostelsInFlight = new Map<string, Promise<{ content: Hostel[]; totalElements: number }>>();

export const fetchHostels = async (pg = 0, size = 10): Promise<{ content: Hostel[]; totalElements: number }> => {
  const key = `${pg}-${size}`;

  if (hostelsInFlight.has(key)) return hostelsInFlight.get(key)!;

  const promise = (async () => {
    try {
      const res = await api.get("/hostels", { params: { page: pg, size } });
      const raw = res.data?.data;

      let rawContent: any[];
      let totalElements: number;

      if (Array.isArray(raw)) {
        rawContent    = raw;
        totalElements = raw.length;
      } else if (raw?.content !== undefined) {
        rawContent    = raw.content ?? [];
        totalElements = raw.totalElements ?? rawContent.length;
      } else {
        rawContent    = [];
        totalElements = 0;
      }

      return { content: rawContent as Hostel[], totalElements };
    } finally {
      hostelsInFlight.delete(key);
    }
  })();

  hostelsInFlight.set(key, promise);
  return promise;
};

export const getHostels = fetchHostels;

export const getHostelById = async (id: number): Promise<Hostel> =>
  (await api.get(`/hostels/${id}`)).data.data;

export const createHostel = async (data: HostelRequest): Promise<Hostel> =>
  { guard(); return (await api.post("/hostels", data)).data.data; };

export const updateHostel = async (id: number, data: HostelRequest): Promise<Hostel> =>
  { guard(); return (await api.put(`/hostels/${id}`, data)).data.data; };

export const deleteHostel = async (id: number): Promise<void> =>
  { guard(); await api.delete(`/hostels/${id}`); };

/* ── Branches / Units ─────────────────────────────────────────────────── */

export const fetchBranches = async (pg = 0, size = 10): Promise<{ content: Branch[]; totalElements: number }> => {
  const res = await api.get("/units", { params: { page: pg, size } });

  const raw = res.data?.data;

  let rawContent: any[];
  let totalElements: number;

  if (Array.isArray(raw)) {
    rawContent    = raw;
    totalElements = raw.length;
  } else if (raw?.content !== undefined) {
    rawContent    = raw.content ?? [];
    totalElements = raw.totalElements ?? rawContent.length;
  } else if (Array.isArray(res.data?.content)) {
    rawContent    = res.data.content;
    totalElements = res.data.totalElements ?? rawContent.length;
  } else if (Array.isArray(res.data)) {
    rawContent    = res.data;
    totalElements = res.data.length;
  } else {
    rawContent    = [];
    totalElements = 0;
  }

  const content: Branch[] = rawContent.map((b: any) => {
    const name =
      b?.unitName   ??
      b?.unit_name  ??
      b?.name       ??
      b?.branchName ??
      "";
    const hostelId =
      b?.hostelId  ??
      b?.hostel_id ??
      b?.hostel?.id ??
      undefined;
    const hostelName =
      b?.hostelName  ??
      b?.hostel_name ??
      b?.hostel?.name ??
      undefined;
    return {
      ...b,
      unitName:  name,
      unit_name: name,
      hostelId,
      hostelName,
    } as Branch;
  });

  return { content, totalElements };
};

export const getBranches = fetchBranches;

export const getBranchId = (): number | null => {
  const id = sessionStorage.getItem("branchId");
  return id ? Number(id) : null;
};

export const createBranch = async (data: BranchRequest): Promise<Branch> => {
  guard();
  const res = await api.post("/units", data);
  return res.data?.data ?? res.data;
};

export const updateBranch = async (id: number, data: BranchRequest): Promise<Branch> => {
  guard();
  const res = await api.put(`/units/${id}`, data);
  return res.data?.data ?? res.data;
};

export const deleteBranch = async (id: number): Promise<void> =>
  { guard(); await api.delete(`/units/${id}`); };

/* ── WhatsApp ─────────────────────────────────────────────────────────── */

export const sendEBBillWhatsApp = async (roomNumber: string): Promise<void> => {
  guard();
  if (!roomNumber) throw new Error("Room number is required");
  return d(await api.post("/whatsapp/send-eb-bill", { roomNumber }));
};

/* ── Dashboard ────────────────────────────────────────────────────────── */

export const getDashboard = async () => d(await api.get("/dashboard"));

/* ── Complaints ───────────────────────────────────────────────────────── */

export const createComplaint = async (data: { subject: string; description: string }): Promise<Complaint> => {
  if (getUserRole() !== "TENANT") throw new Error("Only tenants can create complaints");
  return (await api.post("/complaints", data)).data;
};

export const getMyComplaints = async (): Promise<Complaint[]> => {
  if (getUserRole() !== "TENANT") throw new Error("Access denied");
  return (await api.get("/complaints/my")).data ?? [];
};

export const getAllComplaints = async (): Promise<Complaint[]> =>
  (await api.get("/complaints")).data ?? [];

export const updateComplaintStatus = async (id: number, status: ComplaintStatus): Promise<Complaint> =>
  (await api.put(`/complaints/${id}/status`, null, { params: { status } })).data;

/* ── Flats ────────────────────────────────────────────────────────────── */

export const fetchFlats = pageFetch("/flats");
export const getFlats   = fetchFlats;

export const fetchFlatsByBranch = async (branchId: number, pg = 0, size = 10): Promise<Flat[]> =>
  (await api.get(`/flats/branch/${branchId}`, { params: { page: pg, size } })).data?.data?.content ?? [];
export const getFlatsByBranch = fetchFlatsByBranch;

export const createFlat = async (data: FlatRequest): Promise<Flat> =>
  { guard(); return d(await api.post("/flats", data)); };

export const updateFlat = async (id: number, data: FlatRequest): Promise<Flat> =>
  { guard(); return d(await api.put(`/flats/${id}`, data)); };

export const deleteFlat = async (id: number): Promise<void> =>
  { guard(); await api.delete(`/flats/${id}`); };

export const deleteEBReadingsByFlat = async (flatId: number): Promise<void> =>
  { guard(); await api.delete("/eb-readings/by-flat", { params: { flatId } }); };

export const deleteEBReadingsByRoom = async (roomId: number): Promise<void> =>
  { guard(); await api.delete("/eb-readings/by-room", { params: { roomId } }); };

/* ── Food Timetable ───────────────────────────────────────────────────── */

export const fetchFoodSchedules    = async (): Promise<FoodTimetable[]>    => (await api.get("/food-timetable")).data?.data ?? [];
export const getFoodSchedules      = fetchFoodSchedules;
export const getFoodScheduleById   = async (id: number): Promise<FoodTimetable> => d(await api.get(`/food-timetable/${id}`));
export const createFoodSchedule    = async (data: FoodTimetableRequest): Promise<FoodTimetable> => { guard(); return d(await api.post("/food-timetable", data)); };
export const updateFoodSchedule    = async (id: number, data: FoodTimetableRequest): Promise<FoodTimetable> => { guard(); return d(await api.put(`/food-timetable/${id}`, data)); };
export const deleteFoodSchedule    = async (id: number): Promise<void> => { guard(); await api.delete(`/food-timetable/${id}`); };

/* ── Announcements ────────────────────────────────────────────────────── */

export const fetchAnnouncements    = async (): Promise<Announcement[]>    => (await api.get("/announcements")).data?.data ?? [];
export const getAnnouncements      = fetchAnnouncements;
export const getAnnouncementById   = async (id: number): Promise<Announcement> => d(await api.get(`/announcements/${id}`));
export const createAnnouncement    = async (data: AnnouncementRequest): Promise<Announcement> => { guard(); return d(await api.post("/announcements", data)); };
export const updateAnnouncement    = async (id: number, data: AnnouncementRequest): Promise<Announcement> => { guard(); return d(await api.put(`/announcements/${id}`, data)); };
export const deleteAnnouncement    = async (id: number): Promise<void> => { guard(); await api.delete(`/announcements/${id}`); };
export const shareAnnouncementWhatsApp = async (id: number) => d(await api.post(`/announcements/${id}/share-whatsapp`));

/* =====================================================
   SUPER ADMIN API
===================================================== */

export const getSuperAdminBranchId = (): number | null => {
  const v = sessionStorage.getItem("branchId");
  return v ? parseInt(v, 10) : null;
};

export const createAdmin = async (data: AdminRequest): Promise<Admin> =>
  d(await api.post("/super-admin/admins", data));

const adminsInFlight = new Map<string, Promise<AdminPageResponse>>();

export const getAllAdmins = async (pg = 0, size = 10): Promise<AdminPageResponse> => {
  const key = `${pg}-${size}`;

  if (adminsInFlight.has(key)) return adminsInFlight.get(key)!;

  const promise = (async () => {
    try {
      return page(await api.get("/super-admin/admins", { params: { page: pg, size } })) as AdminPageResponse;
    } finally {
      adminsInFlight.delete(key);
    }
  })();

  adminsInFlight.set(key, promise);
  return promise;
};

export const getAdminById = async (id: number): Promise<Admin> =>
  d(await api.get(`/super-admin/admins/${id}`));

export const updateAdmin = async (id: number, data: AdminRequest): Promise<Admin> =>
  d(await api.put(`/super-admin/admins/${id}`, data));

export const deleteAdmin = async (id: number): Promise<void> => {
  await api.delete(`/super-admin/admins/${id}`);
};

export const activateAdmin = async (id: number): Promise<Admin> =>
  d(await api.put(`/super-admin/admins/${id}/activate`));

export const deactivateAdmin = async (id: number): Promise<Admin> =>
  d(await api.put(`/super-admin/admins/${id}/deactivate`));

export const assignHostel = async (adminId: number, hostelId: number): Promise<Admin> =>
  d(await api.put(`/super-admin/admins/${adminId}/assign-hostel`, null, { params: { hostelId } }));

export const checkFraud = async (
  phone?: string,
  idProofNumber?: string
): Promise<import("./types").FraudCheckResponse> => {
  const params: Record<string, string> = {};
  if (phone)         params.phone         = phone;
  if (idProofNumber) params.idProofNumber = idProofNumber;
  const res = await api.get("/tenants/fraud-check", { params });
  return res.data?.data ?? { fraud: false, records: [] };
};

export const markAbsconded = async (
  tenantId: number,
  reason?: string
): Promise<import("./types").Tenant> => {
  guard();
  const params: Record<string, string> = {};
  if (reason?.trim()) params.reason = reason.trim();
  const res = await api.put(`/tenants/${tenantId}/mark-absconded`, null, { params });
  return d(res);
};

/* =====================================================
   HIERARCHICAL RBAC — PERMISSIONS API
   SUPER_ADMIN → assigns permissions to ADMIN
   ADMIN       → assigns permissions to WARDEN and TENANT
   WARDEN      → assigns permissions to TENANT
   A user can only ever grant a subset of what they hold themselves.
===================================================== */

/** Every permission that exists in the system (for building a full reference list). */
export const getPermissionCatalog = async (): Promise<PermissionCatalogItem[]> =>
  d(await api.get("/permissions/catalog"));

/** Permissions the logged-in user is allowed to hand down to a subordinate. */
export const getAssignablePermissions = async (): Promise<PermissionCatalogItem[]> =>
  d(await api.get("/permissions/assignable"));

/** A specific user's role + current permission catalog (with `granted` flags). */
export const getUserPermissions = async (userId: number): Promise<UserPermissionsResponse> =>
  d(await api.get(`/permissions/user/${userId}`));

/** Replace a subordinate user's permission set. Send the full desired set (not a diff). */
export const assignUserPermissions = async (
  userId: number,
  permissions: string[]
): Promise<UserPermissionsResponse> =>
  d(await api.put(`/permissions/user/${userId}`, { permissions }));

/* ── Users ────────────────────────────────────────────────────────────── */

export const registerUser = async (data: RegisterUserRequest) =>
  (await api.post("/register", data)).data;

export const getUsers = async (pg = 0, size = 10) => {
  const res = await api.get("/users", { params: { page: pg, size } });
  return {
    content:       res.data?.data?.content ?? res.data?.data ?? [],
    totalElements: res.data?.data?.totalElements ?? res.data?.totalElements ?? 0,
  };
};

export const getUserById  = async (id: number): Promise<User>  => d(await api.get(`/users/${id}`));
export const deleteUser   = async (id: number): Promise<void>  => { guard(); await api.delete(`/users/${id}`); };
export const updateUser   = async (id: number, data: RegisterUserRequest): Promise<User> =>
  { guard(); return d(await api.put(`/users/${id}`, data)); };

/* ── Payments ─────────────────────────────────────────────────────────── */

/** Tenant's own rents (used for "Pending Dues" on PaymentsPage). */
export const getTenantRents = async (tenantId: number): Promise<Rent[]> =>
  (await api.get(`/rents/tenant/${tenantId}`)).data?.data ?? [];

/** Tenant submits a payment (rentId/amount/mode/proof) for verification. */
export const submitPayment = async (data: FormData): Promise<PaymentTransaction> =>
  d(await api.post("/payments/submit", data));

/** Approve a pending payment — applies it to the tenant's rent. */
export const approvePayment = async (id: number): Promise<PaymentTransaction> =>
  d(await api.put(`/payments/${id}/approve`));

/** Reject a pending payment with a reason shown to the tenant. */
export const rejectPayment = async (
  id: number,
  remarks: string
): Promise<PaymentTransaction> => d(await api.put(`/payments/${id}/reject`, { remarks }));

/* ── Payments (Paginated + de-duplicated) ─────────────────────────────
   FIX: the backend controller/service only expose the paginated routes
   /payments/pending/page, /payments/page, /payments/tenant/{id}/page —
   the older non-paginated /payments/pending, /payments,
   /payments/tenant/{id} routes were removed entirely from the service
   interface (only Page<> methods remain in PaymentTransactionServiceImpl,
   see getHistoryForTenant/getAllForApprover/getPendingForApprover, all
   of which now require a Pageable argument).

   Calling the old plain routes therefore 404s — Spring has no
   @GetMapping left to match "/payments/tenant/4", so it falls through
   to the static resource resolver, surfacing as:
     NoResourceFoundException: No static resource api/payments/tenant/4
   which is exactly the "Failed to load payment history" toast seen on
   TenantPayments.

   Fix: every payments fetcher below — paginated or "flat list" —
   ultimately calls one of the three /page routes. Nothing calls a
   non-page payments URL anymore. In-flight maps (same pattern as
   fetchHostels/getAllAdmins) collapse StrictMode's duplicate mount
   calls into a single network request per unique page/size/tenantId. */

const pendingPaymentsInFlight = new Map<string, Promise<{ content: PaymentTransaction[]; totalElements: number }>>();

export const fetchPendingPayments = async (
  pg = 0,
  size = 10
): Promise<{ content: PaymentTransaction[]; totalElements: number }> => {
  const key = `${pg}-${size}`;

  if (pendingPaymentsInFlight.has(key)) return pendingPaymentsInFlight.get(key)!;

  const promise = (async () => {
    try {
      return await pageFetch("/payments/pending/page")(pg, size);
    } finally {
      pendingPaymentsInFlight.delete(key);
    }
  })();

  pendingPaymentsInFlight.set(key, promise);
  return promise;
};

const allPaymentsInFlight = new Map<string, Promise<{ content: PaymentTransaction[]; totalElements: number }>>();

export const fetchAllPayments = async (
  pg = 0,
  size = 10
): Promise<{ content: PaymentTransaction[]; totalElements: number }> => {
  const key = `${pg}-${size}`;

  if (allPaymentsInFlight.has(key)) return allPaymentsInFlight.get(key)!;

  const promise = (async () => {
    try {
      return await pageFetch("/payments/page")(pg, size);
    } finally {
      allPaymentsInFlight.delete(key);
    }
  })();

  allPaymentsInFlight.set(key, promise);
  return promise;
};

/** Paginated tenant payment history (for a specific tenant, one page at a time). */
const tenantPaymentHistoryInFlight = new Map<string, Promise<{ content: PaymentTransaction[]; totalElements: number }>>();

export const fetchTenantPaymentHistoryPaged = async (
  tenantId: number,
  pg = 0,
  size = 10
): Promise<{ content: PaymentTransaction[]; totalElements: number }> => {
  const key = `${tenantId}-${pg}-${size}`;

  if (tenantPaymentHistoryInFlight.has(key)) return tenantPaymentHistoryInFlight.get(key)!;

  const promise = (async () => {
    try {
      return await pageFetch(`/payments/tenant/${tenantId}/page`)(pg, size);
    } finally {
      tenantPaymentHistoryInFlight.delete(key);
    }
  })();

  tenantPaymentHistoryInFlight.set(key, promise);
  return promise;
};

/** Fetch a tenant's entire payment history across all pages (uses fetchAllPages<T>). */
export const getAllTenantPaymentHistory = (tenantId: number): Promise<PaymentTransaction[]> =>
  fetchAllPages<PaymentTransaction>((pg, size) =>
    fetchTenantPaymentHistoryPaged(tenantId, pg, size)
  );

/** Used by TenantPayments — expects a plain array. A tenant's own
 *  history is always small, so a single size=100 page through the
 *  route that actually exists on the backend covers it in one call. */
export const getTenantPaymentHistory = async (
  tenantId: number
): Promise<PaymentTransaction[]> =>
  (await fetchTenantPaymentHistoryPaged(tenantId, 0, 10)).content;

/** Back-compat aliases for any code still importing the old plain-list
 *  names — both now route through the /page endpoints under the hood. */
export const getPendingPayments = async (): Promise<PaymentTransaction[]> =>
  (await fetchPendingPayments(0, 10)).content;

export const getAllPayments = async (): Promise<PaymentTransaction[]> =>
  (await fetchAllPayments(0, 10)).content;