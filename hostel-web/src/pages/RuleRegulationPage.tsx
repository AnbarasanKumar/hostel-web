import {
  useEffect,
  useMemo,
  useState,
  useRef,
  useCallback,
} from "react";

import api from "@/lib/api";
import {
  createRuleRegulation,
  updateRuleRegulation,
  deleteRuleRegulation,
  getUserRole,
  getBranches,
} from "@/lib/store";

import { RuleRegulation, RuleRegulationRequest, Branch } from "@/lib/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
import { Plus, Pencil, Trash2, BookOpenCheck, Eye, EyeOff } from "lucide-react";

import { AgGridReact } from "ag-grid-react";
import type { ColDef, IGetRowsParams } from "ag-grid-community";

/* ===============================================================
   GENERIC HELPER — fetch every page of any paginated store fn.
   (used only for branches, which are small and needed in full for
   the create/edit dropdowns — mirrors RoomsPage's fetchAllPages)
=============================================================== */
async function fetchAllPages<T>(
  fetchFn: (page: number, size: number) => Promise<any>,
  pageSize = 10
): Promise<T[]> {
  const first = await fetchFn(0, pageSize);

  const firstContent: T[] = first?.content ?? first ?? [];
  const total: number = first?.totalElements ?? firstContent.length;

  if (total <= pageSize) return firstContent;

  const totalPages = Math.ceil(total / pageSize);

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      fetchFn(i + 1, pageSize).then((r: any) => r?.content ?? r ?? [])
    )
  );

  return [...firstContent, ...rest.flat()];
}

/* ================= HELPERS ================= */

function formatDate(raw?: string | null): string {
  if (!raw) return "";
  try {
    return new Date(raw).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return raw;
  }
}

const BROADCAST_VALUE = "all";

/* ================= COMPONENT =================
   RBAC — enforced again here for UI visibility (the backend is the source
   of truth via @PreAuthorize; this just hides controls the user can't use):
     ADMIN (+ SUPER_ADMIN) -> Create, Edit, Delete, View (incl. drafts)
     WARDEN                -> View only (published rules only)
     TENANT                -> View only (published rules only)

   PAGINATION — server-side via AG Grid's infinite row model + datasource,
   same pattern as RoomsPage.tsx. AG Grid drives page/size itself and
   renders its own native pagination footer; we just answer getRows()
   with a page of data + the total count from the backend Page<> response.
*/

