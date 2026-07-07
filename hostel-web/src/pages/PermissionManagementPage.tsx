// // src/pages/PermissionManagementPage.tsx
// import { useEffect, useState, useCallback } from "react";
// import { getUserRole } from "@/lib/auth";
// import {
//   getAllAdmins, getUsers, getAssignablePermissions,
// } from "@/lib/store";
// import { Admin, User, PermissionCatalogItem } from "@/lib/types";
// import { Button } from "@/components/ui/button";
// import { Badge } from "@/components/ui/badge";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { toast } from "sonner";
// import { KeyRound, ShieldCheck } from "lucide-react";
// import PermissionMatrix from "@/components/PermissionMatrix";

// type Subordinate = {
//   id: number;
//   name?: string;
//   email: string;
//   role: string;
// };

// /**
//  * One page serving three roles at once (which is all the same UI
//  * really needs, since roles here are fixed and only *permissions* are
//  * dynamic):
//  *   - "Role Management"       — the hierarchy banner at the top shows
//  *                                who this user can manage and what they
//  *                                themselves are allowed to grant.
//  *   - "Permission Management" — the assignable-permissions reference
//  *                                list.
//  *   - "Permission Assignment" — the subordinate table + PermissionMatrix
//  *                                dialog, reused from components/.
//  *
//  * Visible to SUPER_ADMIN, ADMIN, and WARDEN (TENANT has nothing to
//  * assign, so it never sees this page — see AppRouter.tsx / AppLayout.tsx).
//  */
// export default function PermissionManagementPage() {
//   const role = getUserRole();

//   const [subordinates, setSubordinates] = useState<Subordinate[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [assignable, setAssignable] = useState<PermissionCatalogItem[]>([]);

//   const [matrixOpen, setMatrixOpen] = useState(false);
//   const [matrixTarget, setMatrixTarget] = useState<Subordinate | null>(null);

//   const subordinateRoleLabel =
//     role === "SUPER_ADMIN" ? "Admins" : role === "ADMIN" ? "Wardens & Tenants" : "Tenants";

//   const load = useCallback(async () => {
//     setLoading(true);
//     try {
//       if (role === "SUPER_ADMIN") {
//         const res = await getAllAdmins(0, 100);
//         setSubordinates(
//           (res.content as Admin[]).map((a) => ({
//             id: a.id, name: a.name, email: a.email, role: "ADMIN",
//           }))
//         );
//       } else {
//         // ADMIN sees WARDEN + TENANT in their branch; WARDEN sees only TENANT.
//         const res = await getUsers(0, 100);
//         const allowedRoles = role === "ADMIN" ? ["WARDEN", "TENANT"] : ["TENANT"];
//         setSubordinates(
//           (res.content as User[])
//             .filter((u) => allowedRoles.includes(u.role))
//             .map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }))
//         );
//       }
//     } catch {
//       toast.error("Failed to load users");
//     } finally {
//       setLoading(false);
//     }
//   }, [role]);

//   useEffect(() => { load(); }, [load]);

//   useEffect(() => {
//     getAssignablePermissions()
//       .then(setAssignable)
//       .catch(() => toast.error("Failed to load your assignable permissions"));
//   }, []);

//   const grantedByMe = assignable.filter((p) => p.granted);

//   const openMatrix = (s: Subordinate) => {
//     setMatrixTarget(s);
//     setMatrixOpen(true);
//   };

//   return (
//     <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">

