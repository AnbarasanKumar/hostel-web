import { useMemo, useState, useRef, useCallback } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, IGetRowsParams } from "ag-grid-community";
import api from "@/lib/api";
import { createHostel, updateHostel, deleteHostel } from "@/lib/store";
import { Hostel, HostelRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Plus, Pencil, Trash2 } from "lucide-react";

/* ── Types ──
   HOSTEL sits at the top of the hierarchy: HOSTEL → BRANCH → Rooms/Beds/... */
interface HostelForm {
  name: string;
  address: string;
  phone: string;
  email: string;
}
const EMPTY_FORM: HostelForm = { name: "", address: "", phone: "", email: "" };

const HostelPage = () => {
  const [totalCount, setTotalCount] = useState(0);
  const [addOpen,    setAddOpen]    = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [form,       setForm]       = useState<HostelForm>(EMPTY_FORM);
  const [editHostel, setEditHostel] = useState<Hostel | null>(null);
  const gridRef = useRef<AgGridReact>(null);

  const refreshGrid = useCallback(() => gridRef.current?.api?.refreshInfiniteCache(), []);

  // FIX: fall back to e.message (e.g. "Access denied" thrown client-side
  // by guard()) before the generic fallback string, so client-side auth
  // errors don't get masked as a vague "Create failed"/"Update failed".
  const err = (e: any, fallback: string) =>
    toast.error(e?.response?.data?.message || e?.message || fallback);

  /* ── Datasource ── */
  const datasource = useMemo(() => ({
    getRows: async (params: IGetRowsParams) => {
      try {
        const res = await api.get("/hostels", {
          params: { page: Math.floor(params.startRow / 10), size: 10 },
        });
        const content       = res.data?.data?.content ?? res.data?.content ?? [];
        const totalElements = res.data?.data?.totalElements ?? res.data?.totalElements ?? 0;
        setTotalCount(totalElements);
        params.successCallback(content, totalElements);
      } catch {
        params.failCallback();
        toast.error("Failed to load hostels");
      }
    },
  }), []);

  /* ── CRUD ── */
  const handleAdd = async () => {
    if (!form.name.trim())    { toast.error("Hostel name required"); return; }
    if (!form.address.trim()) { toast.error("Address required"); return; }
    try {
      await createHostel(form as HostelRequest);
      toast.success("Hostel created");
      setForm(EMPTY_FORM);
      setAddOpen(false);
      refreshGrid();
    } catch (e: any) { err(e, "Create failed"); }
  };

  const handleEdit = async () => {
    if (!editHostel) return;
    try {
      await updateHostel(editHostel.id, {
        name:    editHostel.name,
        address: editHostel.address,
        phone:   editHostel.phone ?? "",
        email:   editHostel.email ?? "",
      } as HostelRequest);
      toast.success("Hostel updated");
      setEditOpen(false);
      setEditHostel(null);
      refreshGrid();
    } catch (e: any) { err(e, "Update failed"); }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteHostel(id);
      toast.success("Hostel deleted");
      refreshGrid();
    } catch (e: any) { err(e, "Delete failed — a hostel with branches assigned to it cannot be deleted"); }
  };

  /* ── Columns ── */
  const columnDefs: ColDef<Hostel>[] = useMemo(() => [
    { headerName: "Hostel Name", field: "name",    filter: true },
    { headerName: "Address",     field: "address", filter: true },
    { headerName: "Phone",       field: "phone",   filter: true },
    { headerName: "Email",       field: "email",   filter: true },
    { headerName: "Branches",    field: "branchCount", filter: true, maxWidth: 120 },
    {
      headerName: "Actions", sortable: false, filter: false,
      cellRenderer: ({ data }: { data: Hostel }) => {
        if (!data) return null;
        return (
          <div className="flex gap-2">
            <Button size="icon" variant="ghost"
              onClick={() => { setEditHostel({ ...data }); setEditOpen(true); }}>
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
                  <AlertDialogTitle>Delete {data.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. Hostels with branches assigned to them cannot be deleted —
                    reassign or delete those branches first.
                  </AlertDialogDescription>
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
          <h1 className="text-2xl font-bold">Hostels</h1>
          <p className="text-sm text-muted-foreground">{totalCount} hostels · parent of Branches</p>
        </div>

        {/* Add Dialog */}
        <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) setForm(EMPTY_FORM); }}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-2" />Add Hostel</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Hostel</DialogTitle>
              <DialogDescription>Create a new hostel (top-level entity — branches belong under it)</DialogDescription>
            </DialogHeader>
            <HostelFormFields form={form} onChange={setForm} />
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
              <Button onClick={handleAdd}>Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) setEditHostel(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Hostel</DialogTitle>
            <DialogDescription>Update hostel details</DialogDescription>
          </DialogHeader>
          {editHostel && (
            <HostelFormFields
              form={{
                name:    editHostel.name,
                address: editHostel.address ?? "",
                phone:   editHostel.phone   ?? "",
                email:   editHostel.email   ?? "",
              }}
              onChange={(f) => setEditHostel({ ...editHostel, ...f })}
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
const HostelFormFields = ({
  form, onChange,
}: { form: HostelForm; onChange: (f: HostelForm) => void }) => (
  <div className="space-y-3">
    <Input
      placeholder="Hostel Name"
      value={form.name}
      onChange={(e) => onChange({ ...form, name: e.target.value })}
    />
    <Input
      placeholder="Address"
      value={form.address}
      onChange={(e) => onChange({ ...form, address: e.target.value })}
    />
    <Input
      placeholder="Contact Phone (10 digits)"
      value={form.phone}
      maxLength={10}
      onChange={(e) => {
        const val = e.target.value.replace(/\D/g, "");
        onChange({ ...form, phone: val });
      }}
    />
    <Input
      placeholder="Email (optional)"
      value={form.email}
      onChange={(e) => onChange({ ...form, email: e.target.value })}
    />
  </div>
);

export default HostelPage;