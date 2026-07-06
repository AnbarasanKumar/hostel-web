// // src/pages/SuperAdminPage.tsx
// import { useEffect, useState } from "react";
// import {
//   createAdmin, getAllAdmins, deleteAdmin, activateAdmin, deactivateAdmin, updateAdmin,
//   getHostels, fetchAllPages,
// } from "@/lib/store";
// import { Admin, Hostel } from "@/lib/types";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Badge } from "@/components/ui/badge";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import {
//   Dialog, DialogContent, DialogHeader, DialogTitle
// } from "@/components/ui/dialog";
// import {
//   Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
// } from "@/components/ui/select";
// import { toast } from "sonner";
// import { Plus, Pencil, Trash2, ShieldCheck, ShieldOff } from "lucide-react";

// // Local request interface tracking the extended fields.
// // hostelId is REQUIRED on create — the backend rejects admin creation
// // without a hostel assignment ("A hostel must be assigned when creating
// // an admin"). It's what every ADMIN's screens (e.g. Branch page) get
// // scoped to after login.
// interface ExtendedAdminRequest {
//   email: string;
//   password: string;
//   name: string;
//   phone: string;
//   hostelId: number | null;
// }

// export default function SuperAdminPage() {
//   const [admins, setAdmins] = useState<any[]>([]); // Typed as any or extended Admin instance
//   const [total, setTotal] = useState(0);
//   const [page, setPage] = useState(0);
//   const [loading, setLoading] = useState(false);
//   const [dialogOpen, setDialogOpen] = useState(false);
//   const [editTarget, setEditTarget] = useState<any | null>(null);
//   const [form, setForm] = useState<ExtendedAdminRequest>({ email: "", password: "", name: "", phone: "", hostelId: null });
//   const [hostels, setHostels] = useState<Hostel[]>([]);

//   const load = async () => {
//     setLoading(true);
//     try {
//       const res = await getAllAdmins(page, 10);
//       setAdmins(res.content);
//       setTotal(res.totalElements);
//     } catch {
//       toast.error("Failed to load admins");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => { load(); }, [page]);

//   // Load the list of hostels for the "Assign Hostel" dropdown — every
//   // admin must be scoped to exactly one hostel.
//   useEffect(() => {
//     fetchAllPages<Hostel>((pg, size) => getHostels(pg, size))
//       .then(setHostels)
//       .catch(() => toast.error("Failed to load hostels"));
//   }, []);

//   const openCreate = () => {
//     setEditTarget(null);
//     setForm({ email: "", password: "", name: "", phone: "", hostelId: null });
//     setDialogOpen(true);
//   };

//   const openEdit = (admin: any) => {
//     setEditTarget(admin);
//     setForm({
//       email: admin.email,
//       password: "",
//       name: admin.name || "",
//       phone: admin.phone || "",
//       hostelId: admin.hostelId ?? null,
//     });
//     setDialogOpen(true);
//   };

//   const handleSubmit = async () => {
//     if (!form.hostelId) {
//       toast.error("Please select a hostel to assign this admin to");
//       return;
//     }
//     try {
//       if (editTarget) {
//         await updateAdmin(editTarget.id, form);
//         toast.success("Admin updated");
//       } else {
//         await createAdmin(form);
//         toast.success("Admin created");
//       }
//       setDialogOpen(false);
//       load();
//     } catch (e: any) {
//       toast.error(e?.response?.data?.message || "Operation failed");
//     }
//   };

//   const handleDelete = async (id: number) => {
//     if (!confirm("Delete this admin?")) return;
//     try {
//       await deleteAdmin(id);
//       toast.success("Admin deleted");
//       load();
//     } catch {
//       toast.error("Delete failed");
//     }
//   };

//   const handleToggle = async (admin: Admin) => {
//     try {
//       if (admin.active) {
//         await deactivateAdmin(admin.id);
//         toast.success("Admin deactivated");
//       } else {
//         await activateAdmin(admin.id);
//         toast.success("Admin activated");
//       }
//       load();
//     } catch {
//       toast.error("Toggle failed");
//     }
//   };

