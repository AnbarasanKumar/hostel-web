
// import { useEffect, useMemo, useState, useRef, useCallback } from "react";

// import api from "@/lib/api";
// import {
//   createRoom,
//   editRoom,
//   removeRoom,
//   getBranches,
//   getUserRole,
//   getBranchId,
//   getFlats,
// } from "@/lib/store";

// import { Room, HostelType, Branch, Flat } from "@/lib/types";

// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";

// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
//   DialogTrigger,
//   DialogDescription,
//   DialogFooter,
//   DialogClose,
// } from "@/components/ui/dialog";

// import {
//   AlertDialog,
//   AlertDialogAction,
//   AlertDialogCancel,
//   AlertDialogContent,
//   AlertDialogFooter,
//   AlertDialogHeader,
//   AlertDialogTitle,
//   AlertDialogDescription,
//   AlertDialogTrigger,
// } from "@/components/ui/alert-dialog";

// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";

// import { toast } from "sonner";
// import { Plus, Pencil, Trash2 } from "lucide-react";

// import { AgGridReact } from "ag-grid-react";
// import type { ColDef, IGetRowsParams } from "ag-grid-community";

// /* ===============================================================
//    GENERIC HELPER — fetch every page of any paginated store fn.
// =============================================================== */
// async function fetchAllPages<T>(
//   fetchFn: (page: number, size: number) => Promise<any>,
//   pageSize = 10
// ): Promise<T[]> {
//   const first = await fetchFn(0, pageSize);

//   const firstContent: T[] = first?.content ?? first ?? [];
//   const total: number     = first?.totalElements ?? firstContent.length;

//   if (total <= pageSize) return firstContent;

//   const totalPages = Math.ceil(total / pageSize);

//   const rest = await Promise.all(
//     Array.from({ length: totalPages - 1 }, (_, i) =>
//       fetchFn(i + 1, pageSize).then((r: any) => r?.content ?? r ?? [])
//     )
//   );

//   return [...firstContent, ...rest.flat()];
// }

// /* ===============================================================
//    ID NORMALIZATION HELPERS
//    Warden's branch id (from getBranchId(), typically sourced from
//    sessionStorage / JWT claim) can come back as a string ("6"),
//    while Branch objects from the API have a numeric `id` (6).
//    Strict `===` comparison between them silently fails, which was
//    the root cause of the Warden branch-name label showing blank
//    (falling back to "Branch 6" elsewhere) even though the correct
//    branch WAS present in `branchesData`.

//    Always compare ids via String(...) on both sides to avoid this
//    class of bug recurring.
// =============================================================== */
// const idsMatch = (a: unknown, b: unknown): boolean =>
//   a != null && b != null && String(a) === String(b);

// /* ================= COMPONENT ================= */

// const RoomsPage = () => {

//   /* ================= STATE ================= */

//   const [branches,       setBranches]       = useState<Branch[]>([]);
//   const [flats,          setFlats]          = useState<Flat[]>([]);
//   const [totalCount,     setTotalCount]     = useState(0);

//   const [addOpen,        setAddOpen]        = useState(false);
//   const [editOpen,       setEditOpen]       = useState(false);
//   const [editRoomData,   setEditRoomData]   = useState<Room | null>(null);
//   const [selectedBranch, setSelectedBranch] = useState<string>("all");

//   const [supporting, setSupporting] = useState<"idle" | "loading" | "done">("idle");

//   const [roomNumber,  setRoomNumber]  = useState("");
//   const [hostelType,  setHostelType]  = useState<HostelType | "">("");
//   const [totalBeds,   setTotalBeds]   = useState("");
//   const [rentPerBed,  setRentPerBed]  = useState("");
//   const [unitId,      setUnitId]      = useState("");
//   const [flatId,      setFlatId]      = useState("");

//   const [wardenBranchName, setWardenBranchName] = useState("");

//   const gridRef = useRef<AgGridReact>(null);

//   const role     = getUserRole()?.toUpperCase();
//   const isWarden = role === "WARDEN";
//   const isAdmin  = !isWarden;

//   /* ================= RESET FORM ================= */

//   const resetAddForm = () => {
//     setRoomNumber("");
//     setHostelType("");
//     setTotalBeds("");
//     setRentPerBed("");
//     setUnitId("");
//     setFlatId("");
//   };

//   /* ================= LOAD SUPPORTING DATA ================= */

//   const loadSupportingData = useCallback(async () => {
//     if (supporting !== "idle") return;
//     setSupporting("loading");
//     try {
//       const [branchesResult, flatsResult] = await Promise.allSettled([
//         fetchAllPages<Branch>(getBranches),
//         fetchAllPages<Flat>(getFlats),
//       ]);

//       const branchesData: Branch[] = branchesResult.status === "fulfilled" ? branchesResult.value : [];
//       const flatsData:    Flat[]   = flatsResult.status    === "fulfilled" ? flatsResult.value    : [];

//       setBranches(branchesData);
//       setFlats(flatsData);

//       if (isWarden) {
//         const bid = getBranchId();
//         if (!bid) { toast.error("Warden not mapped to a branch"); return; }

//         // ✅ FIX: compare ids as strings — bid may be a string ("6")
//         // while Branch.id from the API is numeric (6). Strict `===`
//         // silently failed here, leaving wardenBranchName as "".
//         const branch = branchesData.find((b: Branch) => idsMatch(b.id, bid));

//         setWardenBranchName(branch?.unitName || `Branch ${bid}`);
//         setSelectedBranch(String(bid));
//       }
//     } catch (err) {
//       console.error(err);
//       toast.error("Failed loading supporting data");
//     } finally {
//       setSupporting("done");
//     }
//   }, [isWarden, supporting]);