//       {/* ── Hierarchy / "Role Management" banner ── */}
//       <Card className="border-slate-200/80 shadow-sm">
//         <CardHeader className="pb-3">
//           <CardTitle className="flex items-center gap-2 text-lg font-semibold text-slate-800">
//             <ShieldCheck className="h-5 w-5 text-violet-500" />
//             Permission &amp; Role Management
//           </CardTitle>
//           <p className="text-sm text-muted-foreground">
//             {role === "SUPER_ADMIN" && "You have full system access and can grant any permission to Admins."}
//             {role === "ADMIN" && "You can grant Wardens and Tenants any permission you currently hold — never more."}
//             {role === "WARDEN" && "You can grant Tenants any permission you currently hold — never more."}
//           </p>
//         </CardHeader>
//         <CardContent>
//           <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
//             Permissions you can currently assign ({grantedByMe.length})
//           </p>
//           <div className="flex flex-wrap gap-1.5">
//             {grantedByMe.length === 0 && (
//               <span className="text-sm text-slate-400">
//                 {role === "SUPER_ADMIN" ? "Full catalog (implicit)." : "None yet — ask the role above you to grant some first."}
//               </span>
//             )}
//             {grantedByMe.map((p) => (
//               <Badge key={p.name} variant="secondary" className="font-normal">
//                 {p.label}
//               </Badge>
//             ))}
//           </div>
//         </CardContent>
//       </Card>

//       {/* ── Subordinate table / "Permission Assignment UI" entry point ── */}
//       <Card className="border-slate-200/80 shadow-sm overflow-hidden">
//         <CardHeader className="border-b bg-slate-50/50 px-6 py-4">
//           <CardTitle className="text-base font-medium text-slate-800">
//             {subordinateRoleLabel} ({subordinates.length})
//           </CardTitle>
//         </CardHeader>
//         <CardContent className="p-0">
//           {loading ? (
//             <div className="p-10 text-center text-sm text-muted-foreground animate-pulse">
//               Loading users...
//             </div>
//           ) : (
//             <table className="w-full text-left border-collapse text-sm">
//               <thead>
//                 <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/70">
//                   <th className="py-3 px-6">Name</th>
//                   <th className="py-3 px-6">Email</th>
//                   <th className="py-3 px-6 w-28">Role</th>
//                   <th className="py-3 px-6 w-40 text-right">Actions</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-slate-100">
//                 {subordinates.map((s) => (
//                   <tr key={`${s.role}-${s.id}`} className="hover:bg-slate-50/50">
//                     <td className="py-3 px-6 font-medium text-slate-900">{s.name || "—"}</td>
//                     <td className="py-3 px-6 text-slate-600">{s.email}</td>
//                     <td className="py-3 px-6">
//                       <Badge variant="outline">{s.role}</Badge>
//                     </td>
//                     <td className="py-3 px-6 text-right">
//                       <Button size="sm" variant="outline" onClick={() => openMatrix(s)}>
//                         <KeyRound className="h-3.5 w-3.5 mr-1.5" />
//                         Permissions
//                       </Button>
//                     </td>
//                   </tr>
//                 ))}
//                 {subordinates.length === 0 && (
//                   <tr>
//                     <td colSpan={4} className="py-10 text-center text-slate-400">
//                       No users to manage yet.
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           )}
//         </CardContent>
//       </Card>

//       <PermissionMatrix
//         open={matrixOpen}
//         onOpenChange={setMatrixOpen}
//         userId={matrixTarget?.id ?? null}
//         userLabel={matrixTarget?.name || matrixTarget?.email}
//         onSaved={load}
//       />
//     </div>
//   );
// }










































// // src/pages/PermissionManagementPage.tsx
// import { useEffect, useState, useCallback } from "react";
// import { getUserRole } from "@/lib/auth";
// import {
//   getAllAdmins, getUsers, getAssignablePermissions,
// } from "@/lib/store";
// import { Admin, User, PermissionCatalogItem } from "@/lib/types";
// import { toast } from "sonner";
// import { KeyRound, ShieldCheck, ChevronRight } from "lucide-react";
// import PermissionMatrix from "@/components/PermissionMatrix";

// type Subordinate = {
//   id: number;
//   name?: string;
//   email: string;
//   role: string;
// };