//   return (
//     <div className="p-8 max-w-7xl mx-auto space-y-8 bg-background min-h-screen">
//       {/* Top Header Row */}
//       <div className="flex items-center justify-between border-b pb-5">
//         <div>
//           <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Admin Management</h1>
//           <p className="text-sm text-muted-foreground mt-1">Manage and provision administrator credentials for the platform.</p>
//         </div>
//         <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md shadow-sm transition-colors">
//           <Plus className="h-4 w-4 mr-2" /> Create Admin
//         </Button>
//       </div>

//       {/* Table Card container */}
//       <Card className="border border-slate-200/80 shadow-sm bg-white rounded-xl overflow-hidden">
//         <CardHeader className="border-b bg-slate-50/50 px-6 py-4">
//           <CardTitle className="text-lg font-medium text-slate-800">All Admins ({total})</CardTitle>
//         </CardHeader>
//         <CardContent className="p-0">
//           {loading ? (
//             <div className="flex items-center justify-center p-12">
//               <p className="text-sm font-medium text-muted-foreground animate-pulse">Loading admins data...</p>
//             </div>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="w-full text-left border-collapse">
//                 <thead>
//                   <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/70">
//                     <th className="py-3.5 px-6 w-20">ID</th>
//                     <th className="py-3.5 px-6">Profile Details</th>
//                     <th className="py-3.5 px-6">Email Address</th>
//                     <th className="py-3.5 px-6">Assigned Hostel</th>
//                     <th className="py-3.5 px-6 w-32">Status</th>
//                     <th className="py-3.5 px-6 w-40 text-right">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
//                   {admins.map((admin, index) => (
//                     <tr key={admin.id} className="hover:bg-slate-50/50 transition-colors">
//                       <td className="py-4 px-6 font-medium text-slate-400">
//                         {page * 10 + index + 1}
//                       </td>
//                       <td className="py-4 px-6">
//                         <div className="font-semibold text-slate-900">{admin.name || "—"}</div>
//                         <div className="text-xs text-muted-foreground">{admin.phone || "—"}</div>
//                       </td>
//                       <td className="py-4 px-6 font-medium text-slate-900">{admin.email}</td>
//                       <td className="py-4 px-6">
//                         {admin.hostelName ? (
//                           <span className="text-slate-700">{admin.hostelName}</span>
//                         ) : (
//                           <span className="text-amber-600 text-xs font-medium">Unassigned</span>
//                         )}
//                       </td>
//                       <td className="py-4 px-6">
//                         <Badge 
//                           className={`px-2.5 py-0.5 rounded-full text-xs font-medium border uppercase tracking-wide ${
//                             admin.active 
//                               ? "bg-blue-50 text-blue-600 border-blue-200" 
//                               : "bg-slate-100 text-slate-600 border-slate-200"
//                           }`}
//                         >
//                           {admin.active ? "Active" : "Inactive"}
//                         </Badge>
//                       </td>
//                       <td className="py-4 px-6 text-right">
//                         <div className="flex gap-1.5 justify-end items-center">
//                           <Button 
//                             size="icon" 
//                             variant="ghost" 
//                             className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200"
//                             onClick={() => openEdit(admin)}
//                             title="Edit Admin"
//                           >
//                             <Pencil className="h-4 w-4" />
//                           </Button>
//                           <Button
//                             size="icon"
//                             variant="ghost"
//                             className="h-8 w-8 text-slate-500 hover:bg-slate-100 border border-transparent hover:border-slate-200"
//                             onClick={() => handleToggle(admin)}
//                             title={admin.active ? "Deactivate" : "Activate"}
//                           >
//                             {admin.active ? (
//                               <ShieldOff className="h-4 w-4 text-red-400 hover:text-red-600" />
//                             ) : (
//                               <ShieldCheck className="h-4 w-4 text-emerald-400 hover:text-emerald-600" />
//                             )}
//                           </Button>
//                           <Button
//                             size="icon"
//                             variant="ghost"
//                             className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100"
//                             onClick={() => handleDelete(admin.id)}
//                             title="Delete Admin"
//                           >
//                             <Trash2 className="h-4 w-4" />
//                           </Button>
//                         </div>
//                       </td>
//                     </tr>
//                   ))}
//                   {admins.length === 0 && (
//                     <tr>
//                       <td colSpan={6} className="py-10 text-center text-slate-400">
//                         No administrators found.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           )}