//   useEffect(() => {
//     loadSupportingData();
//   }, [loadSupportingData]);

//   /* ================= REFRESH GRID WHEN BRANCH FILTER CHANGES ================= */
//   // ✅ replaces the setTimeout hack — fires only after supporting data is ready

//   const refreshGrid = useCallback(() => {
//     gridRef.current?.api?.refreshInfiniteCache();
//   }, []);

//   useEffect(() => {
//     if (supporting === "done") {
//       refreshGrid();
//     }
//   }, [selectedBranch, supporting, refreshGrid]);

//   /* ================= DATASOURCE ================= */
//   // ✅ occupied comes from room.occupiedBeds set by backend toResponse()
//   // ✅ unitId sent to backend for server-side branch filtering

//   const datasource = useMemo(() => ({
//     getRows: async (params: IGetRowsParams) => {
//       const pageSize = 10;
//       const page     = Math.floor(params.startRow / pageSize);

//       try {
//         const queryParams: Record<string, any> = { page, size: pageSize };

//         // ✅ send unitId to backend — backend filters by branch server-side
//         if (selectedBranch !== "all") {
//           queryParams.unitId = selectedBranch;
//         }

//         const res = await api.get(`/rooms`, { params: queryParams });

//         const content: Room[]       = res.data?.data?.content      ?? res.data?.content      ?? [];
//         const totalElements: number = res.data?.data?.totalElements ?? res.data?.totalElements ?? 0;

//         const enriched = content.map((room: Room) => {
//           const occ   = room.occupiedBeds ?? 0;   // ✅ from backend RoomResponse.occupiedBeds
//           const avail = (room.totalBeds   || 0) - occ;

//           // ✅ FIX: fall back to resolving the branch name client-side
//           // (matching on branches[] with idsMatch) in case the backend
//           // response for this row ever comes back with unitName empty
//           // (e.g. lazy-load edge case). This mirrors the same safety
//           // net already applied in TenantsPage.tsx.
//           const resolvedUnitName =
//             room.unitName ||
//             branches.find((b) => idsMatch(b.id, room.unitId))?.unitName ||
//             "-";

//           return {
//             ...room,
//             unitName:  resolvedUnitName,
//             flatName:  room.flatName ?? "N/A",
//             occupied:  occ,
//             available: avail,
//             status:    avail > 0 ? `${avail} Free` : "Full",
//           };
//         });

//         setTotalCount(totalElements);
//         params.successCallback(enriched, totalElements);
//       } catch (err) {
//         console.error(err);
//         params.failCallback();
//         toast.error("Failed to load rooms");
//       }
//     },
//   }), [selectedBranch, branches]); // ✅ branches added — needed for the fallback name resolution

//   /* ================= HELPERS ================= */

//   const flatsByBranch = useMemo(() => {
//     if (!unitId) return [];
//     return flats.filter(f => String(f.branchId) === unitId);
//   }, [flats, unitId]);

//   const flatsByEditBranch = useMemo(() => {
//     if (!editRoomData?.unitId) return [];
//     return flats.filter(f => String(f.branchId) === String(editRoomData.unitId));
//   }, [flats, editRoomData?.unitId]);

//   /* ================= CRUD ================= */

//   const handleAdd = async () => {
//     if (!roomNumber || !unitId || !hostelType) {
//       toast.error("Room number, branch, and room type are required");
//       return;
//     }
//     try {
//       await createRoom({
//         roomNumber,
//         hostelType: hostelType as HostelType,
//         totalBeds:  Number(totalBeds)  || 0,
//         rentPerBed: Number(rentPerBed) || 0,
//         unitId:     Number(unitId),
//         flatId:     flatId ? Number(flatId) : null,
//       });
//       toast.success("Room created");
//       setAddOpen(false);
//       resetAddForm();
//       refreshGrid();
//     } catch (e: any) {
//       toast.error(e?.response?.data?.message || "Create failed");
//     }
//   };

//   const handleEdit = async () => {
//     if (!editRoomData) return;
//     try {
//       await editRoom(editRoomData.id, {
//         ...editRoomData,
//         totalBeds:  Number(editRoomData.totalBeds)  || 0,
//         rentPerBed: Number(editRoomData.rentPerBed) || 0,
//       });
//       toast.success("Room updated");
//       setEditOpen(false);
//       setEditRoomData(null);
//       refreshGrid();
//     } catch (e: any) {
//       toast.error(e?.response?.data?.message || "Update failed");
//     }
//   };

//   const handleDelete = useCallback(async (id: number) => {
//     try {
//       await removeRoom(id);
//       toast.success("Room deleted");
//       refreshGrid();
//     } catch (e: any) {
//       toast.error(e?.response?.data?.message || "Delete failed");
//     }
//   }, [refreshGrid]);

//   const openEditDialog = useCallback((room: Room) => {
//     setEditRoomData({ ...room });
//     setEditOpen(true);
//   }, []);

//   /* ================= COLUMNS ================= */

