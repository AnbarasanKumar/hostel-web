import { Link, useLocation, Outlet, Navigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { getUserRole, logout, hasPermission, hasAnyPermission, getUserPermissions } from "@/lib/auth";
import { getMyProfile } from "@/lib/store";

import {
  Building2, Users, Zap, LayoutDashboard, IndianRupee, LogOut,
  Menu, X, GitBranch, TableProperties, BedDouble, BookUser,
  Megaphone, MessageSquareWarning, UtensilsCrossed, FileBarChart2,
  ShieldCheck, ChevronRight, ChevronDown, User, Building,CreditCard,
} from "lucide-react";

import { cn } from "@/lib/utils";

/* ================= NAV ITEMS ================= */
// FIX (RBAC): every module below now carries the fine-grained `permission`
// it maps to, matching the backend Permission catalog 1:1. Previously only
// Flat/Food Timetable/Announcements were permission-gated, which is why an
// ADMIN/WARDEN/TENANT with permissions: [] still saw every other menu item
// (Dashboard, Branch, User-Register, Rooms & Beds, Tenants, EB Readings,
// Rent, Complaints, Check-Out, Reports, Payments).
// `anyOf` items pass if the user holds ANY one of the listed permissions
// (checked via hasAnyPermission below) — used where a module maps to more
// than one catalog entry (e.g. registering wardens OR tenants, or payments
// which splits into MANAGE_PAYMENTS/VIEW_PAYMENTS).
const navItems = [
  { to: "/hostels",        label: "Hostels",          icon: Building,            color: "text-teal-400",    allow: ["SUPER_ADMIN"], permission: "MANAGE_HOSTELS" },
  { to: "/super-admin",    label: "Admin Management", icon: ShieldCheck,          color: "text-violet-400", allow: ["SUPER_ADMIN"] },

  // ── Added Permissions Page link here ─────────────────────────────────────

  { to: "/dashboard",      label: "Dashboard",        icon: LayoutDashboard,      color: "text-blue-400",   allow: ["ADMIN", "WARDEN", "TENANT"], permission: "VIEW_DASHBOARD" },
  { to: "/branch",         label: "Branch",           icon: GitBranch,            color: "text-indigo-400", allow: ["ADMIN"], permission: "MANAGE_BRANCHES" },
  { to: "/user-register",  label: "User-Register",    icon: Users,                color: "text-purple-400", allow: ["ADMIN" ,"WARDEN"], anyOf: ["MANAGE_WARDENS", "MANAGE_TENANTS"] },
  { to: "/permissions",    label: "Permissions",      icon: ShieldCheck,          color: "text-indigo-400", allow: ["SUPER_ADMIN", "ADMIN", "WARDEN"] },
  { to: "/flat",           label: "Flat",             icon: TableProperties,      color: "text-red-400",    allow: ["ADMIN", "WARDEN"] , permission: "MANAGE_FLAT" },
  { to: "/rooms",          label: "Rooms & Beds",     icon: BedDouble,            color: "text-orange-400", allow: ["ADMIN", "WARDEN"], permission: "MANAGE_ROOMS" },
  { to: "/tenants",        label: "Tenants",          icon: BookUser,             color: "text-pink-400",   allow: ["ADMIN", "WARDEN"], permission: "MANAGE_TENANTS" },
  { to: "/eb-readings",    label: "EB Readings",      icon: Zap,                  color: "text-yellow-400", allow: ["ADMIN", "WARDEN"], permission: "MANAGE_EB_READINGS" },
  { to: "/rent",           label: "Rent",             icon: IndianRupee,          color: "text-green-400",  allow: ["ADMIN", "WARDEN"], permission: "MANAGE_RENTS" },
  { to: "/complaints",     label: "Complaints",       icon: MessageSquareWarning, color: "text-red-400",    allow: ["ADMIN", "TENANT", "WARDEN"], permission: "MANAGE_COMPLAINTS" },
  { to: "/food-timetable", label: "Food Timetable",   icon: UtensilsCrossed,      color: "text-orange-400", allow: ["ADMIN", "TENANT", "WARDEN"], permission: "MANAGE_FOOD_TIMETABLE" },
  { to: "/announcements",  label: "Announcements",    icon: Megaphone,            color: "text-cyan-400",   allow: ["ADMIN", "WARDEN", "TENANT"], permission: "MANAGE_ANNOUNCEMENTS" },
  { to: "/checkout",       label: "Check-Out",        icon: LogOut,               color: "text-gray-400",   allow: ["ADMIN", "WARDEN"], permission: "MANAGE_TENANTS" },
  { to: "/reports",        label: "Reports",          icon: FileBarChart2,        color: "text-cyan-400",   allow: ["ADMIN"], permission: "VIEW_REPORTS" },
  { to: "/payments",       label: "Payments",         icon: CreditCard,           color: "text-emerald-400", allow: ["ADMIN", "WARDEN", "TENANT"], anyOf: ["MANAGE_PAYMENTS", "VIEW_PAYMENTS"] },
];

/* ── Role badge config ── */
const roleMeta: Record<string, { label: string; bg: string; text: string; ring: string; dot: string }> = {
  SUPER_ADMIN: { label: "Super Admin", bg: "bg-violet-50",  text: "text-violet-700",  ring: "ring-violet-200",  dot: "bg-violet-500" },
  ADMIN:       { label: "Admin",       bg: "bg-blue-50",    text: "text-blue-700",    ring: "ring-blue-200",    dot: "bg-blue-500" },
  WARDEN:      { label: "Warden",      bg: "bg-emerald-50", text: "text-emerald-700", ring: "ring-emerald-200", dot: "bg-emerald-500" },
  TENANT:      { label: "Tenant",      bg: "bg-amber-50",   text: "text-amber-700",   ring: "ring-amber-200",   dot: "bg-amber-500" },
};

/* ── RBAC permission-assignment ownership ──
   Defines who is responsible for assigning permissions to each role, so
   the "no permissions assigned" message points the user at the correct
   person instead of a hardcoded "Super Admin" for everyone.

   SUPER_ADMIN never sees this message (their permissions are implicit/all).
   ADMIN      -> assigned by SUPER_ADMIN
   WARDEN     -> assigned by ADMIN
   TENANT     -> assigned by ADMIN or WARDEN
*/
const permissionMessages: Record<string, string> = {
  ADMIN:
    "Please contact the Super Admin to have permissions assigned to your account before you can access any modules.",
  WARDEN:
    "Please contact the Admin to have permissions assigned to your account before you can access any modules.",
  TENANT:
    "Please contact the Admin or Warden to have permissions assigned to your account before you can access any modules.",
};

export default function AppLayout() {
  const role = getUserRole();
  const { pathname } = useLocation();
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [branchName,  setBranchName]  = useState<string>("");
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Seeded from sessionStorage for instant paint; overwritten by the
  // /users/me fetch below once it resolves (covers tenants whose
  // branch only exists via their room/unit assignment).
  const [userName, setUserName] = useState<string>(
    sessionStorage.getItem("userName") ??
    sessionStorage.getItem("name") ??
    sessionStorage.getItem("user_name") ?? ""
  );
  const [userEmail, setUserEmail] = useState<string>(
    sessionStorage.getItem("email") ?? sessionStorage.getItem("userEmail") ?? ""
  );

  if (!role) return <Navigate to="/" replace />;

  const meta = roleMeta[role?.toUpperCase() ?? ""] ?? { label: role, bg: "bg-gray-50", text: "text-gray-600", ring: "ring-gray-200", dot: "bg-gray-400" };

  // FIX (RBAC): message now depends on who is responsible for assigning
  // permissions to the logged-in role, instead of being hardcoded to
  // "Super Admin" for every role.
  const permissionMessage = permissionMessages[role?.toUpperCase() ?? ""] ?? "";

  const initials = (userName || meta.label)
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  /* Load name/branch from the backend — single source of truth for every
     role, including TENANT whose branch is resolved server-side through
     their room/unit assignment (not via users.branch_id, which is only
     ever set for ADMIN/WARDEN accounts).

     NOTE: GET /users/me returns a FLAT shape:
       { id, email, name, phone, role, branchId, unitName }
     — there is NO nested `branch` object. Read `profile.unitName`
     directly, not `profile.branch?.unitName`. */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const profile: any = await getMyProfile();
        if (cancelled) return;

        if (profile.unitName) {
          setBranchName(profile.unitName);
        }
        if (profile.name) {
          setUserName(profile.name);
          sessionStorage.setItem("userName", profile.name);
        }
        if (profile.email) {
          setUserEmail(profile.email);
          sessionStorage.setItem("email", profile.email);
        }
      } catch (err) {
        console.error("Failed to load profile", err);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /* Close profile dropdown on outside click */
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const visibleItems = navItems.filter((item) => {
    if (!item.allow.includes(role?.toUpperCase() ?? "")) return false;
    // Items with a `permission` key are additionally gated by whether the
    // logged-in user was actually granted that permission (SUPER_ADMIN
    // always passes — see hasPermission in lib/auth.ts). Items with an
    // `anyOf` key pass if the user holds at least one of the listed
    // permissions (e.g. "Payments" needs MANAGE_PAYMENTS OR VIEW_PAYMENTS).
    // Items with neither key remain role-gated only (e.g. Admin
    // Management / Permissions, which are themselves the delegation UI).
    if (item.permission && !hasPermission(item.permission)) return false;
    if (item.anyOf && !hasAnyPermission(item.anyOf)) return false;
    return true;
  });

  // FIX (RBAC): when a non-SUPER_ADMIN account has been granted NO
  // permissions at all, every module is hidden by the filter above,
  // leaving a blank sidebar with no explanation. Surface the required
  // "contact your administrator" message instead of a silent empty state.
  const noPermissionsAssigned =
    role !== "SUPER_ADMIN" && getUserPermissions().length === 0;

  const activeItem = visibleItems.find((item) => item.to === pathname);
  const pageTitle = activeItem?.label ?? "Dashboard";

  return (
    <div className="flex h-screen overflow-hidden bg-[#f5f6f8]">

      {/* ================= MOBILE OVERLAY ================= */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ================= SIDEBAR ================= */}
      <aside
        className={cn(
          "fixed md:relative z-50 h-full w-[220px] flex flex-col transition-transform duration-300",
          "bg-[#0f1117] text-white border-r border-white/[0.06]",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >

        {/* ── LOGO ── */}
        <div className="px-5 pt-6 pb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shadow-[0_0_12px_rgba(59,130,246,0.2)]">
              <Building2 className="h-4 w-4 text-blue-400" />
            </div>
            <div>
              <h1 className="text-[13px] font-semibold tracking-tight leading-none">Hostel HMS</h1>
              <p className="text-[10px] text-white/35 mt-[3px]">Management System</p>
            </div>
          </div>
          <button
            className="md:hidden text-white/40 hover:text-white/80 transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-4 border-t border-white/[0.06]" />

        {/* ── NAVIGATION ── */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scrollbar-hide">

          <p className="px-3 mb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/25">
            Navigation
          </p>

          {noPermissionsAssigned && (
            <div className="mx-1 mb-3 rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2.5">
              <p className="text-[11px] font-medium text-amber-300 leading-snug">
                No permissions have been assigned.
              </p>
              <p className="text-[10px] text-amber-300/70 mt-1 leading-snug">
                {permissionMessage}
              </p>
            </div>
          )}

          {visibleItems.map((item) => {
            const active = pathname === item.to;

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group relative flex items-center gap-3 px-3 py-[9px] rounded-lg text-[12.5px] font-medium transition-all duration-150",
                  active
                    ? "bg-white/[0.08] text-white"
                    : "text-white/45 hover:text-white/80 hover:bg-white/[0.04]"
                )}
              >
                {/* Active indicator stripe */}
                <span className={cn(
                  "absolute left-0 h-5 w-[3px] rounded-r-full bg-blue-400 transition-opacity duration-150",
                  active ? "opacity-100" : "opacity-0"
                )} />

                <item.icon className={cn(
                  "h-[15px] w-[15px] shrink-0 transition-colors duration-150",
                  active ? item.color : "text-white/30 group-hover:text-white/55"
                )} />

                <span className="flex-1 truncate">{item.label}</span>

                {active && (
                  <ChevronRight className="h-3 w-3 text-white/20 shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* ================= MAIN CONTENT ================= */}
      <main className="flex-1 overflow-auto flex flex-col">

        {/* ================= TOP HEADER (desktop + mobile) ================= */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200/80 bg-white/90 backdrop-blur-md px-4 md:px-8 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="md:hidden text-gray-500 hover:text-gray-800 transition-colors shrink-0"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="md:hidden flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-500" />
              <h1 className="text-sm font-semibold text-gray-800">Hostel HMS</h1>
            </div>
            <div className="hidden md:block min-w-0">
              <h1 className="text-[17px] font-semibold text-gray-900 leading-tight truncate">
                {pageTitle}
              </h1>
              <p className="text-[12px] text-gray-400 mt-0.5 truncate">
                {branchName ? `${branchName} · ` : ""}{meta.label} workspace
              </p>
            </div>
          </div>

          {/* ── PROFILE DROPDOWN ── */}
          <div className="relative shrink-0" ref={profileRef}>
            <button
              onClick={() => setProfileOpen((p) => !p)}
              className="flex items-center gap-2.5 pl-2.5 pr-2 py-1.5 rounded-full border border-transparent hover:border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <span className={cn(
                "hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full ring-1",
                meta.bg, meta.text, meta.ring
              )}>
                <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
                {meta.label}
              </span>
              <div className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-semibold text-white bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 shadow-sm">
                {initials || <User className="h-4 w-4" />}
              </div>
              <ChevronDown className={cn(
                "h-3.5 w-3.5 text-gray-400 transition-transform duration-200",
                profileOpen && "rotate-180"
              )} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-100 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                {/* User info */}
                <div className="px-4 py-4 bg-gradient-to-br from-gray-50 to-white border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full flex items-center justify-center text-xs font-semibold text-white bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 shadow-sm shrink-0">
                      {initials || <User className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{userName || meta.label}</p>
                      {userEmail && <p className="text-xs text-gray-400 truncate">{userEmail}</p>}
                    </div>
                  </div>
                  <span className={cn(
                    "inline-flex items-center gap-1.5 mt-3 text-[10px] font-medium px-2.5 py-1 rounded-full ring-1",
                    meta.bg, meta.text, meta.ring
                  )}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
                    {meta.label}{branchName ? ` · ${branchName}` : ""}
                  </span>
                </div>

                {/* Menu items */}
                <div className="py-1.5">
                  <Link
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    <User className="h-4 w-4 text-gray-400" />
                    Profile
                  </Link>
                </div>

                <div className="border-t border-gray-100 py-1.5">
                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8 w-full">
          {noPermissionsAssigned ? (
            <div className="flex flex-col items-center justify-center text-center py-20 px-6 rounded-2xl border border-amber-200 bg-amber-50">
              <ShieldCheck className="h-10 w-10 text-amber-500 mb-3" />
              <h2 className="text-lg font-semibold text-amber-800">
                No permissions have been assigned
              </h2>
              <p className="text-sm text-amber-700/80 mt-1 max-w-sm">
                {permissionMessage}
              </p>
            </div>
          ) : (
            <Outlet />
          )}
        </div>

      </main>
    </div>
  );
}