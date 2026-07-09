// import { Link, useLocation, Outlet, Navigate } from "react-router-dom";
// import { useEffect, useRef, useState } from "react";
// import { getUserRole, logout, hasPermission, hasAnyPermission, getUserPermissions } from "@/lib/auth";
// import { getMyProfile, getResponsibleContact } from "@/lib/store";
// import type { ResponsibleContact } from "@/lib/types";

// import {
//   Building2, Users, Zap, LayoutDashboard, IndianRupee, LogOut,
//   Menu, X, GitBranch, TableProperties, BedDouble, BookUser,
//   Megaphone, MessageSquareWarning, UtensilsCrossed, FileBarChart2,
//   ShieldCheck, ChevronRight, ChevronDown, User, Building, CreditCard,
// } from "lucide-react";

// import { cn } from "@/lib/utils";

// /* ================= NAV ITEMS ================= */
// const navItems = [
//   { to: "/hostels",        label: "Hostels",          icon: Building,            color: "text-teal-400",    allow: ["SUPER_ADMIN"], permission: "MANAGE_HOSTELS" },
//   { to: "/super-admin",    label: "Admin Management", icon: ShieldCheck,          color: "text-violet-400", allow: ["SUPER_ADMIN"] },
//   { to: "/dashboard",      label: "Dashboard",        icon: LayoutDashboard,      color: "text-blue-400",   allow: ["ADMIN", "WARDEN", "TENANT"], permission: "VIEW_DASHBOARD" },
//   { to: "/branch",         label: "Branch",           icon: GitBranch,            color: "text-indigo-400", allow: ["ADMIN"], permission: "MANAGE_BRANCHES" },
//   { to: "/user-register",  label: "User-Register",    icon: Users,                color: "text-purple-400", allow: ["ADMIN" ,"WARDEN"], anyOf: ["MANAGE_WARDENS", "MANAGE_TENANTS"] },
//   { to: "/permissions",    label: "Permissions",      icon: ShieldCheck,          color: "text-indigo-400", allow: ["SUPER_ADMIN", "ADMIN", "WARDEN"] },
//   { to: "/flat",           label: "Flat",             icon: TableProperties,      color: "text-red-400",    allow: ["ADMIN", "WARDEN"] , permission: "MANAGE_FLAT" },
//   { to: "/rooms",          label: "Rooms & Beds",     icon: BedDouble,            color: "text-orange-400", allow: ["ADMIN", "WARDEN"], permission: "MANAGE_ROOMS" },
//   { to: "/tenants",        label: "Tenants",          icon: BookUser,             color: "text-pink-400",   allow: ["ADMIN", "WARDEN"], permission: "MANAGE_TENANTS" },
//   { to: "/eb-readings",    label: "EB Readings",      icon: Zap,                  color: "text-yellow-400", allow: ["ADMIN", "WARDEN"], permission: "MANAGE_EB_READINGS" },
//   { to: "/rent",           label: "Rent",             icon: IndianRupee,          color: "text-green-400",  allow: ["ADMIN", "WARDEN"], permission: "MANAGE_RENTS" },
//   { to: "/complaints",     label: "Complaints",       icon: MessageSquareWarning, color: "text-red-400",    allow: ["ADMIN", "TENANT", "WARDEN"], permission: "MANAGE_COMPLAINTS" },
//   { to: "/food-timetable", label: "Food Timetable",   icon: UtensilsCrossed,      color: "text-orange-400", allow: ["ADMIN", "TENANT", "WARDEN"], permission: "MANAGE_FOOD_TIMETABLE" },
//   { to: "/announcements",  label: "Announcements",    icon: Megaphone,            color: "text-cyan-400",   allow: ["ADMIN", "WARDEN", "TENANT"], permission: "MANAGE_ANNOUNCEMENTS" },
//   { to: "/checkout",       label: "Check-Out",        icon: LogOut,               color: "text-gray-400",   allow: ["ADMIN", "WARDEN"], permission: "MANAGE_TENANTS" },
//   { to: "/reports",        label: "Reports",          icon: FileBarChart2,        color: "text-cyan-400",   allow: ["ADMIN"], permission: "VIEW_REPORTS" },
//   { to: "/payments",       label: "Payments",         icon: CreditCard,           color: "text-emerald-400", allow: ["ADMIN", "WARDEN", "TENANT"], anyOf: ["MANAGE_PAYMENTS", "VIEW_PAYMENTS"] },
// ];