//   const columnDefs = useMemo<ColDef[]>(() => {
//     const cols: ColDef[] = [
//       { headerName: "Flat",     field: "flatName",   filter: true },
//       { headerName: "Room No",  field: "roomNumber", filter: true },
//       {
//         headerName: "Room Type",
//         field: "hostelType",
//         filter: true,
//         cellRenderer: (p: any) => {
//           if (!p.data) return null;
//           const isAC = p.value === "AC";
//           return (
//             <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
//               isAC
//                 ? "bg-blue-100 text-blue-700 border border-blue-300"
//                 : "bg-gray-100 text-gray-700 border border-gray-300"
//             }`}>
//               {isAC ? "AC" : "NON AC"}
//             </span>
//           );
//         },
//       },
//       { headerName: "Branch",    field: "unitName",   filter: true },
//       { headerName: "Beds",      field: "totalBeds",  width: 110 },
//       { headerName: "Occupied",  field: "occupied",   width: 120 },
//       { headerName: "Available", field: "available",  width: 120 },
//       {
//         headerName: "Rent",
//         field: "rentPerBed",
//         valueFormatter: (p: any) => p.value ? `₹${p.value}` : "",
//       },
//       {
//         headerName: "Status",
//         field: "status",
//         cellRenderer: (p: any) => {
//           if (!p.data) return null;
//           let color = "text-green-600";
//           if (p.data.available === 0)      color = "text-red-500";
//           else if (p.data.available === 1) color = "text-yellow-500";
//           return <span className={`font-medium ${color}`}>{p.value}</span>;
//         },
//       },
//     ];

//     if (isAdmin) {
//       cols.push({
//         headerName: "Actions",
//         width: 130,
//         sortable: false,
//         filter: false,
//         cellRenderer: (params: any) => {
//           if (!params.data) return null;
//           return (
//             <div className="flex items-center justify-center gap-2 h-full">
//               <Button size="icon" variant="ghost" onClick={() => openEditDialog(params.data)}>
//                 <Pencil className="h-4 w-4" />
//               </Button>
//               <AlertDialog>
//                 <AlertDialogTrigger asChild>
//                   <Button size="icon" variant="ghost">
//                     <Trash2 className="h-4 w-4 text-destructive" />
//                   </Button>
//                 </AlertDialogTrigger>
//                 <AlertDialogContent>
//                   <AlertDialogHeader>
//                     <AlertDialogTitle>Delete Room {params.data.roomNumber}?</AlertDialogTitle>
//                     <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
//                   </AlertDialogHeader>
//                   <AlertDialogFooter>
//                     <AlertDialogCancel>Cancel</AlertDialogCancel>
//                     <AlertDialogAction onClick={() => handleDelete(params.data.id)}>
//                       Delete
//                     </AlertDialogAction>
//                   </AlertDialogFooter>
//                 </AlertDialogContent>
//               </AlertDialog>
//             </div>
//           );
//         },
//       });
//     }

//     return cols;
//   }, [isAdmin, handleDelete, openEditDialog]);

//   const defaultColDef: ColDef = { sortable: true, resizable: true, flex: 1 };

//   /* ================= UI ================= */

//   return (
//     <div className="p-4">

//       {/* HEADER */}
//       <div className="flex justify-between mb-6">
//         <div>
//           <h1 className="text-2xl font-bold">Rooms & Beds</h1>
//           <p className="text-sm text-muted-foreground">
//             {totalCount} rooms
//           </p>
//         </div>

//         {isAdmin && (
//           <Dialog
//             open={addOpen}
//             onOpenChange={(open) => { setAddOpen(open); if (!open) resetAddForm(); }}
//           >
//             <DialogTrigger asChild>
//               <Button size="sm">
//                 <Plus className="h-4 w-4 mr-2" />
//                 Add Room
//               </Button>
//             </DialogTrigger>
//             <DialogContent>
//               <DialogHeader>
//                 <DialogTitle>Add Room</DialogTitle>
//                 <DialogDescription>Add room information and save your changes.</DialogDescription>
//               </DialogHeader>
//               <div className="grid gap-4">
//                 <Input
//                   placeholder="Room Number"
//                   value={roomNumber}
//                   onChange={e => setRoomNumber(e.target.value)}
//                 />
//                 <Select value={unitId} onValueChange={(v) => { setUnitId(v); setFlatId(""); }}>
//                   <SelectTrigger><SelectValue placeholder="Select Branch" /></SelectTrigger>
//                   <SelectContent>
//                     {branches.length > 0 ? branches.map((b) => (
//                       <SelectItem key={String(b.id)} value={String(b.id)}>{b.unitName}</SelectItem>
//                     )) : (
//                       <div className="p-2 text-xs text-muted-foreground text-center">No branches found</div>
//                     )}
//                   </SelectContent>
//                 </Select>
//                 <Select
//                   value={flatId}
//                   onValueChange={setFlatId}
//                   disabled={!unitId || flatsByBranch.length === 0}
//                 >
//                   <SelectTrigger>
//                     <SelectValue placeholder={
//                       !unitId ? "Select a Branch first"
//                       : flatsByBranch.length === 0 ? "No Flats Available"
//                       : "Select Flat"
//                     } />
//                   </SelectTrigger>
//                   <SelectContent>
//                     {flatsByBranch.map(f => (
//                       <SelectItem key={f.id} value={String(f.id)}>{f.flatNumber}</SelectItem>
//                     ))}
//                   </SelectContent>
//                 </Select>
//                 <Select value={hostelType} onValueChange={v => setHostelType(v as HostelType)}>
//                   <SelectTrigger><SelectValue placeholder="Select Room Type" /></SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="AC">AC</SelectItem>
//                     <SelectItem value="NON_AC">Non-AC</SelectItem>
//                   </SelectContent>
//                 </Select>
//                 <Input type="number" placeholder="Beds" value={totalBeds} onChange={e => setTotalBeds(e.target.value)} />
//                 <Input type="number" placeholder="Rent" value={rentPerBed} onChange={e => setRentPerBed(e.target.value)} />
//               </div>
//               <DialogFooter>
//                 <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
//                 <Button onClick={handleAdd}>Create</Button>
//               </DialogFooter>
//             </DialogContent>
//           </Dialog>
//         )}
//       </div>