//           {/* Pagination Area */}
//           <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 bg-slate-50/30">
//             <div className="text-xs text-slate-500 font-medium">
//               Showing <span className="font-semibold text-slate-700">{admins.length}</span> rows
//             </div>
//             <div className="flex gap-2">
//               <Button
//                 size="sm" 
//                 variant="outline"
//                 className="h-8 text-xs px-3 font-medium bg-white text-slate-700 border-slate-200 hover:bg-slate-50 disabled:opacity-50"
//                 disabled={page === 0}
//                 onClick={() => setPage(p => p - 1)}
//               >
//                 Prev
//               </Button>
//               <Button
//                 size="sm" 
//                 variant="outline"
//                 className="h-8 text-xs px-3 font-medium bg-white text-slate-700 border-slate-200 hover:bg-slate-50 disabled:opacity-50"
//                 disabled={(page + 1) * 10 >= total}
//                 onClick={() => setPage(p => p + 1)}
//               >
//                 Next
//               </Button>
//             </div>
//           </div>
//         </CardContent>
//       </Card>

//       {/* Create / Edit Dialog */}
//       <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
//         <DialogContent className="sm:max-w-[425px] p-6 rounded-xl border border-slate-200 shadow-xl">
//           <DialogHeader className="space-y-1.5">
//             <DialogTitle className="text-xl font-semibold text-slate-900">
//               {editTarget ? "Edit Admin Details" : "Create New Admin"}
//             </DialogTitle>
//           </DialogHeader>
//           <div className="space-y-4 pt-4">
//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Full Name</label>
//               <Input
//                 placeholder="John Doe"
//                 value={form.name}
//                 onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
//                 className="focus-visible:ring-blue-500 border-slate-200"
//               />
//             </div>
//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Phone Number</label>
//               <Input
//                 placeholder="9876543210"
//                 value={form.phone}
//                 onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
//                 className="focus-visible:ring-blue-500 border-slate-200"
//               />
//             </div>
//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Email Address</label>
//               <Input
//                 placeholder="name@example.com"
//                 value={form.email}
//                 onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
//                 className="focus-visible:ring-blue-500 border-slate-200"
//               />
//             </div>
//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Password</label>
//               <Input
//                 type="password"
//                 placeholder={editTarget ? "•••••••• (leave blank to keep unchanged)" : "••••••••"}
//                 value={form.password}
//                 onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
//                 className="focus-visible:ring-blue-500 border-slate-200"
//               />
//             </div>
//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Assigned Hostel</label>
//               <Select
//                 value={form.hostelId != null ? String(form.hostelId) : undefined}
//                 onValueChange={(v) => setForm(f => ({ ...f, hostelId: Number(v) }))}
//               >
//                 <SelectTrigger className="focus:ring-blue-500 border-slate-200">
//                   <SelectValue placeholder="Select Hostel" />
//                 </SelectTrigger>
//                 <SelectContent>
//                   {hostels.map((h) => (
//                     <SelectItem key={h.id} value={String(h.id)}>{h.name}</SelectItem>
//                   ))}
//                 </SelectContent>
//               </Select>
//               <p className="text-xs text-muted-foreground pt-1">
//                 This admin's screens (Branch page, dashboard, etc.) will be scoped to this hostel.
//               </p>
//             </div>
//             <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 mt-6">
//               <Button variant="outline" className="border-slate-200 text-slate-700" onClick={() => setDialogOpen(false)}>
//                 Cancel
//               </Button>
//               <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 text-white px-4">
//                 {editTarget ? "Save Changes" : "Create Admin"}
//               </Button>
//             </div>
//           </div>
//         </DialogContent>
//       </Dialog>
//     </div>
//   );
// }















































// src/pages/SuperAdminPage.tsx
import { useEffect, useState } from "react";
import {
  createAdmin, getAllAdmins, deleteAdmin, activateAdmin, deactivateAdmin, updateAdmin,
  getHostels, fetchAllPages,
} from "@/lib/store";
import { Admin, Hostel } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, ShieldCheck, ShieldOff, Search } from "lucide-react";