// /* ── Role badge config ── */
// const roleMeta: Record<string, { label: string; bg: string; text: string; ring: string; dot: string }> = {
//   SUPER_ADMIN: { label: "Super Admin", bg: "bg-violet-50",  text: "text-violet-700",  ring: "ring-violet-200",  dot: "bg-violet-500" },
//   ADMIN:       { label: "Admin",       bg: "bg-blue-50",    text: "text-blue-700",    ring: "ring-blue-200",    dot: "bg-blue-500" },
//   WARDEN:      { label: "Warden",      bg: "bg-emerald-50", text: "text-emerald-700", ring: "ring-emerald-200", dot: "bg-emerald-500" },
//   TENANT:      { label: "Tenant",      bg: "bg-amber-50",   text: "text-amber-700",   ring: "ring-amber-200",   dot: "bg-amber-500" },
// };

// const permissionMessages: Record<string, string> = {
//   ADMIN:  "Please contact the Super Admin to have permissions assigned to your account before you can access any modules.",
//   WARDEN: "Please contact the Admin to have permissions assigned to your account before you can access any modules.",
//   TENANT: "Please contact the Admin or Warden to have permissions assigned to your account before you can access any modules.",
// };

// export default function AppLayout() {
//   const role = getUserRole();
//   const { pathname } = useLocation();
//   const [mobileOpen,  setMobileOpen]  = useState(false);
//   const [branchName,  setBranchName]  = useState<string>("");
//   const [profileOpen, setProfileOpen] = useState(false);
//   const profileRef = useRef<HTMLDivElement>(null);

//   const [contact, setContact] = useState<ResponsibleContact | null>(null);

//   const [userName, setUserName] = useState<string>(
//     sessionStorage.getItem("userName") ??
//     sessionStorage.getItem("name") ??
//     sessionStorage.getItem("user_name") ?? ""
//   );
//   const [userEmail, setUserEmail] = useState<string>(
//     sessionStorage.getItem("email") ?? sessionStorage.getItem("userEmail") ?? ""
//   );

//   if (!role) return <Navigate to="/" replace />;

//   const meta = roleMeta[role?.toUpperCase() ?? ""] ?? { label: role, bg: "bg-gray-50", text: "text-gray-600", ring: "ring-gray-200", dot: "bg-gray-400" };
//   const permissionMessage = permissionMessages[role?.toUpperCase() ?? ""] ?? "";

//   const initials = (userName || meta.label)
//     .split(" ")
//     .map((w) => w[0])
//     .join("")
//     .slice(0, 2)
//     .toUpperCase();

//   useEffect(() => {
//     let cancelled = false;
//     (async () => {
//       try {
//         const profile: any = await getMyProfile();
//         if (cancelled) return;

//         if (profile.unitName) setBranchName(profile.unitName);
//         if (profile.name) {
//           setUserName(profile.name);
//           sessionStorage.setItem("userName", profile.name);
//         }
//         if (profile.email) {
//           setUserEmail(profile.email);
//           sessionStorage.setItem("email", profile.email);
//         }
//       } catch (err) {
//         console.error("Failed to load profile", err);
//       }
//     })();
//     return () => { cancelled = true; };
//   }, []);

//   useEffect(() => {
//     const handleClick = (e: MouseEvent) => {
//       if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
//         setProfileOpen(false);
//       }
//     };
//     document.addEventListener("mousedown", handleClick);
//     return () => document.removeEventListener("mousedown", handleClick);
//   }, []);

//   const visibleItems = navItems.filter((item) => {
//     if (!item.allow.includes(role?.toUpperCase() ?? "")) return false;
//     if (item.permission && !hasPermission(item.permission)) return false;
//     if (item.anyOf && !hasAnyPermission(item.anyOf)) return false;
//     return true;
//   });