// const TIERS = ["SUPER_ADMIN", "ADMIN", "WARDEN", "TENANT"] as const;
// const TIER_LABEL: Record<(typeof TIERS)[number], string> = {
//   SUPER_ADMIN: "Super Admin",
//   ADMIN: "Admin",
//   WARDEN: "Warden",
//   TENANT: "Tenant",
// };

// /**
//  * One page serving three roles at once (which is all the same UI
//  * really needs, since roles here are fixed and only *permissions* are
//  * dynamic):
//  *   - "Role Management"       — the hierarchy chain at the top shows
//  *                                who this user can manage and what they
//  *                                themselves are allowed to grant.
//  *   - "Permission Management" — the assignable-permissions reference
//  *                                list, rendered as keytags.
//  *   - "Permission Assignment" — the subordinate table + PermissionMatrix
//  *                                dialog, reused from components/.
//  *
//  * Visible to SUPER_ADMIN, ADMIN, and WARDEN (TENANT has nothing to
//  * assign, so it never sees this page — see AppRouter.tsx / AppLayout.tsx).
//  */
// export default function PermissionManagementPage() {
//   const role = getUserRole();

//   const [subordinates, setSubordinates] = useState<Subordinate[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [assignable, setAssignable] = useState<PermissionCatalogItem[]>([]);

//   const [matrixOpen, setMatrixOpen] = useState(false);
//   const [matrixTarget, setMatrixTarget] = useState<Subordinate | null>(null);

//   const subordinateRoleLabel =
//     role === "SUPER_ADMIN" ? "Admins" : role === "ADMIN" ? "Wardens & Tenants" : "Tenants";

//   const load = useCallback(async () => {
//     setLoading(true);
//     try {
//       if (role === "SUPER_ADMIN") {
//         const res = await getAllAdmins(0, 100);
//         setSubordinates(
//           (res.content as Admin[]).map((a) => ({
//             id: a.id, name: a.name, email: a.email, role: "ADMIN",
//           }))
//         );
//       } else {
//         // ADMIN sees WARDEN + TENANT in their branch; WARDEN sees only TENANT.
//         const res = await getUsers(0, 100);
//         const allowedRoles = role === "ADMIN" ? ["WARDEN", "TENANT"] : ["TENANT"];
//         setSubordinates(
//           (res.content as User[])
//             .filter((u) => allowedRoles.includes(u.role))
//             .map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }))
//         );
//       }
//     } catch {
//       toast.error("Failed to load users");
//     } finally {
//       setLoading(false);
//     }
//   }, [role]);

//   useEffect(() => { load(); }, [load]);

//   useEffect(() => {
//     getAssignablePermissions()
//       .then(setAssignable)
//       .catch(() => toast.error("Failed to load your assignable permissions"));
//   }, []);

//   const grantedByMe = assignable.filter((p) => p.granted);

//   const openMatrix = (s: Subordinate) => {
//     setMatrixTarget(s);
//     setMatrixOpen(true);
//   };

//   const currentTierIndex = TIERS.indexOf((role as (typeof TIERS)[number]) ?? "TENANT");

//   return (
//     <div className="min-h-full bg-[#EFEDE2] p-6 md:p-10">
//       {/* Local type + keytag primitives. Move the @import to index.html /
//           your global stylesheet in production — inline is just for a
//           quick drop-in preview here. */}
//       <style>{`
//         @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
//         .pmp-display { font-family: 'Space Grotesk', sans-serif; }
//         .pmp-body { font-family: 'Inter', sans-serif; }
//         .pmp-mono { font-family: 'JetBrains Mono', monospace; }
//         .pmp-keytag {
//           position: relative;
//           clip-path: polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 50%);
//         }
//       `}</style>

//       <div className="max-w-5xl mx-auto space-y-6 pmp-body">