// Local request interface tracking the extended fields.
interface ExtendedAdminRequest {
  email: string;
  password: string;
  name: string;
  phone: string;
  hostelId: number | null;
}

export default function SuperAdminPage() {
  const [admins, setAdmins] = useState<any[]>([]); 
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<any | null>(null);
  const [form, setForm] = useState<ExtendedAdminRequest>({ email: "", password: "", name: "", phone: "", hostelId: null });
  const [hostels, setHostels] = useState<Hostel[]>([]);
  
  // State tracking the hostel search term inside the dropdown
  const [hostelSearch, setHostelSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await getAllAdmins(page, 10);
      setAdmins(res.content);
      setTotal(res.totalElements);
    } catch {
      toast.error("Failed to load admins");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  useEffect(() => {
    fetchAllPages<Hostel>((pg, size) => getHostels(pg, size))
      .then(setHostels)
      .catch(() => toast.error("Failed to load hostels"));
  }, []);

  // Clear search whenever the dialog state shifts
  useEffect(() => {
    if (!dialogOpen) {
      setHostelSearch("");
    }
  }, [dialogOpen]);

  const openCreate = () => {
    setEditTarget(null);
    setForm({ email: "", password: "", name: "", phone: "", hostelId: null });
    setDialogOpen(true);
  };

  const openEdit = (admin: any) => {
    setEditTarget(admin);
    setForm({
      email: admin.email,
      password: "",
      name: admin.name || "",
      phone: admin.phone || "",
      hostelId: admin.hostelId ?? null,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.hostelId) {
      toast.error("Please select a hostel to assign this admin to");
      return;
    }
    try {
      if (editTarget) {
        await updateAdmin(editTarget.id, form);
        toast.success("Admin updated");
      } else {
        await createAdmin(form);
        toast.success("Admin created");
      }
      setDialogOpen(false);
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Operation failed");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this admin?")) return;
    try {
      await deleteAdmin(id);
      toast.success("Admin deleted");
      load();
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleToggle = async (admin: Admin) => {
    try {
      if (admin.active) {
        await deactivateAdmin(admin.id);
        toast.success("Admin deactivated");
      } else {
        await activateAdmin(admin.id);
        toast.success("Admin activated");
      }
      load();
    } catch {
      toast.error("Toggle failed");
    }
  };

  // Filter hostels based on user text entry
  const filteredHostels = hostels.filter((h) =>
    h.name.toLowerCase().includes(hostelSearch.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 bg-background min-h-screen">
      {/* Top Header Row */}
      <div className="flex items-center justify-between border-b pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Admin Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage and provision administrator credentials for the platform.</p>
        </div>
        <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md shadow-sm transition-colors">
          <Plus className="h-4 w-4 mr-2" /> Create Admin
        </Button>
      </div>

      {/* Table Card container */}
      <Card className="border border-slate-200/80 shadow-sm bg-white rounded-xl overflow-hidden">
        <CardHeader className="border-b bg-slate-50/50 px-6 py-4">
          <CardTitle className="text-lg font-medium text-slate-800">All Admins ({total})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <p className="text-sm font-medium text-muted-foreground animate-pulse">Loading admins data...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                    <th className="py-3.5 px-6 w-20">ID</th>
                    <th className="py-3.5 px-6">Profile Details</th>
                    <th className="py-3.5 px-6">Email Address</th>
                    <th className="py-3.5 px-6">Assigned Hostel</th>
                    <th className="py-3.5 px-6 w-32">Status</th>
                    <th className="py-3.5 px-6 w-40 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {admins.map((admin, index) => (
                    <tr key={admin.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6 font-medium text-slate-400">
                        {page * 10 + index + 1}
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-900">{admin.name || "—"}</div>
                        <div className="text-xs text-muted-foreground">{admin.phone || "—"}</div>
                      </td>
                      <td className="py-4 px-6 font-medium text-slate-900">{admin.email}</td>
                      <td className="py-4 px-6">
                        {admin.hostelName ? (
                          <span className="text-slate-700">{admin.hostelName}</span>
                        ) : (
                          <span className="text-amber-600 text-xs font-medium">Unassigned</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <Badge 
                          className={`px-2.5 py-0.5 rounded-full text-xs font-medium border uppercase tracking-wide ${
                            admin.active 
                              ? "bg-blue-50 text-blue-600 border-blue-200" 
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {admin.active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex gap-1.5 justify-end items-center">
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200"
                            onClick={() => openEdit(admin)}
                            title="Edit Admin"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-slate-500 hover:bg-slate-100 border border-transparent hover:border-slate-200"
                            onClick={() => handleToggle(admin)}
                            title={admin.active ? "Deactivate" : "Activate"}
                          >
                            {admin.active ? (
                              <ShieldOff className="h-4 w-4 text-red-400 hover:text-red-600" />
                            ) : (
                              <ShieldCheck className="h-4 w-4 text-emerald-400 hover:text-emerald-600" />
                            )}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100"
                            onClick={() => handleDelete(admin.id)}
                            title="Delete Admin"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {admins.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No administrators found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Area */}
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 bg-slate-50/30">
            <div className="text-xs text-slate-500 font-medium">
              Showing <span className="font-semibold text-slate-700">{admins.length}</span> rows
            </div>
            <div className="flex gap-2">
              <Button
                size="sm" 
                variant="outline"
                className="h-8 text-xs px-3 font-medium bg-white text-slate-700 border-slate-200 hover:bg-slate-50 disabled:opacity-50"
                disabled={page === 0}
                onClick={() => setPage(p => p - 1)}
              >
                Prev
              </Button>
              <Button
                size="sm" 
                variant="outline"
                className="h-8 text-xs px-3 font-medium bg-white text-slate-700 border-slate-200 hover:bg-slate-50 disabled:opacity-50"
                disabled={(page + 1) * 10 >= total}
                onClick={() => setPage(p => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[425px] p-6 rounded-xl border border-slate-200 shadow-xl">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-xl font-semibold text-slate-900">
              {editTarget ? "Edit Admin Details" : "Create New Admin"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Full Name</label>
              <Input
                placeholder="John Doe"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="focus-visible:ring-blue-500 border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Phone Number</label>
              <Input
                placeholder="9876543210"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                className="focus-visible:ring-blue-500 border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Email Address</label>
              <Input
                placeholder="name@example.com"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="focus-visible:ring-blue-500 border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Password</label>
              <Input
                type="password"
                placeholder={editTarget ? "•••••••• (leave blank to keep unchanged)" : "••••••••"}
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                className="focus-visible:ring-blue-500 border-slate-200"
              />
            </div>
            
            {/* Searchable Assigned Hostel Section */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Assigned Hostel</label>
              <Select
                value={form.hostelId != null ? String(form.hostelId) : undefined}
                onValueChange={(v) => setForm(f => ({ ...f, hostelId: Number(v) }))}
              >
                <SelectTrigger className="focus:ring-blue-500 border-slate-200">
                  <SelectValue placeholder="Select Hostel" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {/* Embedded Search Bar */}
                  <div className="flex items-center px-2 py-1.5 border-b border-slate-100 sticky top-0 bg-white z-10">
                    <Search className="h-3.5 w-3.5 text-slate-400 mr-2 shrink-0" />
                    <input
                      type="text"
                      placeholder="Search hostel..."
                      value={hostelSearch}
                      onChange={(e) => setHostelSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()} // Prevents spacebar or keys from closing menu
                      className="w-full text-xs bg-transparent outline-none border-none py-0.5 text-slate-800 placeholder-slate-400"
                    />
                  </div>
                  
                  {/* Filtered Dropdown Options */}
                  <div className="pt-1">
                    {filteredHostels.map((h) => (
                      <SelectItem key={h.id} value={String(h.id)}>
                        {h.name}
                      </SelectItem>
                    ))}
                    {filteredHostels.length === 0 && (
                      <p className="text-[11px] text-slate-400 text-center py-3">
                        No matches found
                      </p>
                    )}
                  </div>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground pt-1">
                This admin's screens (Branch page, dashboard, etc.) will be scoped to this hostel.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 mt-6">
              <Button variant="outline" className="border-slate-200 text-slate-700" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 text-white px-4">
                {editTarget ? "Save Changes" : "Create Admin"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}