//       {/* EDIT DIALOG */}
//       {isAdmin && (
//         <Dialog
//           open={editOpen}
//           onOpenChange={(open) => { setEditOpen(open); if (!open) setEditRoomData(null); }}
//         >
//           <DialogContent>
//             <DialogHeader>
//               <DialogTitle>Edit Room</DialogTitle>
//               <DialogDescription>Update room information and save your changes.</DialogDescription>
//             </DialogHeader>
//             {editRoomData && (
//               <div className="grid gap-4">
//                 <Input
//                   value={editRoomData.roomNumber}
//                   onChange={e => setEditRoomData({ ...editRoomData, roomNumber: e.target.value })}
//                 />
//                 <Select
//                   value={String(editRoomData.unitId)}
//                   onValueChange={v => setEditRoomData({ ...editRoomData, unitId: Number(v), flatId: null })}
//                 >
//                   <SelectTrigger><SelectValue placeholder="Select Branch" /></SelectTrigger>
//                   <SelectContent>
//                     {branches.map(b => (
//                       <SelectItem key={b.id} value={String(b.id)}>{b.unitName}</SelectItem>
//                     ))}
//                   </SelectContent>
//                 </Select>
//                 <Select
//                   value={String(editRoomData.flatId || "")}
//                   onValueChange={v => setEditRoomData({ ...editRoomData, flatId: v ? Number(v) : null })}
//                   disabled={!editRoomData.unitId || flatsByEditBranch.length === 0}
//                 >
//                   <SelectTrigger>
//                     <SelectValue placeholder={
//                       !editRoomData.unitId ? "Select a Branch first"
//                       : flatsByEditBranch.length === 0 ? "No Flats Available"
//                       : "Select Flat"
//                     } />
//                   </SelectTrigger>
//                   <SelectContent>
//                     {flatsByEditBranch.map(f => (
//                       <SelectItem key={f.id} value={String(f.id)}>{f.flatNumber}</SelectItem>
//                     ))}
//                   </SelectContent>
//                 </Select>
//                 <Select
//                   value={editRoomData.hostelType || ""}
//                   onValueChange={v => setEditRoomData({ ...editRoomData, hostelType: v as HostelType })}
//                 >
//                   <SelectTrigger><SelectValue placeholder="Select Room Type" /></SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="AC">AC</SelectItem>
//                     <SelectItem value="NON_AC">Non-AC</SelectItem>
//                   </SelectContent>
//                 </Select>
//                 <Input
//                   type="number"
//                   value={editRoomData.totalBeds || 0}
//                   onChange={e => setEditRoomData({ ...editRoomData, totalBeds: Number(e.target.value) })}
//                 />
//                 <Input
//                   type="number"
//                   value={editRoomData.rentPerBed || 0}
//                   onChange={e => setEditRoomData({ ...editRoomData, rentPerBed: Number(e.target.value) })}
//                 />
//               </div>
//             )}
//             <DialogFooter>
//               <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
//               <Button onClick={handleEdit}>Save</Button>
//             </DialogFooter>
//           </DialogContent>
//         </Dialog>
//       )}

//       {/* BRANCH FILTER */}
//       <div className="mb-4 w-60">
//         {isAdmin ? (
//           <Select
//             value={selectedBranch}
//             onValueChange={setSelectedBranch}  // ✅ no setTimeout — useEffect handles refresh
//           >
//             <SelectTrigger><SelectValue placeholder="Select Branch" /></SelectTrigger>
//             <SelectContent>
//               <SelectItem value="all">All</SelectItem>
//               {branches.map(b => (
//                 <SelectItem key={b.id} value={String(b.id)}>{b.unitName}</SelectItem>
//               ))}
//             </SelectContent>
//           </Select>
//         ) : (
//           <div className="flex items-center gap-2 px-3 py-2 rounded-md border bg-muted text-sm font-medium text-muted-foreground">
//             <span className="text-foreground font-semibold">{wardenBranchName}</span>
//           </div>
//         )}
//       </div>

//       {/* GRID */}
//       <div className="ag-theme-alpine" style={{ height: 513 }}>
//         <AgGridReact
//           ref={gridRef}
//           rowModelType="infinite"
//           datasource={datasource}
//           cacheBlockSize={10}
//           maxBlocksInCache={5}
//           columnDefs={columnDefs}
//           defaultColDef={defaultColDef}
//           pagination
//           paginationPageSize={10}
//           paginationPageSizeSelector={[10, 20, 50, 100]}
//         />
//       </div>

//     </div>
//   );
// };

// export default RoomsPage;

























































































import { useEffect, useMemo, useState, useCallback } from "react";
import api from "@/lib/api";
import {
  createRoom,
  editRoom,
  removeRoom,
  getBranches,
  getUserRole,
  getBranchId,
  getFlats,
} from "@/lib/store";

import { Room, HostelType, Branch, Flat } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogTrigger, DialogDescription, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Plus, Pencil, Trash2,
  Search, Download, RefreshCw,
  ChevronLeft, ChevronRight, Building2,
} from "lucide-react";

/* ================= GENERIC HELPER — fetch every page of any paginated store fn ================= */
async function fetchAllPages<T>(
  fetchFn: (page: number, size: number) => Promise<any>,
  pageSize = 10
): Promise<T[]> {
  const first = await fetchFn(0, pageSize);
  const firstContent: T[] = first?.content ?? first ?? [];
  const total: number     = first?.totalElements ?? firstContent.length;
  if (total <= pageSize) return firstContent;
  const totalPages = Math.ceil(total / pageSize);
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      fetchFn(i + 1, pageSize).then((r: any) => r?.content ?? r ?? [])
    )
  );
  return [...firstContent, ...rest.flat()];
}