//   const noPermissionsAssigned = role !== "SUPER_ADMIN" && getUserPermissions().length === 0;

//   useEffect(() => {
//     let cancelled = false;
//     if (noPermissionsAssigned) {
//       getResponsibleContact().then((c) => {
//         if (!cancelled) setContact(c);
//       });
//     }
//     return () => { cancelled = true; };
//   }, [noPermissionsAssigned]);

//   const activeItem = visibleItems.find((item) => item.to === pathname);
//   const pageTitle = activeItem?.label ?? "Dashboard";

//   const renderContactMessage = (textClass: string, linkClass: string) => {
//     if (!contact) return permissionMessage;
//     return (
//       <>
//         Please contact <span className={cn("font-semibold", textClass)}>{contact.name}</span>
//         {contact.phone && (
//           <>
//             {" · "}
//             <a href={`tel:${contact.phone}`} className={cn("underline", linkClass)}>
//               {contact.phone}
//             </a>
//           </>
//         )}
//         {" to have permissions assigned to your account before you can access any modules."}
//       </>
//     );
//   };

//   return (
//     <div className="flex h-screen overflow-hidden bg-[#f5f6f8]">

//       {/* ================= MOBILE OVERLAY ================= */}
//       {mobileOpen && (
//         <div
//           className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
//           onClick={() => setMobileOpen(false)}
//         />
//       )}

//       {/* ================= SIDEBAR ================= */}
//       <aside
//         className={cn(
//           "fixed md:relative z-50 h-full w-[220px] flex flex-col transition-transform duration-300",
//           "bg-[#0f1117] text-white border-r border-white/[0.06]",
//           mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
//         )}
//       >
//         {/* ── LOGO ── */}
//         <div className="px-5 pt-6 pb-5 flex items-center justify-between">
//           <div className="flex items-center gap-3">
//             <div className="h-9 w-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shadow-[0_0_12px_rgba(59,130,246,0.2)]">
//               <Building2 className="h-4 w-4 text-blue-400" />
//             </div>
//             <div>
//               <h1 className="text-[13px] font-semibold tracking-tight leading-none">Hostel HMS</h1>
//               <p className="text-[10px] text-white/35 mt-[3px]">Management System</p>
//             </div>
//           </div>
//           <button
//             className="md:hidden text-white/40 hover:text-white/80 transition-colors"
//             onClick={() => setMobileOpen(false)}
//           >
//             <X className="h-4 w-4" />
//           </button>
//         </div>

//         <div className="mx-4 border-t border-white/[0.06]" />

//         {/* ── NAVIGATION ── */}
//         <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scrollbar-hide">
//           <p className="px-3 mb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/25">
//             Navigation
//           </p>

//           {visibleItems.map((item) => {
//             const active = pathname === item.to;
//             return (
//               <Link
//                 key={item.to}
//                 to={item.to}
//                 onClick={() => setMobileOpen(false)}
//                 className={cn(
//                   "group relative flex items-center gap-3 px-3 py-[9px] rounded-lg text-[12.5px] font-medium transition-all duration-150",
//                   active
//                     ? "bg-white/[0.08] text-white"
//                     : "text-white/45 hover:text-white/80 hover:bg-white/[0.04]"
//                 )}
//               >
//                 <span className={cn(
//                   "absolute left-0 h-5 w-[3px] rounded-r-full bg-blue-400 transition-opacity duration-150",
//                   active ? "opacity-100" : "opacity-0"
//                 )} />

//                 <item.icon className={cn(
//                   "h-[15px] w-[15px] shrink-0 transition-colors duration-150",
//                   active ? item.color : "text-white/30 group-hover:text-white/55"
//                 )} />

//                 <span className="flex-1 truncate">{item.label}</span>

//                 {active && (
//                   <ChevronRight className="h-3 w-3 text-white/20 shrink-0" />
//                 )}
//               </Link>
//             );
//           })}
//         </nav>
//       </aside>

