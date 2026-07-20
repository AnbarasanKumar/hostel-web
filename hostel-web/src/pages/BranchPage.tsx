import { useMemo, useState, useRef, useCallback } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, IGetRowsParams } from "ag-grid-community";
import api from "@/lib/api";
import { createBranch, updateBranch, deleteBranch } from "@/lib/store";
import { getUserHostelId, getUserHostelName } from "@/lib/auth";
import { Branch, BranchRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter, DialogClose, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Building2 } from "lucide-react";

/* ── Types ── */
interface BranchForm {
  unitName: string;
  location: string;
  phone: string;
  /** Optional bed-capacity split for this branch, out of the hostel's total.
   *  Kept as a string in form state (same pattern as other numeric inputs
   *  in this codebase, e.g. RoomsPage's totalBeds) — parsed to number/null
   *  only when the request is actually sent. */
  capacityBeds: string;
}
const EMPTY_FORM: BranchForm = { unitName: "", location: "", phone: "", capacityBeds: "" };

const BranchPage = () => {
  const [totalCount, setTotalCount] = useState(0);
  const [addOpen,    setAddOpen]    = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [form,       setForm]       = useState<BranchForm>(EMPTY_FORM);
  const [editBranch, setEditBranch] = useState<Branch | null>(null);
  const gridRef = useRef<AgGridReact>(null);

  // Read the admin's own assigned hostel from session scoping
  const myHostelId   = getUserHostelId();
  const myHostelName = getUserHostelName();

  const refreshGrid = useCallback(() => gridRef.current?.api?.refreshInfiniteCache(), []);

  const err = (e: any, fallback: string) => toast.error(e?.response?.data?.message || fallback);

  /* ── Datasource ── */
  const datasource = useMemo(() => ({
    getRows: async (params: IGetRowsParams) => {
      try {
        const res = await api.get("/units", {
          params: { page: Math.floor(params.startRow / 10), size: 10 },
        });
        const content       = res.data?.data?.content ?? res.data?.content ?? [];
        const totalElements = res.data?.data?.totalElements ?? res.data?.totalElements ?? 0;
        setTotalCount(totalElements);
        params.successCallback(content, totalElements);
      } catch {
        params.failCallback();
        toast.error("Failed to load branches");
      }
    },
  }), []);

  /* ── CRUD ── */
  const handleAdd = async () => {
    if (!form.unitName.trim()) { toast.error("Unit name required"); return; }
    if (!myHostelId) {
      toast.error("No hostel is assigned to your account yet. Ask your Super Admin to assign one.");
      return;
    }
    try {
      await createBranch({
        unitName: form.unitName,
        location: form.location,
        phone:    form.phone,
        hostelId: myHostelId,
        // ✅ NEW: optional split of the hostel's total bed capacity —
        // "" (untouched) is sent as null so this branch has no individual cap.
        capacityBeds: form.capacityBeds === "" ? null : Number(form.capacityBeds),
      } as BranchRequest);
      toast.success("Branch created");
      setForm(EMPTY_FORM);
      setAddOpen(false);
      refreshGrid();
    } catch (e: any) { err(e, "Create failed"); }
  };

  const handleEdit = async () => {
    if (!editBranch) return;
    try {
      await updateBranch(editBranch.id, {
        unitName: editBranch.unitName,
        location: editBranch.location,
        phone:    editBranch.phone ?? "",
        hostelId: editBranch.hostelId ?? myHostelId,
        // ✅ NEW: same optional split, carried through edit
        capacityBeds: editBranch.capacityBeds ?? null,
      } as BranchRequest);
      toast.success("Branch updated");
      setEditOpen(false);
      setEditBranch(null);
      refreshGrid();
    } catch (e: any) { err(e, "Update failed"); }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteBranch(id);
      toast.success("Branch deleted");
      refreshGrid();
    } catch (e: any) { err(e, "Delete failed"); }
  };

  /* ── Columns ── */
  const columnDefs: ColDef<Branch>[] = useMemo(() => [
    { headerName: "Unit Name", field: "unitName",   filter: true },
    { headerName: "Hostel",    field: "hostelName", filter: true },
    { headerName: "Location",  field: "location",   filter: true },
    { headerName: "Phone",     field: "phone",      filter: true },
    {
      // Total bed capacity for this branch — its own split allocation
      // (Branch.capacityBeds) when set, otherwise the actual beds
      // created so far (bedCount). Shown as a plain number, not a
      // fraction — see the Occupied column below for usage.
      headerName: "Total Beds",
      field: "capacityBeds",
      width: 120,
      sortable: false,
      filter: false,
      valueGetter: (p) => p.data?.capacityBeds ?? p.data?.bedCount ?? 0,
    },
    {
      // How many of this branch's beds are currently occupied by a
      // checked-in tenant — from BranchResponse.occupiedBedCount (live
      // count via Bed.isOccupied). Plain number, matching Total Beds above.
      headerName: "Occupied",
      field: "occupiedBedCount",
      width: 110,
      sortable: false,
      filter: false,
      valueGetter: (p) => p.data?.occupiedBedCount ?? 0,
    },
    {
      headerName: "Actions", sortable: false, filter: false,
      cellRenderer: ({ data }: { data: Branch }) => {
        if (!data) return null;
        return (
          <div className="flex gap-2">
            <Button size="icon" variant="ghost"
              onClick={() => { setEditBranch({ ...data }); setEditOpen(true); }}>
              <Pencil className="h-4 w-4" />
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="icon" variant="ghost">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {data.unitName}?</AlertDialogTitle>
                  <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => handleDelete(data.id)}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );
      },
    },
  ], []);

  const defaultColDef = useMemo(() => ({ sortable: true, resizable: true, flex: 1 }), []);

  /* ── Render ── */
  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Branches</h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            {totalCount} units
            {myHostelName && (
              <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full ml-2">
                <Building2 className="h-3 w-3" /> {myHostelName}
              </span>
            )}
          </p>
        </div>

        {/* Add Dialog */}
        <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) setForm(EMPTY_FORM); }}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={!myHostelId} title={!myHostelId ? "No hostel assigned to your account yet" : undefined}>
              <Plus className="h-4 w-4 mr-2" />Add Branch
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Branch</DialogTitle>
              <DialogDescription>
                Create a new branch under <span className="font-medium">{myHostelName ?? "your hostel"}</span>
              </DialogDescription>
            </DialogHeader>
            <BranchFormFields form={form} hostelName={myHostelName ?? "Assigned Hostel"} onChange={setForm} />
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
              <Button onClick={handleAdd}>Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {!myHostelId && (
        <div className="rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-sm px-4 py-3">
          No hostel is assigned to your account yet. Ask your Super Admin to assign one before creating branches.
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) setEditBranch(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Branch</DialogTitle>
            <DialogDescription>Update branch details</DialogDescription>
          </DialogHeader>
          {editBranch && (
            <BranchFormFields
              form={{
                unitName: editBranch.unitName,
                location: editBranch.location ?? "",
                phone:    editBranch.phone    ?? "",
                capacityBeds: editBranch.capacityBeds != null ? String(editBranch.capacityBeds) : "",
              }}
              hostelName={editBranch.hostelName ?? myHostelName ?? "Assigned Hostel"}
              onChange={(f) => setEditBranch({
                ...editBranch,
                ...f,
                capacityBeds: f.capacityBeds === "" ? null : Number(f.capacityBeds),
              })}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEdit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Grid */}
      <div className="ag-theme-alpine" style={{ height: 513 }}>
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
        />
      </div>
    </div>
  );
};

/* ── Shared form fields ── */
const BranchFormFields = ({
  form, hostelName, onChange,
}: { form: BranchForm; hostelName: string; onChange: (f: BranchForm) => void }) => (
  <div className="space-y-4">
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">Parent Hostel (Managed Backend)</Label>
      <Input value={hostelName} disabled className="bg-slate-50 cursor-not-allowed" />
    </div>
    
    <div className="space-y-1.5">
      <Label>Unit Name</Label>
      <Input
        placeholder="e.g. North Wing, Block A"
        value={form.unitName}
        onChange={(e) => onChange({ ...form, unitName: e.target.value })}
      />
    </div>

    <div className="space-y-1.5">
      <Label>Location</Label>
      <Input
        placeholder="e.g. 1st Floor, Main Campus"
        value={form.location}
        onChange={(e) => onChange({ ...form, location: e.target.value })}
      />
    </div>

    <div className="space-y-1.5">
      <Label>Contact Phone</Label>
      <Input
        placeholder="Contact Phone (10 digits)"
        value={form.phone}
        maxLength={10}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, "");
          onChange({ ...form, phone: val });
        }}
      />
    </div>

    {/* ✅ NEW: optional bed-capacity split — this branch's share of the
        hostel's total capacityBeds (e.g. a 50-bed hostel split 30/20
        across two branches). Left blank = no individual cap for this
        branch; it's still bound by the hostel-wide cap. Backend
        (BranchServiceImpl#validateBranchCapacitySplit) rejects a value
        that would push the sum of all branches past the hostel's total. */}
    <div className="space-y-1.5">
      <Label>Bed Capacity (optional)</Label>
      <Input
        type="number"
        min={0}
        placeholder="e.g. 20 — this branch's share of the hostel's total beds"
        value={form.capacityBeds}
        onChange={(e) => onChange({ ...form, capacityBeds: e.target.value.replace(/\D/g, "") })}
      />
      <p className="text-xs text-muted-foreground">
        Leave blank if this branch doesn't need its own cap — it will still be limited by the hostel's overall bed capacity.
      </p>
    </div>
  </div>
);

export default BranchPage;