//         {/* ── Header ── */}
//         <div className="flex items-center gap-3">
//           <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#171A21]">
//             <ShieldCheck className="h-5 w-5 text-[#A9814A]" strokeWidth={2} />
//           </div>
//           <div>
//             <h1 className="pmp-display text-[22px] font-semibold text-[#171A21] leading-tight">
//               Permission &amp; Role Management
//             </h1>
//             <p className="text-sm text-[#5B5F6B]">
//               {role === "SUPER_ADMIN" && "Full system access — grant any permission to Admins."}
//               {role === "ADMIN" && "Grant Wardens and Tenants any permission you currently hold — never more."}
//               {role === "WARDEN" && "Grant Tenants any permission you currently hold — never more."}
//             </p>
//           </div>
//         </div>

//         {/* ── Hierarchy chain: the real structure of who can grant what ── */}
//         <div className="rounded-lg border border-[#E2DED2] bg-white/60 px-6 py-5">
//           <p className="pmp-mono text-[11px] uppercase tracking-widest text-[#5B5F6B] mb-4">
//             Access chain
//           </p>
//           <div className="flex items-center flex-wrap gap-y-3">
//             {TIERS.map((tier, i) => {
//               const isCurrent = i === currentTierIndex;
//               const isGrantable = i > currentTierIndex; // downstream: can be granted to
//               const isUpstream = i < currentTierIndex;
//               return (
//                 <div key={tier} className="flex items-center">
//                   <div
//                     className={[
//                       "pmp-display flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold border",
//                       isCurrent
//                         ? "bg-[#171A21] border-[#171A21] text-[#EFEDE2]"
//                         : isGrantable
//                         ? "bg-transparent border-[#A9814A] text-[#171A21]"
//                         : "bg-transparent border-[#E2DED2] text-[#B4B0A2]",
//                     ].join(" ")}
//                   >
//                     {isCurrent && (
//                       <span className="h-1.5 w-1.5 rounded-full bg-[#A9814A]" />
//                     )}
//                     {TIER_LABEL[tier]}
//                     {isCurrent && (
//                       <span className="pmp-mono text-[10px] font-normal text-[#A9814A]">YOU</span>
//                     )}
//                   </div>
//                   {i < TIERS.length - 1 && (
//                     <ChevronRight
//                       className={[
//                         "h-4 w-4 mx-1.5 shrink-0",
//                         i >= currentTierIndex ? "text-[#A9814A]" : "text-[#D8D4C6]",
//                       ].join(" ")}
//                     />
//                   )}
//                 </div>
//               );
//             })}
//           </div>
//         </div>

//         {/* ── Assignable permissions, as keytags ── */}
//         <div className="rounded-lg border border-[#E2DED2] bg-white/60 px-6 py-5">
//           <p className="pmp-mono text-[11px] uppercase tracking-widest text-[#5B5F6B] mb-4">
//             Permissions you can currently assign · {grantedByMe.length}
//           </p>
//           {grantedByMe.length === 0 ? (
//             <p className="text-sm text-[#B4B0A2]">
//               {role === "SUPER_ADMIN"
//                 ? "Full catalog (implicit)."
//                 : "None yet — ask the tier above you to grant some first."}
//             </p>
//           ) : (
//             <div className="flex flex-wrap gap-2">
//               {grantedByMe.map((p) => (
//                 <div
//                   key={p.name}
//                   className="pmp-keytag flex items-center gap-1.5 bg-[#171A21] pl-4 pr-3 py-1.5"
//                 >
//                   <span className="h-1 w-1 rounded-full bg-[#5C7A5E]" />
//                   <span className="pmp-mono text-[12px] text-[#EFEDE2] whitespace-nowrap">
//                     {p.label}
//                   </span>
//                 </div>
//               ))}
//             </div>
//           )}
//         </div>

//         {/* ── Subordinate table / assignment entry point ── */}
//         <div className="rounded-lg border border-[#E2DED2] bg-white overflow-hidden">
//           <div className="border-b border-[#E2DED2] bg-[#171A21] px-6 py-3.5 flex items-center justify-between">
//             <h2 className="pmp-display text-sm font-semibold text-[#EFEDE2]">
//               {subordinateRoleLabel}
//             </h2>
//             <span className="pmp-mono text-xs text-[#A9814A]">{subordinates.length}</span>
//           </div>