//       {/* ================= MAIN CONTENT ================= */}
//       <main className="flex-1 overflow-auto flex flex-col">
//         {/* ================= TOP HEADER ================= */}
//         <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200/80 bg-white/90 backdrop-blur-md px-4 md:px-8 py-3.5">
//           <div className="flex items-center gap-3 min-w-0">
//             <button
//               className="md:hidden text-gray-500 hover:text-gray-800 transition-colors shrink-0"
//               onClick={() => setMobileOpen(true)}
//             >
//               <Menu className="h-5 w-5" />
//             </button>
//             <div className="md:hidden flex items-center gap-2">
//               <Building2 className="h-4 w-4 text-blue-500" />
//               <h1 className="text-sm font-semibold text-gray-800">Hostel HMS</h1>
//             </div>
//             <div className="hidden md:block min-w-0">
//               <h1 className="text-[17px] font-semibold text-gray-900 leading-tight truncate">
//                 {pageTitle}
//               </h1>
//               <p className="text-[12px] text-gray-400 mt-0.5 truncate">
//                 {branchName ? `${branchName} · ` : ""}{meta.label} workspace
//               </p>
//             </div>
//           </div>

//           {/* ── PROFILE DROPDOWN ── */}
//           <div className="relative shrink-0" ref={profileRef}>
//             <button
//               onClick={() => setProfileOpen((p) => !p)}
//               className="flex items-center gap-2.5 pl-2.5 pr-2 py-1.5 rounded-full border border-transparent hover:border-gray-200 hover:bg-gray-50 transition-colors"
//             >
//               <span className={cn(
//                 "hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full ring-1",
//                 meta.bg, meta.text, meta.ring
//               )}>
//                 <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
//                 {meta.label}
//               </span>
//               <div className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-semibold text-white bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 shadow-sm">
//                 {initials || <User className="h-4 w-4" />}
//               </div>
//               <ChevronDown className={cn(
//                 "h-3.5 w-3.5 text-gray-400 transition-transform duration-200",
//                 profileOpen && "rotate-180"
//               )} />
//             </button>

//             {profileOpen && (
//               <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-100 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
//                 <div className="px-4 py-4 bg-gradient-to-br from-gray-50 to-white border-b border-gray-100">
//                   <div className="flex items-center gap-3">
//                     <div className="h-10 w-10 rounded-full flex items-center justify-center text-xs font-semibold text-white bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 shadow-sm shrink-0">
//                       {initials || <User className="h-4 w-4" />}
//                     </div>
//                     <div className="min-w-0">
//                       <p className="text-sm font-semibold text-gray-800 truncate">{userName || meta.label}</p>
//                       {userEmail && <p className="text-xs text-gray-400 truncate">{userEmail}</p>}
//                     </div>
//                   </div>
//                   <span className={cn(
//                     "inline-flex items-center gap-1.5 mt-3 text-[10px] font-medium px-2.5 py-1 rounded-full ring-1",
//                     meta.bg, meta.text, meta.ring
//                   )}>
//                     <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
//                     {meta.label}{branchName ? ` · ${branchName}` : ""}
//                   </span>
//                 </div>

//                 <div className="py-1.5">
//                   <Link
//                     to="/profile"
//                     onClick={() => setProfileOpen(false)}
//                     className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
//                   >
//                     <User className="h-4 w-4 text-gray-400" />
//                     Profile
//                   </Link>
//                 </div>

//                 <div className="border-t border-gray-100 py-1.5">
//                   <button
//                     onClick={logout}
//                     className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
//                   >
//                     <LogOut className="h-4 w-4" />
//                     Logout
//                   </button>
//                 </div>
//               </div>
//             )}
//           </div>
//         </header>

//         {/* Page Content */}
//         <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8 w-full">
//           {noPermissionsAssigned ? (
//             <div className="flex flex-col items-center justify-center text-center py-20 px-6 rounded-2xl border border-amber-200 bg-amber-50">
//               <ShieldCheck className="h-10 w-10 text-amber-500 mb-3" />
//               <h2 className="text-lg font-semibold text-amber-800">
//                 No permissions have been assigned
//               </h2>
//               <p className="text-sm text-amber-700/80 mt-1 max-w-sm">
//                 {renderContactMessage("text-amber-900", "text-amber-800 hover:text-amber-900")}
//               </p>
//             </div>
//           ) : (
//             <Outlet />
//           )}
//         </div>
//       </main>
//     </div>
//   );
// }


















