const RuleRegulationPage = () => {
  /* ================= STATE ================= */

  const [branches, setBranches] = useState<Branch[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  // Snapshot of the currently-loaded page, kept only for the stat cards
  // below (Published/Drafts on this page) — the grid itself doesn't need
  // this, AG Grid holds its own row cache internally.
  const [currentPageRules, setCurrentPageRules] = useState<RuleRegulation[]>([]);

  const [supporting, setSupporting] = useState<"idle" | "loading" | "done">("idle");
  const [loading, setLoading] = useState(false);

  // Add dialog
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<RuleRegulationRequest>({
    title: "",
    description: "",
    category: "",
    published: true,
    createdBy: "Admin",
    branchId: undefined,
  });

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editRule, setEditRule] = useState<RuleRegulation | null>(null);

  const gridRef = useRef<AgGridReact>(null);

  const role = getUserRole()?.toUpperCase();
  const isSuperAdmin = role === "SUPER_ADMIN";
  // Only Admin (and Super Admin) can Create / Edit / Delete. Warden and
  // Tenant are strictly view-only, per the permission matrix.
  const canManage = role === "ADMIN" || role === "SUPER_ADMIN";

  /* ================= RESET HELPERS ================= */

  const defaultBranchId = (): number | undefined =>
    !isSuperAdmin && branches.length > 0 ? branches[0].id : undefined;

  const resetCreateForm = () => {
    setForm({
      title: "",
      description: "",
      category: "",
      published: true,
      createdBy: "Admin",
      branchId: defaultBranchId(),
    });
  };

  const closeCreateDialog = () => {
    setAddOpen(false);
    resetCreateForm();
  };

  const closeEditDialog = () => {
    setEditOpen(false);
    setEditRule(null);
  };

  /* ================= LOAD SUPPORTING DATA (branches) ================= */

  const loadSupportingData = useCallback(async () => {
    if (supporting !== "idle" || !canManage) return;
    setSupporting("loading");
    try {
      const branchesData = await fetchAllPages<Branch>(getBranches);
      setBranches(branchesData);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load branches");
    } finally {
      setSupporting("done");
    }
  }, [canManage, supporting]);

  useEffect(() => {
    loadSupportingData();
  }, [loadSupportingData]);

  useEffect(() => {
    if (!isSuperAdmin && branches.length > 0 && form.branchId === undefined) {
      setForm((f) => ({ ...f, branchId: branches[0].id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branches, isSuperAdmin]);

  /* ================= REFRESH GRID ================= */

  const refreshGrid = useCallback(() => {
    gridRef.current?.api?.refreshInfiniteCache();
  }, []);

  /* ================= DATASOURCE ================= */

  const datasource = useMemo(
    () => ({
      getRows: async (params: IGetRowsParams) => {
        const pageSize = 10;
        const page = Math.floor(params.startRow / pageSize);

        try {
          const res = await api.get(`/rules-regulations`, {
            params: { page, size: pageSize },
          });

          const content: RuleRegulation[] =
            res.data?.data?.content ?? res.data?.content ?? [];
          const totalElements: number =
            res.data?.data?.totalElements ?? res.data?.totalElements ?? 0;

          setTotalCount(totalElements);
          setCurrentPageRules(content);
          params.successCallback(content, totalElements);
        } catch (err) {
          console.error(err);
          params.failCallback();
          toast.error("Failed to load rules and regulations");
        }
      },
    }),
    []
  );

  /* ================= CRUD (ADMIN only — buttons are hidden for
     Warden/Tenant, and the backend rejects these calls regardless) ======= */

  const handleCreate = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      toast.error("Title and description are required");
      return;
    }

    if (!isSuperAdmin && !form.branchId) {
      toast.error("Please select a branch");
      return;
    }

    try {
      setLoading(true);
      await createRuleRegulation(form);
      toast.success("Rule/Regulation created");
      closeCreateDialog();
      refreshGrid();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Create failed");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!editRule) return;

    if (!editRule.title?.trim() || !editRule.description?.trim()) {
      toast.error("Title and description are required");
      return;
    }

    if (!isSuperAdmin && !editRule.branchId) {
      toast.error("Please select a branch");
      return;
    }

    try {
      setLoading(true);
      await updateRuleRegulation(editRule.id, {
        title: editRule.title,
        description: editRule.description,
        category: editRule.category,
        published: editRule.published,
        createdBy: editRule.createdBy,
        branchId: editRule.branchId ?? undefined,
      } as RuleRegulationRequest);

      toast.success("Rule/Regulation updated");
      closeEditDialog();
      refreshGrid();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Update failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = useCallback(
    async (id: number) => {
      try {
        await deleteRuleRegulation(id);
        toast.success("Rule/Regulation deleted");
        refreshGrid();
      } catch (e: any) {
        toast.error(e?.response?.data?.message ?? "Delete failed");
      }
    },
    [refreshGrid]
  );

  const openEditDialog = useCallback((rule: RuleRegulation) => {
    setEditRule({ ...rule });
    setEditOpen(true);
  }, []);

  /* ================= GRID (Admin/Super Admin) ================= */

  const columnDefs: ColDef<RuleRegulation>[] = useMemo(
    () => [
      { headerName: "Title", field: "title", filter: true },
      { headerName: "Category", field: "category", filter: true, valueFormatter: (p) => p.value ?? "—" },
      { headerName: "Description", field: "description", filter: true, flex: 2 },
      {
        headerName: "Branch",
        field: "branchName",
        filter: true,
        valueFormatter: (params) => params.value ?? "All Branches",
      },
      ...(canManage
        ? [
            {
              headerName: "Status",
              field: "published",
              filter: true,
              cellRenderer: (params: { data: RuleRegulation }) => {
                if (!params.data) return null;
                return (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium ${
                      params.data.published
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {params.data.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {params.data.published ? "Published" : "Draft"}
                  </span>
                );
              },
            },
          ]
        : []),
      {
        headerName: "Created By",
        field: "createdBy",
        filter: true,
      },
      {
        headerName: "Created At",
        field: "createdAt",
        filter: true,
        valueFormatter: (params) => formatDate(params.value),
      },

      ...(canManage
        ? [
            {
              headerName: "Actions",
              sortable: false,
              filter: false,
              cellRenderer: (params: { data: RuleRegulation }) => {
                if (!params.data) return null;
                return (
                  <div className="flex items-center justify-center gap-2 h-full">
                    {/* EDIT — Admin only */}
                    <Button
                      size="icon"
                      className="h-9 w-9 rounded-xl bg-blue-500 hover:bg-blue-600 text-white"
                      title="Edit rule"
                      onClick={() => openEditDialog(params.data)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>

                    {/* DELETE — Admin only */}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          className="h-9 w-9 rounded-xl bg-red-500 hover:bg-red-600 text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>

                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete "{params.data.title}"?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>

                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={async (e) => {
                              e.preventDefault();
                              await handleDelete(params.data.id);
                            }}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                );
              },
            },
          ]
        : []),
    ],
    [canManage, handleDelete, openEditDialog]
  );

  const defaultColDef = useMemo(
    () => ({
      sortable: true,
      resizable: true,
      flex: 1,
    }),
    []
  );

  /* ================= UI ================= */

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Rules &amp; Regulations
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            {canManage
              ? "Create and manage hostel rules and regulations"
              : "View hostel rules and regulations"}
          </p>
        </div>

        {/* Create button — Admin (+ Super Admin) only */}
        {canManage && (
          <Dialog
            open={addOpen}
            onOpenChange={(open) => {
              setAddOpen(open);
              if (!open) resetCreateForm();
            }}
          >
            <DialogTrigger asChild>
              <Button className="h-11 rounded-xl px-5 bg-blue-600 hover:bg-blue-700 shadow-md">
                <Plus className="h-4 w-4 mr-2" />
                Add Rule
              </Button>
            </DialogTrigger>

            <DialogContent className="rounded-3xl max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-2xl">Create Rule / Regulation</DialogTitle>
                <DialogDescription>
                  Published rules are visible to Wardens and Tenants; drafts stay admin-only.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <Select
                  value={
                    form.branchId
                      ? String(form.branchId)
                      : isSuperAdmin
                      ? BROADCAST_VALUE
                      : undefined
                  }
                  onValueChange={(v) =>
                    setForm({
                      ...form,
                      branchId: v === BROADCAST_VALUE ? null : Number(v),
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch" />
                  </SelectTrigger>
                  <SelectContent>
                    {isSuperAdmin && (
                      <SelectItem value={BROADCAST_VALUE}>
                        📢 All Branches
                      </SelectItem>
                    )}
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.unitName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  placeholder="Title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />

                <Input
                  placeholder="Category (e.g. Safety, Fees, General)"
                  value={form.category ?? ""}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />

                <Textarea
                  placeholder="Description"
                  rows={5}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />

                <Input
                  placeholder="Created By"
                  value={form.createdBy}
                  onChange={(e) =>
                    setForm({ ...form, createdBy: e.target.value })
                  }
                />

                <Select
                  value={form.published === false ? "draft" : "published"}
                  onValueChange={(v) =>
                    setForm({ ...form, published: v === "published" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Visibility" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published (visible to Warden/Tenant)</SelectItem>
                    <SelectItem value="draft">Draft (Admin only)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" onClick={closeCreateDialog}>
                    Cancel
                  </Button>
                </DialogClose>

                <Button onClick={handleCreate} disabled={loading}>
                  {loading ? "Creating…" : "Create"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* EDIT DIALOG — Admin only */}
      {canManage && (
        <Dialog
          open={editOpen}
          onOpenChange={(open) => {
            setEditOpen(open);
            if (!open) setEditRule(null);
          }}
        >
          <DialogContent className="rounded-3xl max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-2xl">Edit Rule / Regulation</DialogTitle>
              <DialogDescription>Update the rule details.</DialogDescription>
            </DialogHeader>

            {editRule && (
              <div className="space-y-4">
                <Select
                  value={
                    editRule.branchId
                      ? String(editRule.branchId)
                      : BROADCAST_VALUE
                  }
                  onValueChange={(v) =>
                    setEditRule({
                      ...editRule,
                      branchId: v === BROADCAST_VALUE ? null : Number(v),
                      branchName:
                        v === BROADCAST_VALUE
                          ? "All Branches"
                          : branches.find((b) => String(b.id) === v)?.unitName ?? null,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch" />
                  </SelectTrigger>
                  <SelectContent>
                    {isSuperAdmin && (
                      <SelectItem value={BROADCAST_VALUE}>
                        📢 All Branches
                      </SelectItem>
                    )}
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.unitName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  placeholder="Title"
                  value={editRule.title}
                  onChange={(e) =>
                    setEditRule({ ...editRule, title: e.target.value })
                  }
                />

                <Input
                  placeholder="Category"
                  value={editRule.category ?? ""}
                  onChange={(e) =>
                    setEditRule({ ...editRule, category: e.target.value })
                  }
                />

                <Textarea
                  placeholder="Description"
                  rows={5}
                  value={editRule.description}
                  onChange={(e) =>
                    setEditRule({ ...editRule, description: e.target.value })
                  }
                />

                <Input
                  placeholder="Created By"
                  value={editRule.createdBy}
                  onChange={(e) =>
                    setEditRule({ ...editRule, createdBy: e.target.value })
                  }
                />

                <Select
                  value={editRule.published ? "published" : "draft"}
                  onValueChange={(v) =>
                    setEditRule({ ...editRule, published: v === "published" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Visibility" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published (visible to Warden/Tenant)</SelectItem>
                    <SelectItem value="draft">Draft (Admin only)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={closeEditDialog}>
                Cancel
              </Button>
              <Button onClick={handleEdit} disabled={loading}>
                {loading ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-100">Total Rules</p>
              <h2 className="text-3xl font-bold mt-2">{totalCount}</h2>
            </div>
            <div className="bg-white/20 p-3 rounded-2xl">
              <BookOpenCheck className="h-7 w-7" />
            </div>
          </div>
        </div>

        {canManage ? (
          <>
            <div className="rounded-3xl border bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-500">Published (this page)</p>
              <h2 className="text-3xl font-bold mt-2 text-emerald-600">
                {currentPageRules.filter((r) => r.published).length}
              </h2>
            </div>
            <div className="rounded-3xl border bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-500">Drafts (this page)</p>
              <h2 className="text-3xl font-bold mt-2 text-slate-600">
                {currentPageRules.filter((r) => !r.published).length}
              </h2>
            </div>
          </>
        ) : (
          <div className="rounded-3xl border bg-white p-6 shadow-sm md:col-span-2">
            <p className="text-sm text-slate-500">
              You have view-only access to hostel rules and regulations.
            </p>
          </div>
        )}
      </div>

      {/* GRID */}
      <div className="rounded-3xl overflow-hidden border bg-white shadow-sm">
        <div className="px-6 py-5 border-b bg-slate-50">
          <h2 className="text-lg font-semibold text-slate-800">
            Rules &amp; Regulations List
          </h2>
          <p className="text-sm text-slate-500">
            {canManage
              ? "View and manage rules — badges show published/draft status"
              : "Published rules currently in effect for your hostel"}
          </p>
        </div>

        <div
          className="ag-theme-alpine"
          style={{ height: 513, width: "100%" }}
        >
          <AgGridReact
            ref={gridRef}
            rowModelType="infinite"
            datasource={datasource}
            cacheBlockSize={10}
            maxBlocksInCache={5}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            pagination
            paginationPageSize={10}
            paginationPageSizeSelector={[10, 20, 50, 100]}
            rowHeight={72}
            headerHeight={60}
            suppressCellFocus={true}
          />
        </div>
      </div>
    </div>
  );
};

export default RuleRegulationPage;