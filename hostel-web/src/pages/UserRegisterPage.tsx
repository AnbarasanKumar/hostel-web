import PermissionChecklist, { getPermissionModuleOrder } from "@/components/users/PermissionChecklist";
import { useEffect, useState, useMemo, useCallback } from "react";
import { useLocation } from "react-router-dom";
import {
  registerUser,
  getBranches,
  getUsers,
  updateUser,
  deleteUser,
  getPermissionCatalog,
  getUserPermissions,
  assignUserPermissions,
  getUserRole,
} from "@/lib/store";
import { Branch, User, RegisterUserRequest, PermissionCatalogItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Search, Plus, Pencil, Trash2, RefreshCw, ChevronLeft, ChevronRight,
} from "lucide-react";

/* ================= TYPES ================= */

interface UserForm {
  name: string;
  phone: string;
  email: string;
  role: string;
  branchId: string;
}

const EMPTY_FORM: UserForm = {
  name: "",
  phone: "",
  email: "",
  role: "",
  branchId: "",
};

/* Phone numbers everywhere in this file are stored/validated as
   exactly 10 digits, digits-only (no spaces, +91, dashes, etc). */
const PHONE_LENGTH = 10;
const sanitizePhoneInput = (raw: string) => raw.replace(/\D/g, "").slice(0, PHONE_LENGTH);
const isValidPhone = (phone: string) => /^\d{10}$/.test(phone);

/* ── Permissions the logged-in user holds (saved at login as the
      "permissions" key in session/local storage). ── */
const getMyPermissions = (): Set<string> => {
  try {
    const raw =
      sessionStorage.getItem("permissions") ?? localStorage.getItem("permissions");
    const arr = raw ? JSON.parse(raw) : [];
    return new Set<string>(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set<string>();
  }
};

/* Show only the permissions the logged-in user holds themselves.
   SUPER_ADMIN can assign everything, so the list is left untouched. */
const filterToMyPermissions = (list: PermissionCatalogItem[]) => {
  if (getUserRole()?.toUpperCase() === "SUPER_ADMIN") return list;
  const mine = getMyPermissions();
  return list.filter((c) => mine.has(c.name));
};

/* ── Compact page-number sequence, e.g. [1,2,3,'…',9,10] ── */
const getPageNumbers = (current: number, total: number): (number | "ellipsis")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | "ellipsis")[] = [1];

  if (current > 3) pages.push("ellipsis");

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);

  if (current < total - 2) pages.push("ellipsis");

  pages.push(total);
  return pages;
};

const COLORS = [
  { color: '#8b5cf6', bg: '#f3e8ff' },
  { color: '#3b82f6', bg: '#eff6ff' },
  { color: '#22c55e', bg: '#dcfce7' },
  { color: '#f97316', bg: '#ffedd5' },
  { color: '#ec4899', bg: '#fce7f3' },
  { color: '#64748b', bg: '#f1f5f9' },
  { color: '#14b8a6', bg: '#ccfbf1' },
];

const getInitials = (name?: string) => name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

const groupByModule = (list: PermissionCatalogItem[]) => {
  const map: Record<string, PermissionCatalogItem[]> = {};
  list.forEach(item => { (map[item.module] ||= []).push(item); });
  return Object.entries(map).sort(
    (a, b) => getPermissionModuleOrder(a[0]) - getPermissionModuleOrder(b[0])
  );
};

/* ================= COMPONENT ================= */