import { Link, useLocation, Outlet, Navigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { getUserRole, logout, hasPermission, hasAnyPermission, getUserPermissions } from "@/lib/auth";
import { getMyProfile, getResponsibleContact } from "@/lib/store";
import type { ResponsibleContact } from "@/lib/types";

import {
  Building2, Users, Zap, LayoutDashboard, IndianRupee, LogOut,
  Menu, X, GitBranch, TableProperties, BedDouble, BookUser,
  Megaphone, MessageSquareWarning, UtensilsCrossed, FileBarChart2,
  ShieldCheck, ChevronRight, ChevronDown, User, Building, CreditCard,
  Bell, ScrollText, // Added ScrollText for Rules & Regulations
} from "lucide-react";

import { cn } from "@/lib/utils";

/* ================= NAV ITEMS ================= */
const navItems = [
  { to: "/hostels",        label: "Hostels",        icon: Building,            color: "text-teal-400",    allow: ["SUPER_ADMIN"], permission: "MANAGE_HOSTELS" },
  { to: "/super-admin",    label: "Admin Management", icon: ShieldCheck,          color: "text-violet-400", allow: ["SUPER_ADMIN"] },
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
  { to: "/rules-regulations",  label: "Rules & Regulations",    icon: ScrollText,            color: "text-cyan-400",   allow: ["ADMIN", "WARDEN", "TENANT"], permission: "MANAGE_RULES_REGULATIONS" },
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

const permissionMessages: Record<string, string> = {
  ADMIN:  "Please contact the Super Admin to have permissions assigned to your account before you can access any modules.",
  WARDEN: "Please contact the Admin to have permissions assigned to your account before you can access any modules.",
  TENANT: "Please contact the Admin or Warden to have permissions assigned to your account before you can access any modules.",
};

export default function AppLayout() {
  const role = getUserRole();
  const { pathname } = useLocation();
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [branchName,  setBranchName]  = useState<string>("");
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const [contact, setContact] = useState<ResponsibleContact | null>(null);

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
  const permissionMessage = permissionMessages[role?.toUpperCase() ?? ""] ?? "";

  const initials = (userName || meta.label)
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const profile: any = await getMyProfile();
        if (cancelled) return;

        if (profile.unitName) setBranchName(profile.unitName);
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
    if (item.permission && !hasPermission(item.permission)) return false;
    if (item.anyOf && !hasAnyPermission(item.anyOf)) return false;
    return true;
  });

  const noPermissionsAssigned = role !== "SUPER_ADMIN" && getUserPermissions().length === 0;

  useEffect(() => {
    let cancelled = false;
    if (noPermissionsAssigned) {
      getResponsibleContact().then((c) => {
        if (!cancelled) setContact(c);
      });
    }
    return () => { cancelled = true; };
  }, [noPermissionsAssigned]);

  const activeItem = visibleItems.find((item) => item.to === pathname);
  const pageTitle = activeItem?.label ?? "Dashboard";

  const renderContactMessage = (textClass: string, linkClass: string) => {
    if (!contact) return permissionMessage;
    return (
      <>
        Please contact <span className={cn("font-semibold", textClass)}>{contact.name}</span>
        {contact.phone && (
          <>
            {" · "}
            <a href={`tel:${contact.phone}`} className={cn("underline", linkClass)}>
              {contact.phone}
            </a>
          </>
        )}
        {" to have permissions assigned to your account before you can access any modules."}
      </>
    );
  };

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
        {/* ================= TOP HEADER ================= */}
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

          {/* ── NOTIFICATIONS & PROFILE CONTAINER ── */}
          <div className="flex items-center gap-3 shrink-0">
            
            {/* Notification Button */}
            <button className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100/60 rounded-full transition-colors group">
              <Bell className="h-[18px] w-[18px] transition-transform group-hover:rotate-12" />
              {/* Notification Pulse Indicator */}
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white animate-pulse" />
            </button>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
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
                {renderContactMessage("text-amber-900", "text-amber-800 hover:text-amber-900")}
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