// src/pages/PermissionManagementPage.tsx
import { useEffect, useState, useCallback } from "react";
import { getUserRole } from "@/lib/auth";
import {
  getAllAdmins, getUsers, getAssignablePermissions,
} from "@/lib/store";
import { Admin, User, PermissionCatalogItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { KeyRound, ShieldCheck } from "lucide-react";
import PermissionMatrix from "@/components/PermissionMatrix";

type Subordinate = {
  id: number;
  name?: string;
  email: string;
  role: string;
};

/**
 * One page serving three roles at once (which is all the same UI
 * really needs, since roles here are fixed and only *permissions* are
 * dynamic):
 *   - "Role Management"       — the hierarchy banner at the top shows
 *                                who this user can manage and what they
 *                                themselves are allowed to grant.
 *   - "Permission Management" — the assignable-permissions reference
 *                                list.
 *   - "Permission Assignment" — the subordinate table + PermissionMatrix
 *                                dialog, reused from components/.
 *
 * Visible to SUPER_ADMIN, ADMIN, and WARDEN (TENANT has nothing to
 * assign, so it never sees this page — see AppRouter.tsx / AppLayout.tsx).
 */
export default function PermissionManagementPage() {
  const role = getUserRole();

  const [subordinates, setSubordinates] = useState<Subordinate[]>([]);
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
        // ADMIN sees WARDEN + TENANT in their branch; WARDEN sees only TENANT.
        const res = await getUsers(0, 100);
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

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">

      {/* ── Hierarchy / "Role Management" banner ── */}
      <Card className="border-slate-200/80 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-slate-800">
            <ShieldCheck className="h-5 w-5 text-violet-500" />
            Permission &amp; Role Management
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {role === "SUPER_ADMIN" && "You have full system access and can grant any permission to Admins."}
            {role === "ADMIN" && "You can grant Wardens and Tenants any permission you currently hold — never more."}
            {role === "WARDEN" && "You can grant Tenants any permission you currently hold — never more."}
          </p>
        </CardHeader>
        <CardContent>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Permissions you can currently assign ({grantedByMe.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {grantedByMe.length === 0 && (
              <span className="text-sm text-slate-400">
                {role === "SUPER_ADMIN" ? "Full catalog (implicit)." : "None yet — ask the role above you to grant some first."}
              </span>
            )}
            {grantedByMe.map((p) => (
              <Badge key={p.name} variant="secondary" className="font-normal">
                {p.label}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Subordinate table / "Permission Assignment UI" entry point ── */}
      <Card className="border-slate-200/80 shadow-sm overflow-hidden">
        <CardHeader className="border-b bg-slate-50/50 px-6 py-4">
          <CardTitle className="text-base font-medium text-slate-800">
            {subordinateRoleLabel} ({subordinates.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-sm text-muted-foreground animate-pulse">
              Loading users...
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-6">Name</th>
                  <th className="py-3 px-6">Email</th>
                  <th className="py-3 px-6 w-28">Role</th>
                  <th className="py-3 px-6 w-40 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subordinates.map((s) => (
                  <tr key={`${s.role}-${s.id}`} className="hover:bg-slate-50/50">
                    <td className="py-3 px-6 font-medium text-slate-900">{s.name || "—"}</td>
                    <td className="py-3 px-6 text-slate-600">{s.email}</td>
                    <td className="py-3 px-6">
                      <Badge variant="outline">{s.role}</Badge>
                    </td>
                    <td className="py-3 px-6 text-right">
                      <Button size="sm" variant="outline" onClick={() => openMatrix(s)}>
                        <KeyRound className="h-3.5 w-3.5 mr-1.5" />
                        Permissions
                      </Button>
                    </td>
                  </tr>
                ))}
                {subordinates.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-400">
                      No users to manage yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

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