const UserRegisterPage = () => {
  const location = useLocation();

  /* ================= STATE ================= */

  const [branches,   setBranches]   = useState<Branch[]>([]);
  const [users,      setUsers]      = useState<User[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [form,       setForm]       = useState<UserForm>(EMPTY_FORM);
  const [editUser,   setEditUser]   = useState<User | null>(null);
  const [addOpen,    setAddOpen]    = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [page,       setPage]       = useState(0);
  const [pageSize]   = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  // ── Permissions — Create dialog ─────────────────────────────────────────
  const [permCatalog, setPermCatalog]     = useState<PermissionCatalogItem[]>([]);
  const [permLoading, setPermLoading]     = useState(false);
  const [selectedPerms, setSelectedPerms] = useState<Set<string>>(new Set());

  // ── Permissions — Edit dialog ───────────────────────────────────────────
  const [editPermCatalog, setEditPermCatalog]     = useState<PermissionCatalogItem[]>([]);
  const [editPermLoading, setEditPermLoading]     = useState(false);
  const [editSelectedPerms, setEditSelectedPerms] = useState<Set<string>>(new Set());

  /* ================= LOAD DATA ================= */

  const loadBranches = useCallback(async () => {
    try {
      const first = await getBranches(0, 10);
      const total = first.totalElements ?? first.content.length;

      if (total <= first.content.length) {
        setBranches(first.content);
      } else {
        const all = await getBranches(0, total);
        setBranches(all.content);
      }
    } catch {
      toast.error("Failed to load branches");
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getUsers(page, pageSize);
      setUsers(result.content);
      setTotalCount(result.totalElements);
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    loadBranches();
    loadUsers();
  }, [loadBranches, loadUsers]);

  /* ── INCOMING NAVIGATION STATE ————————————————————————————
     TenantsPage redirects here right after a tenant is checked in
     without an inline login (no email was given at check-in), passing
     { openAddUser, prefill: { name, phone, email, branchId }, role }
     via router state. Pre-fill the Create User form with what was
     already collected and pop the Add dialog open.
     ── */
  useEffect(() => {
    const navState = location.state as
      {
        openAddUser?: boolean;
        prefill?: { name?: string; phone?: string; email?: string; branchId?: number | string };
        role?: string;
      } | null;
    if (!navState?.openAddUser) return;

    const p = navState.prefill ?? {};
    setForm({
      name:     p.name ?? "",
      phone:    sanitizePhoneInput(p.phone ?? ""),
      email:    p.email ?? "",
      role:     navState.role ?? "TENANT",
      branchId: p.branchId != null ? String(p.branchId) : "",
    });
    setAddOpen(true);

    // Clear the navigation state after consuming it so a refresh or
    // back/forward navigation doesn't keep re-opening the dialog.
    window.history.replaceState({}, document.title);
  }, [location.state]);

  /* ================= PERMISSIONS — CREATE DIALOG ================= */

  // Loads the catalog once a role is picked, then keeps ONLY the
  // permissions the logged-in user holds themselves.
  useEffect(() => {
    if (!addOpen || !form.role) {
      setPermCatalog([]);
      setSelectedPerms(new Set());
      return;
    }
    let cancelled = false;
    setPermLoading(true);
    getPermissionCatalog()
      .then(list => {
        if (cancelled) return;
        setPermCatalog(filterToMyPermissions(list));
        setSelectedPerms(new Set());
      })
      .catch(() => { if (!cancelled) toast.error("Failed to load permissions"); })
      .finally(() => { if (!cancelled) setPermLoading(false); });
    return () => { cancelled = true; };
  }, [addOpen, form.role]);

  const toggleCreatePerm = (name: string) => {
    setSelectedPerms(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  };

  const groupedCreateCatalog = useMemo(() => groupByModule(permCatalog), [permCatalog]);

  /* ================= PERMISSIONS — EDIT DIALOG ================= */

  // Loads the target user's real granted permissions from
  // GET /permissions/user/{id}, shown only for what the logged-in user holds.
  // Hidden permissions the target already has are preserved by the backend.
  useEffect(() => {
    if (!editOpen || !editUser) {
      setEditPermCatalog([]);
      setEditSelectedPerms(new Set());
      return;
    }
    let cancelled = false;
    setEditPermLoading(true);
    getUserPermissions(editUser.id)
      .then(res => {
        if (cancelled) return;
        const visible = filterToMyPermissions(res.catalog);
        setEditPermCatalog(visible);
        setEditSelectedPerms(new Set(visible.filter(c => c.granted).map(c => c.name)));
      })
      .catch(() => { if (!cancelled) toast.error("Failed to load permissions"); })
      .finally(() => { if (!cancelled) setEditPermLoading(false); });
    return () => { cancelled = true; };
  }, [editOpen, editUser?.id]);

  const toggleEditPerm = (name: string) => {
    setEditSelectedPerms(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  };

  const groupedEditCatalog = useMemo(() => groupByModule(editPermCatalog), [editPermCatalog]);

  /* ================= FORM HELPERS ================= */

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "phone") {
      setForm(prev => ({ ...prev, phone: sanitizePhoneInput(value) }));
      return;
    }
    setForm(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleEditChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditUser(prev => {
      if (!prev) return prev;
      if (name === "phone") return { ...prev, phone: sanitizePhoneInput(value) };
      return { ...prev, [name]: value };
    });
  }, []);

  /* ================= CRUD ================= */

  const handleAddSubmit = async () => {
    if (!form.email) {
      toast.error("Email required");
      return;
    }
    if (form.phone && !isValidPhone(form.phone)) {
      toast.error(`Phone number must be exactly ${PHONE_LENGTH} digits`);
      return;
    }
    if (!form.role) {
      toast.error("Role required");
      return;
    }
    if (!form.branchId) {
      toast.error("Branch required");
      return;
    }
    try {
      setLoading(true);
      const payload: RegisterUserRequest = {
        name:     form.name,
        phone:    form.phone,
        email:    form.email,
        role:     form.role as "WARDEN" | "TENANT",
        branchId: Number(form.branchId),
      };
      const created = await registerUser(payload);

      // registerUser's response doesn't reliably expose `.id`, so try the
      // common shapes first, then fall back to looking the user up by email.
      let newUserId: number | undefined =
        (created as any)?.id ??
        (created as any)?.userId ??
        (created as any)?.user?.id;

      if (!newUserId) {
        try {
          const lookup = await getUsers(0, 50);
          const match = (lookup.content as User[]).find(
            (u) => u.email?.toLowerCase() === form.email.toLowerCase()
          );
          newUserId = match?.id;
        } catch {
          // fall through — handled by the missing-id branch below
        }
      }

      if (selectedPerms.size > 0) {
        if (newUserId) {
          try {
            await assignUserPermissions(newUserId, Array.from(selectedPerms));
          } catch (permErr: any) {
            toast.error(
              permErr?.response?.data?.message ||
              "User created, but assigning permissions failed. Edit the user to try again."
            );
          }
        } else {
          toast.error(
            "User created, but couldn't resolve the new user's ID to assign permissions. Edit the user to assign them."
          );
        }
      }

      toast.success("User created — login credentials emailed");
      setForm(EMPTY_FORM);
      setSelectedPerms(new Set());
      setAddOpen(false);
      loadUsers();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Create failed");
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!editUser) return;
    if (!editUser.role) {
      toast.error("Role required");
      return;
    }
    if (editUser.phone && !isValidPhone(editUser.phone)) {
      toast.error(`Phone number must be exactly ${PHONE_LENGTH} digits`);
      return;
    }
    try {
      setLoading(true);
      const payload: RegisterUserRequest = {
        name:     editUser.name ?? "",
        phone:    editUser.phone ?? "",
        email:    editUser.email,
        password: editUser.password || undefined,
        role:     editUser.role as "WARDEN" | "TENANT",
        branchId: Number(editUser.branchId) || Number((editUser as any).branch?.id) || null,
      };
      await updateUser(editUser.id, payload);

      try {
        await assignUserPermissions(editUser.id, Array.from(editSelectedPerms));
      } catch {
        toast.error("User updated, but saving permissions failed.");
      }

      toast.success("User updated");
      setEditOpen(false);
      setEditUser(null);
      loadUsers();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Update failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = useCallback(async (id: number) => {
    try {
      await deleteUser(id);
      toast.success("User deleted");
      loadUsers();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Delete failed");
    }
  }, [loadUsers]);

  const openEditDialog = useCallback((user: User) => {
    setEditUser({ ...user, phone: sanitizePhoneInput(user.phone ?? "") });
    setEditOpen(true);
  }, []);

  /* ================= PERMISSION CHECKLIST (shared markup) ================= */

  /* ================= DERIVED ================= */

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const pageNumbers = useMemo(
    () => getPageNumbers(page + 1, totalPages),
    [page, totalPages],
  );

  // Contrast-safe badge colors (WCAG AA).
  const roleBadgeColor = (role?: string) => {
    if (role === "WARDEN") return { color: '#1d4ed8', bg: '#eff6ff' };
    return { color: '#166534', bg: '#dcfce7' }; // TENANT / other
  };

  /* ================= UI ================= */

  return (
    <div className="min-h-full bg-[#fcfcfc] text-gray-900 font-sans pb-10">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .usr-wrap { font-family: 'Inter', sans-serif; padding: 20px 16px; max-width: 1500px; margin: 0 auto; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }

        .usr-main-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; flex-wrap: wrap; gap: 10px; }
        .usr-main-title { font-size: 16px; font-weight: 700; color: #0f172a; }

        .usr-controls { display: flex; align-items: center; gap: 10px; }
        .usr-btn-outline { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0 14px; height: 34px; font-size: 12.5px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; transition: all 0.2s; }
        .usr-btn-outline:hover { background: #f8fafc; }
        .usr-btn-primary { display: flex; align-items: center; gap: 6px; background: #5200FF; border: none; border-radius: 10px; padding: 0 14px; height: 34px; font-size: 12.5px; font-weight: 600; color: #fff; cursor: pointer; transition: background 0.2s; }
        .usr-btn-primary:hover { background: #4200cc; }

        .usr-filters-row { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
        .usr-search { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0 12px; height: 34px; background: #fff; width: 240px; }
        .usr-search input { border: none; outline: none; width: 100%; font-size: 12.5px; background: transparent; }

        .usr-filter-btn { display: flex; align-items: center; justify-content: space-between; gap: 8px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0 14px; height: 34px; font-size: 12.5px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; min-width: 140px; }
        .usr-clear-btn { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 500; color: #64748b; cursor: pointer; background: transparent; border: none; padding: 6px 10px; }

        .usr-table-container { background: #fff; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: 0 1px 3px rgba(0,0,0,0.02); overflow: hidden; }
        .usr-table { width: 100%; border-collapse: collapse; min-width: 0; }
        .usr-table th { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; padding: 10px 12px; text-align: left; border-bottom: 1px solid #f1f5f9; background: #fafafa; letter-spacing: 0.4px; white-space: nowrap; }
        .usr-table td { padding: 10px 12px; border-bottom: 1px solid #f8fafc; vertical-align: middle; }
        .usr-table th:first-child, .usr-table td:first-child { padding-left: 20px; }
        .usr-table th:last-child,  .usr-table td:last-child  { padding-right: 20px; }
        .usr-table tr:last-child td { border-bottom: none; }
        .usr-table tr:hover { background: #fdfcff; }

        .usr-avatar { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }
        .usr-name { font-size: 13px; font-weight: 600; color: #0f172a; }
        .usr-phone { font-size: 11px; color: #64748b; margin-top: 2px; }
        .usr-email { font-size: 12.5px; color: #475569; font-weight: 500; overflow-wrap: anywhere; }

        .usr-role-badge { display: inline-flex; align-items: center; justify-content: center; padding: 3px 10px; border-radius: 6px; font-size: 10.5px; font-weight: 600; }

        .usr-branch-name { font-size: 12.5px; font-weight: 600; color: #0f172a; white-space: nowrap; }
        .usr-branch-loc { font-size: 11px; color: #64748b; margin-top: 2px; }

        .usr-status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px; border-radius: 20px; font-size: 10.5px; font-weight: 600; }
        .usr-status-badge.active { color: #16a34a; background: #f0fdf4; border: 1px solid #bbf7d0; }
        .usr-status-badge.inactive { color: #ef4444; background: #fef2f2; border: 1px solid #fecaca; }
        .usr-status-badge.pending { color: #f97316; background: #fff7ed; border: 1px solid #fed7aa; }

        .usr-date { font-size: 12px; font-weight: 600; color: #0f172a; }
        .usr-time { font-size: 11px; color: #64748b; margin-top: 2px; }

        .usr-action-btn { width: 28px; height: 28px; border-radius: 8px; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; justify-content: center; color: #64748b; background: #fff; cursor: pointer; transition: all 0.2s; }
        .usr-action-btn:hover { background: #f8fafc; color: #0f172a; }
        .usr-action-btn svg { flex-shrink: 0; }

        .usr-pagination { display: flex; align-items: center; justify-content: space-between; padding: 10px 20px; border-top: 1px solid #f1f5f9; background: #fff; flex-wrap: wrap; gap: 8px; }
        .usr-page-info { font-size: 12px; color: #64748b; }
        .usr-page-controls { display: flex; align-items: center; gap: 6px; }
        .usr-page-btn { min-width: 28px; height: 28px; border-radius: 8px; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; justify-content: center; font-size: 12.5px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; }
        .usr-page-btn:hover:not(:disabled) { background: #f8fafc; }
        .usr-page-btn.active { background: #5200FF; color: #fff; border-color: #5200FF; }
        .usr-page-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .usr-page-ellipsis { min-width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; font-size: 12.5px; color: #64748b; }

        .usr-footer-info { display: flex; align-items: center; gap: 8px; padding: 16px 20px; background: #f8fafc; border-radius: 12px; font-size: 13px; color: #5200FF; margin-top: 24px; font-weight: 500; }

        @media (max-width: 767px) {
          .usr-wrap { padding: 14px 10px 24px; }
          .usr-table { min-width: 720px; }
          .usr-table th:first-child, .usr-table td:first-child { padding-left: 14px; }
          .usr-table th:last-child,  .usr-table td:last-child  { padding-right: 14px; }
        }
      `}</style>

      <div className="usr-wrap">

        {/* Main Content Header */}
        <div className="usr-main-header">
          <div className="usr-main-title">All Registered Users</div>

          <div className="usr-controls">
            <Dialog
              open={addOpen}
              onOpenChange={(v) => {
                setAddOpen(v);
                if (!v) { setForm(EMPTY_FORM); setSelectedPerms(new Set()); }
              }}
            >
              <DialogTrigger asChild>
                <button className="usr-btn-primary">
                  <Plus size={15} className="shrink-0" aria-hidden="true" /> Add New User
                </button>
              </DialogTrigger>
              {/* Rounding/clipping lives on the outer wrapper; the inner div scrolls. */}
              <DialogContent className="mobile-form-dialog sm:max-w-xl md:max-w-3xl rounded-2xl overflow-hidden p-0 max-h-[85vh] flex flex-col">
                <div className="px-6 pt-6">
                  <DialogHeader>
                    <DialogTitle>Create User</DialogTitle>
                    <DialogDescription>Add a new user and assign branch access. A password is generated automatically and emailed to them.</DialogDescription>
                  </DialogHeader>
                </div>

                <div className="overflow-y-auto px-6 pb-2 flex-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <Input name="name" aria-label="Full name" placeholder="Full Name" value={form.name} onChange={handleChange} className="rounded-xl" />
                    <Input
                      name="phone"
                      aria-label="Phone number"
                      placeholder="Phone Number (10 digits)"
                      value={form.phone}
                      onChange={handleChange}
                      inputMode="numeric"
                      type="tel"
                      maxLength={PHONE_LENGTH}
                      className="rounded-xl"
                      onPaste={(e) => {
                        e.preventDefault();
                        const pasted = e.clipboardData.getData("text");
                        setForm(prev => ({ ...prev, phone: sanitizePhoneInput(prev.phone + pasted) }));
                      }}
                    />
                    <Input name="email" aria-label="Email" placeholder="Email" value={form.email} onChange={handleChange} className="rounded-xl" />
                    <select name="role" aria-label="Role" value={form.role} onChange={handleChange} className="border p-2 rounded-xl w-full text-sm">
                      <option value="">Select Role</option>
                      <option value="WARDEN">WARDEN</option>
                      <option value="TENANT">TENANT</option>
                    </select>
                    {form.role && (
                      <select name="branchId" aria-label="Branch" value={form.branchId} onChange={handleChange} className="border p-2 rounded-xl w-full text-sm">
                        <option value="">Select Branch</option>
                        {branches.map(b => <option key={b.id} value={b.id}>{b.unitName}</option>)}
                      </select>
                    )}
                  </div>
                  {form.email && (
                    <p className="text-xs text-muted-foreground mt-2">
                      A password will be generated automatically and emailed to <span className="font-medium">{form.email}</span>.
                    </p>
                  )}

                  {form.role && (
                    <div className="mt-3">
                      <PermissionChecklist grouped={groupedCreateCatalog} isLoading={permLoading} selected={selectedPerms} onToggle={toggleCreatePerm} onSelectAll={() => setSelectedPerms(new Set(permCatalog.map(c => c.name)))} onClearAll={() => setSelectedPerms(new Set())} />
                    </div>
                  )}
                </div>

                <div className="px-6 pb-6 pt-2 border-t">
                  <DialogFooter>
                    <DialogClose asChild><Button variant="outline" className="rounded-xl">Cancel</Button></DialogClose>
                    <Button disabled={loading} onClick={handleAddSubmit} className="bg-[#5200FF] hover:bg-[#4200cc] rounded-xl">
                      {loading ? "Saving..." : "Create"}
                    </Button>
                  </DialogFooter>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters */}
        <div className="usr-filters-row">
          <div className="usr-search">
            <Search size={15} color="#94a3b8" className="shrink-0" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search users"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="usr-clear-btn" onClick={() => setSearchTerm("")}>
            <RefreshCw size={14} className="shrink-0" aria-hidden="true" /> Clear Filters
          </button>
        </div>

        {/* Table */}
        <div className="usr-table-container">
          <div className="overflow-x-auto">
            <table className="usr-table">
              <thead>
                <tr>
                  <th>USER</th>
                  <th>EMAIL</th>
                  <th>ROLE</th>
                  <th>BRANCH</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-600">Loading users...</td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-600">No users found.</td>
                  </tr>
                ) : (
                  filteredUsers.map((user, idx) => {
                    const avatarColor = COLORS[idx % COLORS.length];
                    const roleColor = roleBadgeColor(user.role);

                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="usr-avatar" style={{ background: avatarColor.bg, color: avatarColor.color }} aria-hidden="true">
                              {getInitials(user.name)}
                            </div>
                            <div>
                              <div className="usr-name">{user.name || "Unknown"}</div>
                              <div className="usr-phone">{user.phone || "No phone"}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="usr-email">{user.email}</div>
                        </td>
                        <td>
                          <div className="usr-role-badge" style={{ background: roleColor.bg, color: roleColor.color }}>
                            {user.role}
                          </div>
                        </td>
                        <td>
                          <div className="usr-branch-name">{user.unitName ?? (user as any).branch?.unitName ?? "-"}</div>
                        </td>
                        <td>
                          <div className="usr-status-badge active">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500" aria-hidden="true"></div>
                            Active
                          </div>
                        </td>
                        <td>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              className="usr-action-btn"
                              onClick={() => openEditDialog(user)}
                              title="Edit"
                              aria-label={`Edit ${user.email}`}
                            >
                              <Pencil size={14} className="shrink-0" aria-hidden="true" />
                            </button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <button type="button" className="usr-action-btn" title="Delete" aria-label={`Delete ${user.email}`}>
                                  <Trash2 size={14} color="#ef4444" className="shrink-0" aria-hidden="true" />
                                </button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="mobile-form-dialog rounded-2xl">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete {user.email}?</AlertDialogTitle>
                                  <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(user.id)} className="bg-red-600 hover:bg-red-700 rounded-xl">Delete</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="usr-pagination">
            <div className="usr-page-info">
              Showing {users.length === 0 ? 0 : page * pageSize + 1} to {Math.min((page + 1) * pageSize, totalCount)} of {totalCount} users
            </div>
            <nav aria-label="Pagination" className="usr-page-controls">
              <button
                type="button"
                className="usr-page-btn"
                aria-label="Previous page"
                disabled={page === 0}
                onClick={() => setPage(p => p - 1)}
              >
                <ChevronLeft size={15} className="shrink-0" aria-hidden="true" />
              </button>

              {pageNumbers.map((p, idx) =>
                p === "ellipsis" ? (
                  <span key={`ellipsis-${idx}`} className="usr-page-ellipsis" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button
                    type="button"
                    key={p}
                    aria-label={`Page ${p}`}
                    aria-current={p === page + 1 ? "page" : undefined}
                    className={`usr-page-btn ${p === page + 1 ? "active" : ""}`}
                    onClick={() => setPage(p - 1)}
                  >
                    {p}
                  </button>
                )
              )}

              <button
                type="button"
                className="usr-page-btn"
                aria-label="Next page"
                disabled={(page + 1) * pageSize >= totalCount}
                onClick={() => setPage(p => p + 1)}
              >
                <ChevronRight size={15} className="shrink-0" aria-hidden="true" />
              </button>
            </nav>
          </div>
        </div>

        {/* EDIT DIALOG */}
        <Dialog
          open={editOpen}
          onOpenChange={(v) => {
            setEditOpen(v);
            if (!v) { setEditUser(null); setEditSelectedPerms(new Set()); }
          }}
        >
          <DialogContent className="mobile-form-dialog sm:max-w-xl md:max-w-3xl rounded-2xl overflow-hidden p-0 max-h-[85vh] flex flex-col">
            <div className="px-6 pt-6">
              <DialogHeader>
                <DialogTitle>Edit User</DialogTitle>
                <DialogDescription>Update user details.</DialogDescription>
              </DialogHeader>
            </div>

            {editUser && (
              <div className="overflow-y-auto px-6 pb-2 flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <Input name="name" aria-label="Full name" placeholder="Full Name" value={editUser.name || ""} onChange={handleEditChange} className="rounded-xl" />
                  <Input
                    name="phone"
                    aria-label="Phone number"
                    placeholder="Phone Number (10 digits)"
                    value={editUser.phone || ""}
                    onChange={handleEditChange}
                    inputMode="numeric"
                    type="tel"
                    maxLength={PHONE_LENGTH}
                    className="rounded-xl"
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasted = e.clipboardData.getData("text");
                      setEditUser(prev => prev ? { ...prev, phone: sanitizePhoneInput((prev.phone || "") + pasted) } : prev);
                    }}
                  />
                  <Input name="email" aria-label="Email" placeholder="Email" value={editUser.email} onChange={handleEditChange} className="rounded-xl" />
                  <Input name="password" type="password" aria-label="New password" autoComplete="new-password" placeholder="New password (leave blank to keep)" onChange={handleEditChange} className="rounded-xl" />
                  <select name="role" aria-label="Role" value={editUser.role} onChange={handleEditChange} className="border p-2 rounded-xl w-full text-sm">
                    <option value="">Select Role</option>
                    <option value="WARDEN">WARDEN</option>
                    <option value="TENANT">TENANT</option>
                  </select>
                  {editUser.role && (
                    <select name="branchId" aria-label="Branch" value={editUser.branchId ?? (editUser as any).branch?.id ?? ""} onChange={handleEditChange} className="border p-2 rounded-xl w-full text-sm">
                      <option value="">Select Branch</option>
                      {branches.map(b => <option key={b.id} value={b.id}>{b.unitName}</option>)}
                    </select>
                  )}
                </div>

                {editUser.role && (
                  <div className="mt-3">
                    <PermissionChecklist grouped={groupedEditCatalog} isLoading={editPermLoading} selected={editSelectedPerms} onToggle={toggleEditPerm} onSelectAll={() => setEditSelectedPerms(new Set(editPermCatalog.map(c => c.name)))} onClearAll={() => setEditSelectedPerms(new Set())} />
                  </div>
                )}
              </div>
            )}

            <div className="px-6 pb-6 pt-2 border-t">
              <DialogFooter>
                <Button variant="outline" className="rounded-xl" onClick={() => setEditOpen(false)}>Cancel</Button>
                <Button disabled={loading} onClick={handleEditSubmit} className="bg-[#5200FF] hover:bg-[#4200cc] rounded-xl">
                  {loading ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default UserRegisterPage;