/* ================= ID NORMALIZATION HELPER =================
   Warden's branch id (getBranchId(), often sourced from sessionStorage
   / a JWT claim) can come back as a string ("6") while Branch.id from
   the API is numeric (6). Strict `===` silently fails on that mismatch
   — always compare via String(...) on both sides. */
const idsMatch = (a: unknown, b: unknown): boolean =>
  a != null && b != null && String(a) === String(b);

/* ================= COMPONENT ================= */
const RoomsPage = () => {

  /* ================= STATE ================= */
  const [branches,   setBranches]   = useState<Branch[]>([]);
  const [flats,      setFlats]      = useState<Flat[]>([]);
  const [rooms,      setRooms]      = useState<Room[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [page,       setPage]       = useState(0);
  const [pageSize]   = useState(10);
  const [loading,    setLoading]    = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [addOpen,        setAddOpen]        = useState(false);
  const [editOpen,       setEditOpen]       = useState(false);
  const [editRoomData,   setEditRoomData]   = useState<Room | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string>("all");

  const [supporting, setSupporting] = useState<"idle" | "loading" | "done">("idle");

  const [roomNumber,  setRoomNumber]  = useState("");
  const [hostelType,  setHostelType]  = useState<HostelType | "">("");
  const [totalBeds,   setTotalBeds]   = useState("");
  const [rentPerBed,  setRentPerBed]  = useState("");
  const [unitId,      setUnitId]      = useState("");
  const [flatId,      setFlatId]      = useState("");

  const [wardenBranchName, setWardenBranchName] = useState("");

  const role     = getUserRole()?.toUpperCase();
  const isWarden = role === "WARDEN";
  const isAdmin  = !isWarden;

  /* ================= RESET FORM ================= */
  const resetAddForm = () => {
    setRoomNumber(""); setHostelType(""); setTotalBeds("");
    setRentPerBed(""); setUnitId(""); setFlatId("");
  };

  /* ================= LOAD SUPPORTING DATA ================= */
  const loadSupportingData = useCallback(async () => {
    if (supporting !== "idle") return;
    setSupporting("loading");
    try {
      const [branchesResult, flatsResult] = await Promise.allSettled([
        fetchAllPages<Branch>(getBranches),
        fetchAllPages<Flat>(getFlats),
      ]);

      const branchesData: Branch[] = branchesResult.status === "fulfilled" ? branchesResult.value : [];
      const flatsData:    Flat[]   = flatsResult.status    === "fulfilled" ? flatsResult.value    : [];

      setBranches(branchesData);
      setFlats(flatsData);

      if (isWarden) {
        const bid = getBranchId();
        if (!bid) { toast.error("Warden not mapped to a branch"); return; }
        // idsMatch guards against the string/number id mismatch noted above
        const branch = branchesData.find((b: Branch) => idsMatch(b.id, bid));
        setWardenBranchName(branch?.unitName || `Branch ${bid}`);
        setSelectedBranch(String(bid));
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed loading supporting data");
    } finally {
      setSupporting("done");
    }
  }, [isWarden, supporting]);

  useEffect(() => { loadSupportingData(); }, [loadSupportingData]);

  /* ================= LOAD ROOMS (real API, page-based) ================= */
  const loadRooms = useCallback(async () => {
    if (supporting !== "done") return;
    setLoading(true);
    try {
      const queryParams: Record<string, any> = { page, size: pageSize };
      if (selectedBranch !== "all") {
        queryParams.unitId = selectedBranch;
      }

      const res = await api.get(`/rooms`, { params: queryParams });
      const content: Room[]       = res.data?.data?.content      ?? res.data?.content      ?? [];
      const totalElements: number = res.data?.data?.totalElements ?? res.data?.totalElements ?? 0;

      const enriched = content.map((room: Room) => {
        const occ   = room.occupiedBeds ?? 0;
        const avail = (room.totalBeds   || 0) - occ;

        // Fall back to resolving the branch name client-side (idsMatch)
        // in case this row's unitName ever comes back empty.
        const resolvedUnitName =
          room.unitName ||
          branches.find((b) => idsMatch(b.id, room.unitId))?.unitName ||
          "-";

        return {
          ...room,
          unitName:  resolvedUnitName,
          flatName:  room.flatName ?? "N/A",
          occupied:  occ,
          available: avail,
          status:    avail > 0 ? (occ > 0 ? "Partially Occupied" : "Available") : "Occupied",
        };
      });

      setRooms(enriched);
      setTotalCount(totalElements);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load rooms");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, selectedBranch, supporting, branches]);

  useEffect(() => { loadRooms(); }, [loadRooms]);

  /* ================= HELPERS ================= */
  const flatsByBranch = useMemo(() => {
    if (!unitId) return [];
    return flats.filter(f => String(f.branchId) === unitId);
  }, [flats, unitId]);

  const flatsByEditBranch = useMemo(() => {
    if (!editRoomData?.unitId) return [];
    return flats.filter(f => String(f.branchId) === String(editRoomData.unitId));
  }, [flats, editRoomData?.unitId]);

  const getRoomTypeName = (beds: number, type: string) => {
    const prefix = beds === 1 ? 'Single' : beds === 2 ? 'Double' : beds === 3 ? 'Triple' : beds === 4 ? 'Quad' : `${beds} Bed`;
    const suffix = type === 'AC' ? 'AC' : type === 'NON_AC' ? 'Non-AC' : type;
    return `${prefix} ${suffix}`;
  };

  const getRoomTypeColor = (typeStr: string) => {
    if (typeStr.includes('Single')) return { color: '#3b82f6', bg: '#eff6ff' };
    if (typeStr.includes('Double')) return { color: '#22c55e', bg: '#dcfce7' };
    if (typeStr.includes('Triple')) return { color: '#8b5cf6', bg: '#f3e8ff' };
    if (typeStr.includes('Quad')) return { color: '#f97316', bg: '#ffedd5' };
    return { color: '#64748b', bg: '#f1f5f9' };
  };

  /* ================= CRUD ================= */
  const handleAdd = async () => {
    if (!roomNumber || !unitId || !hostelType) {
      toast.error("Room number, branch, and room type are required");
      return;
    }
    try {
      await createRoom({
        roomNumber,
        hostelType: hostelType as HostelType,
        totalBeds:  Number(totalBeds)  || 0,
        rentPerBed: Number(rentPerBed) || 0,
        unitId:     Number(unitId),
        flatId:     flatId ? Number(flatId) : null,
      });
      toast.success("Room created");
      setAddOpen(false);
      resetAddForm();
      loadRooms();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Create failed");
    }
  };

  const handleEdit = async () => {
    if (!editRoomData) return;
    try {
      // Spread the full editRoomData so no real field silently drops off
      // an edit (matches the corrected AG-Grid version's payload shape).
      await editRoom(editRoomData.id, {
        ...editRoomData,
        totalBeds:  Number(editRoomData.totalBeds)  || 0,
        rentPerBed: Number(editRoomData.rentPerBed) || 0,
      });
      toast.success("Room updated");
      setEditOpen(false);
      setEditRoomData(null);
      loadRooms();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Update failed");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await removeRoom(id);
      toast.success("Room deleted");
      loadRooms();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Delete failed");
    }
  };

  const filteredRooms = rooms.filter(r =>
    r.roomNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (r.unitName && r.unitName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  /* ================= UI ================= */
  return (
    <div className="min-h-full bg-[#fcfcfc] text-gray-900 font-sans pb-10">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .rm-wrap { font-family: 'Inter', sans-serif; padding: 24px 32px; max-width: 1600px; margin: 0 auto; }

        .rm-layout { display: flex; gap: 24px; align-items: flex-start; margin-top: 12px; }
        .rm-sidebar { width: 260px; flex-shrink: 0; background: #fff; border-radius: 16px; border: 1px solid #f1f5f9; overflow: hidden; }
        .rm-main { flex: 1; min-width: 0; }

        .rm-sidebar-title { font-size: 14px; font-weight: 700; color: #0f172a; padding: 16px 20px 12px; }
        .rm-sidebar-search { margin: 0 20px 16px; display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 12px; height: 38px; background: #fff; }
        .rm-sidebar-search input { border: none; outline: none; width: 100%; font-size: 13px; background: transparent; }

        .rm-branch-list { padding-bottom: 16px; }
        .rm-branch-item { display: flex; align-items: center; justify-content: space-between; padding: 12px 20px; cursor: pointer; transition: background 0.2s; }
        .rm-branch-item:hover { background: #f8fafc; }
        .rm-branch-item.active { background: #f3e8ff; border-left: 3px solid #5200FF; padding-left: 17px; }

        .rm-branch-item-left { display: flex; align-items: center; gap: 12px; }
        .rm-branch-icon { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
        .rm-branch-name { font-size: 13px; font-weight: 600; color: #0f172a; }
        .rm-branch-item.active .rm-branch-name { color: #5200FF; }

        .rm-main-header { display: flex; align-items: center; justify-content: flex-end; margin-bottom: 20px; gap: 12px; }
        .rm-btn-outline { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 16px; height: 38px; font-size: 13px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; transition: all 0.2s; }
        .rm-btn-outline:hover { background: #f8fafc; }
        .rm-btn-primary { display: flex; align-items: center; gap: 8px; background: #5200FF; border: none; border-radius: 8px; padding: 0 16px; height: 38px; font-size: 13px; font-weight: 600; color: #fff; cursor: pointer; transition: background 0.2s; }
        .rm-btn-primary:hover { background: #4200cc; }

        .rm-filters-row { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
        .rm-search-main { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 12px; height: 38px; background: #fff; width: 220px; }
        .rm-search-main input { border: none; outline: none; width: 100%; font-size: 13px; background: transparent; }
        .rm-clear-btn { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: #64748b; cursor: pointer; background: transparent; border: none; padding: 6px 12px; margin-left: auto; }

        .rm-table-container { background: #fff; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: 0 1px 3px rgba(0,0,0,0.02); overflow: hidden; }
        .rm-table { width: 100%; border-collapse: collapse; min-width: 860px; }
        .rm-table th { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; padding: 16px 20px; text-align: left; border-bottom: 1px solid #f1f5f9; background: #fafafa; letter-spacing: 0.5px; }
        .rm-table td { padding: 16px 20px; border-bottom: 1px solid #f8fafc; vertical-align: middle; }
        .rm-table tr:last-child td { border-bottom: none; }
        .rm-table tr:hover { background: #fdfcff; }

        .rm-col-number { font-size: 14px; font-weight: 600; color: #0f172a; }
        .rm-type-badge { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; }

        .rm-count { font-size: 14px; font-weight: 600; color: #0f172a; text-align: center; }

        .rm-status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
        .rm-status-badge.occupied { color: #16a34a; background: #f0fdf4; border: 1px solid #bbf7d0; }
        .rm-status-badge.partially { color: #f97316; background: #fff7ed; border: 1px solid #fed7aa; }
        .rm-status-badge.available { color: #3b82f6; background: #eff6ff; border: 1px solid #bfdbfe; }

        .rm-pagination { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-top: 1px solid #f1f5f9; background: #fff; }
        .rm-page-info { font-size: 13px; color: #64748b; }
        .rm-page-controls { display: flex; align-items: center; gap: 8px; }
        .rm-page-btn { width: 32px; height: 32px; border-radius: 8px; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; }
        .rm-page-btn:hover:not(:disabled) { background: #f8fafc; }
        .rm-page-btn.active { background: #5200FF; color: #fff; border-color: #5200FF; }
        .rm-page-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>

      <div className="rm-wrap">

        <div className="rm-layout">

          {/* Left Sidebar — branch filter, wired to the real selectedBranch/page state */}
          <div className="rm-sidebar">
            <div className="rm-sidebar-title">Branches</div>
            <div className="rm-sidebar-search">
              <Search size={14} color="#94a3b8" />
              <input type="text" placeholder="Search branches..." />
            </div>

            <div className="rm-branch-list">
              <div
                className={`rm-branch-item ${selectedBranch === 'all' ? 'active' : ''} ${isWarden ? 'pointer-events-none opacity-50' : ''}`}
                onClick={() => { if (!isWarden) { setSelectedBranch('all'); setPage(0); } }}
              >
                <div className="rm-branch-item-left">
                  <div className="rm-branch-icon" style={{ background: '#f5f3ff' }}>
                    <Building2 size={16} color="#8b5cf6" />
                  </div>
                  <span className="rm-branch-name">All Branches</span>
                </div>
              </div>

              {branches.map(branch => {
                const bgColors   = ['#eff6ff', '#dcfce7', '#ffedd5', '#f3e8ff', '#ffe4e6', '#f1f5f9'];
                const textColors = ['#3b82f6', '#22c55e', '#f97316', '#8b5cf6', '#e11d48', '#64748b'];
                const idx = branch.id % 6;
                const disabledForWarden = isWarden && !idsMatch(branch.id, getBranchId());

                return (
                  <div
                    key={branch.id}
                    className={`rm-branch-item ${selectedBranch === String(branch.id) ? 'active' : ''} ${disabledForWarden ? 'pointer-events-none opacity-50' : ''}`}
                    onClick={() => { if (!disabledForWarden) { setSelectedBranch(String(branch.id)); setPage(0); } }}
                  >
                    <div className="rm-branch-item-left">
                      <div className="rm-branch-icon" style={{ background: bgColors[idx] }}>
                        <Building2 size={16} color={textColors[idx]} />
                      </div>
                      <span className="rm-branch-name">{branch.unitName}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="rm-main">
            <div className="rm-main-header">
              <button className="rm-btn-outline"><Download size={16} /> Export</button>

              {isAdmin && (
                <Dialog open={addOpen} onOpenChange={(v) => { setAddOpen(v); if (!v) resetAddForm(); }}>
                  <DialogTrigger asChild>
                    <button className="rm-btn-primary"><Plus size={16} /> Add Room</button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Room</DialogTitle>
                      <DialogDescription>Create a new room and map it to a branch.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                      <Input placeholder="Room Number" value={roomNumber} onChange={e => setRoomNumber(e.target.value)} />
                      <Select value={hostelType} onValueChange={(v) => setHostelType(v as HostelType)}>
                        <SelectTrigger><SelectValue placeholder="Hostel Type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="AC">AC</SelectItem>
                          <SelectItem value="NON_AC">Non-AC</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input type="number" placeholder="Total Beds" value={totalBeds} onChange={e => setTotalBeds(e.target.value)} />
                      <Input type="number" placeholder="Rent per Bed (Monthly)" value={rentPerBed} onChange={e => setRentPerBed(e.target.value)} />
                      {isWarden ? (
                        <Input value={wardenBranchName} disabled className="bg-slate-50" />
                      ) : (
                        <Select value={unitId} onValueChange={(v) => { setUnitId(v); setFlatId(""); }}>
                          <SelectTrigger><SelectValue placeholder="Select Branch" /></SelectTrigger>
                          <SelectContent>
                            {branches.length > 0 ? branches.map(b => (
                              <SelectItem key={b.id} value={String(b.id)}>{b.unitName}</SelectItem>
                            )) : (
                              <div className="p-2 text-xs text-muted-foreground text-center">No branches found</div>
                            )}
                          </SelectContent>
                        </Select>
                      )}
                      <Select
                        value={flatId}
                        onValueChange={setFlatId}
                        disabled={!unitId || flatsByBranch.length === 0}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={
                            !unitId ? "Select a Branch first"
                            : flatsByBranch.length === 0 ? "No Flats Available"
                            : "Select Flat / Floor (Optional)"
                          } />
                        </SelectTrigger>
                        <SelectContent>
                          {flatsByBranch.map(f => (
                            <SelectItem key={f.id} value={String(f.id)}>{f.flatNumber}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                      <Button onClick={handleAdd} className="bg-[#5200FF] hover:bg-[#4200cc]">Save Room</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            <div className="rm-filters-row">
              <div className="rm-search-main">
                <Search size={16} color="#94a3b8" />
                <input type="text" placeholder="Search rooms..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              <button className="rm-clear-btn" onClick={() => { setSearchTerm(""); setSelectedBranch(isWarden ? String(getBranchId()) : "all"); setPage(0); }}>
                <RefreshCw size={14} /> Clear Filters
              </button>
            </div>

            <div className="rm-table-container">
              <div className="overflow-x-auto">
                <table className="rm-table">
                  <thead>
                    <tr>
                      <th>ROOM NO.</th>
                      <th>ROOM TYPE</th>
                      <th>BRANCH</th>
                      <th className="text-center">BEDS</th>
                      <th className="text-center">OCCUPIED</th>
                      <th className="text-center">AVAILABLE</th>
                      <th>STATUS</th>
                      {isAdmin && <th>ACTIONS</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={isAdmin ? 8 : 7} className="text-center py-12 text-slate-400">Loading rooms...</td></tr>
                    ) : filteredRooms.length === 0 ? (
                      <tr><td colSpan={isAdmin ? 8 : 7} className="text-center py-12 text-slate-400">No rooms found.</td></tr>
                    ) : (
                      filteredRooms.map((room: any) => {
                        const typeName  = getRoomTypeName(room.totalBeds, room.hostelType);
                        const typeColor = getRoomTypeColor(typeName);

                        return (
                          <tr key={room.id}>
                            <td><span className="rm-col-number">{room.roomNumber}</span></td>
                            <td>
                              <span className="rm-type-badge" style={{ background: typeColor.bg, color: typeColor.color }}>
                                {typeName}
                              </span>
                            </td>
                            <td>
                              <div className="rm-branch-name">{room.unitName || "-"}</div>
                            </td>
                            <td className="text-center"><span className="rm-count">{room.totalBeds}</span></td>
                            <td className="text-center"><span className="rm-count">{room.occupied}</span></td>
                            <td className="text-center"><span className="rm-count">{room.available}</span></td>
                            <td>
                              <div className={`rm-status-badge ${room.status === 'Occupied' ? 'occupied' : room.status === 'Partially Occupied' ? 'partially' : 'available'}`}>
                                <div className={`w-1.5 h-1.5 rounded-full ${room.status === 'Occupied' ? 'bg-green-500' : room.status === 'Partially Occupied' ? 'bg-orange-500' : 'bg-blue-500'}`}></div>
                                {room.status}
                              </div>
                            </td>
                            {isAdmin && (
                              <td>
                                <div className="flex gap-2">
                                  <Button
                                    size="icon"
                                    variant="outline"
                                    className="w-8 h-8 rounded-lg bg-white border-slate-200 hover:bg-slate-50 shadow-none"
                                    onClick={() => { setEditRoomData({ ...room }); setEditOpen(true); }}
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-slate-500" />
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        size="icon"
                                        variant="outline"
                                        className="w-8 h-8 rounded-lg bg-white border-slate-200 hover:bg-slate-50 shadow-none"
                                      >
                                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Room {room.roomNumber}?</AlertDialogTitle>
                                        <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(room.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rm-pagination">
                <div className="rm-page-info">
                  Showing {rooms.length === 0 ? 0 : page * pageSize + 1} to {Math.min((page + 1) * pageSize, totalCount)} of {totalCount} rooms
                </div>
                <div className="rm-page-controls">
                  <Button
                    size="icon" variant="outline" className="w-8 h-8 rounded-lg"
                    disabled={page === 0} onClick={() => setPage(p => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <button className="rm-page-btn active">{page + 1}</button>
                  {page + 1 < Math.ceil(totalCount / pageSize) && (
                    <button className="rm-page-btn" onClick={() => setPage(page + 1)}>{page + 2}</button>
                  )}
                  <Button
                    size="icon" variant="outline" className="w-8 h-8 rounded-lg"
                    disabled={(page + 1) * pageSize >= totalCount} onClick={() => setPage(p => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* EDIT DIALOG — admin only, matches the corrected version's field shape */}
        {isAdmin && (
          <Dialog open={editOpen} onOpenChange={(v) => { setEditOpen(v); if (!v) setEditRoomData(null); }}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Room</DialogTitle>
                <DialogDescription>Update room details.</DialogDescription>
              </DialogHeader>
              {editRoomData && (
                <div className="space-y-3">
                  <Input placeholder="Room Number" value={editRoomData.roomNumber} onChange={e => setEditRoomData({ ...editRoomData, roomNumber: e.target.value })} />
                  <Select value={String(editRoomData.unitId)} onValueChange={v => setEditRoomData({ ...editRoomData, unitId: Number(v), flatId: null })}>
                    <SelectTrigger><SelectValue placeholder="Select Branch" /></SelectTrigger>
                    <SelectContent>
                      {branches.map(b => (
                        <SelectItem key={b.id} value={String(b.id)}>{b.unitName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={editRoomData.flatId ? String(editRoomData.flatId) : ""}
                    onValueChange={v => setEditRoomData({ ...editRoomData, flatId: v ? Number(v) : null })}
                    disabled={!editRoomData.unitId || flatsByEditBranch.length === 0}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={
                        !editRoomData.unitId ? "Select a Branch first"
                        : flatsByEditBranch.length === 0 ? "No Flats Available"
                        : "Select Flat / Floor (Optional)"
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {flatsByEditBranch.map(f => (
                        <SelectItem key={f.id} value={String(f.id)}>{f.flatNumber}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={editRoomData.hostelType || ""} onValueChange={(v) => setEditRoomData({ ...editRoomData, hostelType: v as HostelType })}>
                    <SelectTrigger><SelectValue placeholder="Hostel Type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AC">AC</SelectItem>
                      <SelectItem value="NON_AC">Non-AC</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input type="number" placeholder="Total Beds" value={String(editRoomData.totalBeds ?? 0)} onChange={e => setEditRoomData({ ...editRoomData, totalBeds: Number(e.target.value) })} />
                  <Input type="number" placeholder="Rent per Bed (Monthly)" value={String(editRoomData.rentPerBed ?? 0)} onChange={e => setEditRoomData({ ...editRoomData, rentPerBed: Number(e.target.value) })} />
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                <Button onClick={handleEdit} className="bg-[#5200FF] hover:bg-[#4200cc]">Save Changes</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
};

export default RoomsPage;