//           {loading ? (
//             <div className="p-10 text-center text-sm text-[#B4B0A2]">
//               Loading users…
//             </div>
//           ) : (
//             <table className="w-full text-left border-collapse text-sm">
//               <thead>
//                 <tr className="border-b border-[#E2DED2] pmp-mono text-[11px] uppercase tracking-wider text-[#5B5F6B]">
//                   <th className="py-3 px-6 font-medium">Name</th>
//                   <th className="py-3 px-6 font-medium">Email</th>
//                   <th className="py-3 px-6 w-28 font-medium">Role</th>
//                   <th className="py-3 px-6 w-40 text-right font-medium">Actions</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-[#EFEDE2]">
//                 {subordinates.map((s) => (
//                   <tr key={`${s.role}-${s.id}`} className="hover:bg-[#EFEDE2]/50 transition-colors">
//                     <td className="py-3.5 px-6 font-medium text-[#171A21]">{s.name || "—"}</td>
//                     <td className="py-3.5 px-6 pmp-mono text-[13px] text-[#5B5F6B]">{s.email}</td>
//                     <td className="py-3.5 px-6">
//                       <span className="pmp-mono text-[11px] uppercase tracking-wide text-[#5B5F6B] border border-[#E2DED2] rounded px-2 py-0.5">
//                         {s.role}
//                       </span>
//                     </td>
//                     <td className="py-3.5 px-6 text-right">
//                       <button
//                         onClick={() => openMatrix(s)}
//                         className="inline-flex items-center gap-1.5 rounded-md border border-[#171A21] px-3 py-1.5 text-xs font-medium text-[#171A21] hover:bg-[#171A21] hover:text-[#EFEDE2] transition-colors"
//                       >
//                         <KeyRound className="h-3.5 w-3.5" />
//                         Permissions
//                       </button>
//                     </td>
//                   </tr>
//                 ))}
//                 {subordinates.length === 0 && (
//                   <tr>
//                     <td colSpan={4} className="py-10 text-center text-[#B4B0A2]">
//                       No users to manage yet.
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           )}
//         </div>
//       </div>

//       <PermissionMatrix
//         open={matrixOpen}
//         onOpenChange={setMatrixOpen}
//         userId={matrixTarget?.id ?? null}
//         userLabel={matrixTarget?.name || matrixTarget?.email}
//         onSaved={load}
//       />
//     </div>
//   );
// }






































// src/pages/PermissionManagementPage.tsx
import { useEffect, useState, useCallback } from "react";
import { getUserRole } from "@/lib/auth";
import {
  getAllAdmins, getUsers, getAssignablePermissions,
} from "@/lib/store";
import { Admin, User, PermissionCatalogItem } from "@/lib/types";
import { toast } from "sonner";
import { KeyRound, ShieldCheck, ChevronRight, AlertTriangle } from "lucide-react";
import PermissionMatrix from "@/components/PermissionMatrix";

type Subordinate = {
  id: number;
  name?: string;
  email: string;
  role: string;
};

const TIERS = ["SUPER_ADMIN", "ADMIN", "WARDEN", "TENANT"] as const;
const TIER_LABEL: Record<(typeof TIERS)[number], string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  WARDEN: "Warden",
  TENANT: "Tenant",
};

export default function PermissionManagementPage() {
  const role = getUserRole();

  const [subordinates, setSubordinates] = useState<Subordinate[]>([]);
  const [rawUserCount, setRawUserCount] = useState<number | null>(null); // NEW: diagnostic
  const [loading, setLoading] = useState(false);
  const [assignable, setAssignable] = useState<PermissionCatalogItem[]>([]);

  const [matrixOpen, setMatrixOpen] = useState(false);
  const [matrixTarget, setMatrixTarget] = useState<Subordinate | null>(null);

  const subordinateRoleLabel =
    role === "SUPER_ADMIN" ? "Admins" : role === "ADMIN" ? "Wardens & Tenants" : "Tenants";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (role === "SUPER_ADMIN") {
        const res = await getAllAdmins(0, 100);
        setSubordinates(
          (res.content as Admin[]).map((a) => ({
            id: a.id, name: a.name, email: a.email, role: "ADMIN",
          }))
        );
      } else {
        const res = await getUsers(0, 100);
        setRawUserCount(res.content.length); // NEW: how many users the API returned at all
        const allowedRoles = role === "ADMIN" ? ["WARDEN", "TENANT"] : ["TENANT"];
        setSubordinates(
          (res.content as User[])
            .filter((u) => allowedRoles.includes(u.role))
            .map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }))
        );
      }
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    getAssignablePermissions()
      .then(setAssignable)
      .catch(() => toast.error("Failed to load your assignable permissions"));
  }, []);

  const grantedByMe = assignable.filter((p) => p.granted);

  const openMatrix = (s: Subordinate) => {
    setMatrixTarget(s);
    setMatrixOpen(true);
  };

  const currentTierIndex = TIERS.indexOf((role as (typeof TIERS)[number]) ?? "TENANT");

  // NEW: surfaces the exact "empty list but API returned data" case you're
  // hitting — GET /users came back non-empty, but everything got filtered
  // out client-side, which points at the backend not scoping/returning the
  // right rows rather than this page's own filter being wrong.
  const suspiciousEmpty =
    role !== "SUPER_ADMIN" &&
    !loading &&
    subordinates.length === 0 &&
    (rawUserCount ?? 0) > 0;

  return (
    <div className="min-h-full bg-[#EFEDE2] p-6 md:p-10">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
        .pmp-display { font-family: 'Space Grotesk', sans-serif; }
        .pmp-body { font-family: 'Inter', sans-serif; }
        .pmp-mono { font-family: 'JetBrains Mono', monospace; }
        .pmp-keytag {
          position: relative;
          clip-path: polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 50%);
        }
      `}</style>

      <div className="max-w-5xl mx-auto space-y-6 pmp-body">

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#171A21]">
            <ShieldCheck className="h-5 w-5 text-[#A9814A]" strokeWidth={2} />
          </div>
          <div>
            <h1 className="pmp-display text-[22px] font-semibold text-[#171A21] leading-tight">
              Permission &amp; Role Management
            </h1>
            <p className="text-sm text-[#5B5F6B]">
              {role === "SUPER_ADMIN" && "Full system access — grant any permission to Admins."}
              {role === "ADMIN" && "Grant Wardens and Tenants any permission you currently hold — never more."}
              {role === "WARDEN" && "Grant Tenants any permission you currently hold — never more."}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2DED2] bg-white/60 px-6 py-5">
          <p className="pmp-mono text-[11px] uppercase tracking-widest text-[#5B5F6B] mb-4">
            Access chain
          </p>
          <div className="flex items-center flex-wrap gap-y-3">
            {TIERS.map((tier, i) => {
              const isCurrent = i === currentTierIndex;
              const isGrantable = i > currentTierIndex;
              return (
                <div key={tier} className="flex items-center">
                  <div
                    className={[
                      "pmp-display flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold border",
                      isCurrent
                        ? "bg-[#171A21] border-[#171A21] text-[#EFEDE2]"
                        : isGrantable
                        ? "bg-transparent border-[#A9814A] text-[#171A21]"
                        : "bg-transparent border-[#E2DED2] text-[#B4B0A2]",
                    ].join(" ")}
                  >
                    {isCurrent && <span className="h-1.5 w-1.5 rounded-full bg-[#A9814A]" />}
                    {TIER_LABEL[tier]}
                    {isCurrent && (
                      <span className="pmp-mono text-[10px] font-normal text-[#A9814A]">YOU</span>
                    )}
                  </div>
                  {i < TIERS.length - 1 && (
                    <ChevronRight
                      className={[
                        "h-4 w-4 mx-1.5 shrink-0",
                        i >= currentTierIndex ? "text-[#A9814A]" : "text-[#D8D4C6]",
                      ].join(" ")}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[#E2DED2] bg-white/60 px-6 py-5">
          <p className="pmp-mono text-[11px] uppercase tracking-widest text-[#5B5F6B] mb-4">
            Permissions you can currently assign · {grantedByMe.length}
          </p>
          {grantedByMe.length === 0 ? (
            <p className="text-sm text-[#B4B0A2]">
              {role === "SUPER_ADMIN"
                ? "Full catalog (implicit)."
                : "None yet — ask the tier above you to grant some first."}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {grantedByMe.map((p) => (
                <div
                  key={p.name}
                  className="pmp-keytag flex items-center gap-1.5 bg-[#171A21] pl-4 pr-3 py-1.5"
                >
                  <span className="h-1 w-1 rounded-full bg-[#5C7A5E]" />
                  <span className="pmp-mono text-[12px] text-[#EFEDE2] whitespace-nowrap">
                    {p.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-[#E2DED2] bg-white overflow-hidden">
          <div className="border-b border-[#E2DED2] bg-[#171A21] px-6 py-3.5 flex items-center justify-between">
            <h2 className="pmp-display text-sm font-semibold text-[#EFEDE2]">
              {subordinateRoleLabel}
            </h2>
            <span className="pmp-mono text-xs text-[#A9814A]">{subordinates.length}</span>
          </div>

          {/* NEW: diagnostic banner — only fires when GET /users returned rows
              but none survived the role filter for this viewer. This is
              exactly the Aravind/Esther case: it tells you to look at the
              backend query, not this page. */}
          {suspiciousEmpty && (
            <div className="flex items-start gap-2.5 bg-amber-50 border-b border-amber-200 px-6 py-3">
              <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-800">
                The server returned {rawUserCount} user(s) but none matched the
                expected role(s) for this view. If tenants you know exist
                aren't showing up, check the branch-scoping query in
                <span className="pmp-mono"> UserServiceImpl.getAllUsers()</span> —
                this page only filters what the API sends back.
              </p>
            </div>
          )}

          {loading ? (
            <div className="p-10 text-center text-sm text-[#B4B0A2]">
              Loading users…
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2DED2] pmp-mono text-[11px] uppercase tracking-wider text-[#5B5F6B]">
                  <th className="py-3 px-6 font-medium">Name</th>
                  <th className="py-3 px-6 font-medium">Email</th>
                  <th className="py-3 px-6 w-28 font-medium">Role</th>
                  <th className="py-3 px-6 w-40 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEDE2]">
                {subordinates.map((s) => (
                  <tr key={`${s.role}-${s.id}`} className="hover:bg-[#EFEDE2]/50 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#171A21]">{s.name || "—"}</td>
                    <td className="py-3.5 px-6 pmp-mono text-[13px] text-[#5B5F6B]">{s.email}</td>
                    <td className="py-3.5 px-6">
                      <span className="pmp-mono text-[11px] uppercase tracking-wide text-[#5B5F6B] border border-[#E2DED2] rounded px-2 py-0.5">
                        {s.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => openMatrix(s)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#171A21] px-3 py-1.5 text-xs font-medium text-[#171A21] hover:bg-[#171A21] hover:text-[#EFEDE2] transition-colors"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Permissions
                      </button>
                    </td>
                  </tr>
                ))}
                {subordinates.length === 0 && !suspiciousEmpty && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-[#B4B0A2]">
                      No users to manage yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <PermissionMatrix
        open={matrixOpen}
        onOpenChange={setMatrixOpen}
        userId={matrixTarget?.id ?? null}
        userLabel={matrixTarget?.name || matrixTarget?.email}
        onSaved={load}
      />
    </div>
  );
}