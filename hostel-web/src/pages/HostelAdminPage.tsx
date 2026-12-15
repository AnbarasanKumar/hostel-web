import { useState, useCallback, useEffect, useRef } from "react";
import {
  getAllHostelsWithAdmins, createHostelWithAdmin, updateHostelWithAdmin,
  deleteHostelWithAdmin, updateHostelStatus, fetchAllPages, uploadHostelImages,
  getBusinessModel, saveBusinessModel,
} from "@/lib/store";
import { HostelAdmin } from "@/lib/types";
import AdminPermissionsDrawer from "@/components/AdminPermissionsDrawer";
import { usePendingUpgradeRequests, PendingRequestRow } from "@/components/HostelUpgradeRequests";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Building2, Users, Download, Filter, Plus, Pencil, Trash2, Eye, MoreVertical,
  Search, ChevronRight, ChevronLeft, ChevronDown, RefreshCw,
  FileText, ShieldCheck,
} from "lucide-react";
import {
  C,
  MIN_HOSTEL_PHOTOS,
  FormStep,
  CombinedForm,
  EMPTY_FORM,
  EMPTY_BM,
  EditCombinedForm,
  EMPTY_EDIT_FORM,
  STATUS_ACTIONS,
  EnrichedHostel,
  toBmForm,
  validateBm,
  buildBmPayload,
  formatINR,
  resolveDocumentUrl,
  normalizeHostelStatus,
  toRawHostelStatus,
  toCount,
  buildHostelAdminPayload,
  downloadCsv,
} from "@/components/hostel-admin/hostelAdminUtils";
import { PriceBadge, StatusBadge, AdminBadge } from "@/components/hostel-admin/HostelAdminBadges";
import ViewHostelDialog from "@/components/hostel-admin/ViewHostelDialog";
import HostelFormDialog from "@/components/hostel-admin/HostelFormDialog";
import HostelAdminStyles from "@/components/hostel-admin/HostelAdminStyles";
const HostelAdminPage = () => {
  const [hostels, setHostels] = useState<HostelAdmin[]>([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [cityFilter, setCityFilter] = useState("All Cities");
  const [showFilters, setShowFilters] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<CombinedForm>(EMPTY_FORM);
  const [editHostel, setEditHostel] = useState<EnrichedHostel | null>(null);
  // Super Admin -> Manage Permissions (per Hostel Admin)
  const [permHostel, setPermHostel] = useState<EnrichedHostel | null>(null);
  const [editForm, setEditForm] = useState<EditCombinedForm>(EMPTY_EDIT_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Two-page form state (1 = hostel/admin/images, 2 = business model).
  const [addStep, setAddStep] = useState<FormStep>(1);
  const [editStep, setEditStep] = useState<FormStep>(1);
  const addDialogRef = useRef<HTMLDivElement>(null);
  const editDialogRef = useRef<HTMLDivElement>(null);

  // Edit modal: the business model is fetched separately when the modal opens.
  // `bmLoaded` guards against overwriting a saved model with defaults if the fetch fails.
  const [bmLoading, setBmLoading] = useState(false);
  const [bmLoaded, setBmLoaded] = useState(false);
  const bmRequestRef = useRef(0);

  const [viewOpen, setViewOpen] = useState(false);
  const [viewHostel, setViewHostel] = useState<EnrichedHostel | null>(null);

  const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null);

  const err = (e: any, fallback: string) =>
    toast.error(e?.response?.data?.message || e?.message || fallback);

  // Scroll the dialog back to the top whenever the user moves between pages.
  useEffect(() => { addDialogRef.current?.scrollTo?.({ top: 0 }); }, [addStep]);
  useEffect(() => { editDialogRef.current?.scrollTo?.({ top: 0 }); }, [editStep]);

  // `silent` = background refresh: no full-table loading state and no error toast,
  // so counts can be re-fetched without flicker.
  // NOTE: always call as loadData() or loadData(true). If you ever pass it directly
  // as an event handler, wrap it: onClick={() => loadData()}.
  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const hList = await fetchAllPages<HostelAdmin>(
        (pg, size) => getAllHostelsWithAdmins(pg, size), 10
      );
      setHostels(hList);
    } catch {
      if (!silent) toast.error("Failed to load hostels");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Customer upgrade requests awaiting Accept / Reject (shown at the top of the list).
  const up = usePendingUpgradeRequests(() => loadData(true));

  // Re-fetch branch / room / bed / tenant counts when the user returns to this
  // tab or window (e.g. after an admin has added branches or tenants elsewhere).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") loadData(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [loadData]);

  const enrichedHostels: EnrichedHostel[] = hostels.map((h) => {
    const capacityBeds = toCount(h.capacityBeds);
    const bedPrice = Number(h.bedPrice) || 0;
    const durationMonths = Number(h.durationMonths) || 1;

    return {
      ...h,
      activeTenantCount: toCount((h as any).activeTenantCount),
      branchCount: toCount(h.branchCount),
      totalRooms: toCount(h.totalRooms),
      totalBeds: toCount(h.totalBeds),
      occupiedBeds: toCount(h.occupiedBeds),
      capacityBeds,
      bedPrice,
      durationMonths,
      totalPrice: capacityBeds * bedPrice * durationMonths,
      status: normalizeHostelStatus(h.status) || "Active",
      rawStatus: toRawHostelStatus(h.status),
      city: h.city || "—",
    };
  });

  const filteredHostels = enrichedHostels.filter(h => {
    if (searchTerm &&
        !h.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !(h.adminName || "").toLowerCase().includes(searchTerm.toLowerCase()) &&
        !(h.adminEmail || "").toLowerCase().includes(searchTerm.toLowerCase())) return false;
    if (statusFilter !== "All Status" && h.status !== statusFilter) return false;
    if (cityFilter !== "All Cities" && h.city !== cityFilter) return false;
    return true;
  });

  const q = searchTerm.trim().toLowerCase();
  const visiblePending = (statusFilter === "All Status" || statusFilter === "Pending")
    ? up.pending.filter((r) =>
        (!q || [r.hostelName, r.ownerName, r.customerName ?? "", r.customerEmail ?? ""].some((s) => s.toLowerCase().includes(q))) &&
        (cityFilter === "All Cities" || r.city === cityFilter))
    : [];

  const totalItems = filteredHostels.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedHostels = filteredHostels.slice((page - 1) * pageSize, page * pageSize);

  const cities = Array.from(new Set([...enrichedHostels.map(h => h.city), ...up.pending.map(r => r.city)].filter(c => c && c !== "—")));

  const handleExport = useCallback(() => {
    if (filteredHostels.length === 0) {
      toast.error("No hostels to export — adjust your filters and try again");
      return;
    }
    const headers = [
      "Hostel Name", "Address", "City", "Price/Bed", "Duration (Months)", "Bed Capacity", "Total Beds", "Total Price",
      "Admin Name", "Admin Email", "Admin Phone", "Admin Active",
      "Status", "Branches", "Tenants", "Rooms", "Occupied Beds",
    ];
    const rows = filteredHostels.map(h => [
      h.name,
      h.address || "",
      h.city === "—" ? "" : h.city,
      h.bedPrice,
      h.durationMonths,
      h.capacityBeds,
      h.totalBeds,
      h.totalPrice,
      h.adminName || "",
      h.adminEmail || "",
      h.adminPhone || "",
      h.adminId ? (h.adminActive ? "Yes" : "No") : "",
      h.status,
      h.branchCount,
      h.activeTenantCount,
      h.totalRooms,
      h.occupiedBeds,
    ]);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`hostels-admins-${stamp}.csv`, headers, rows);
    toast.success(`Exported ${filteredHostels.length} hostel${filteredHostels.length === 1 ? "" : "s"}`);
  }, [filteredHostels]);

  /* ---------------------------------------------------------------- */
  /* ADD                                                               */
  /* ---------------------------------------------------------------- */
  const openAdd = () => {
    setForm({ ...EMPTY_FORM, bm: { ...EMPTY_BM } });
    setAddStep(1);
    setAddOpen(true);
  };

  // Page 1 validation: hostel details, admin, images.
  const validateAddPage1 = (): string | null => {
    if (!form.name.trim())         return "Hostel name required";
    if (!form.address.trim())      return "Address required";
    if (!form.city.trim())         return "City required";
    if (!form.totalBeds || Number(form.totalBeds) <= 0) return "Total beds required";
    if (!form.duration)            return "Duration required";
    if (!form.bedPrice || Number(form.bedPrice) <= 0) return "Price per bed is required";
    if (!form.adminName.trim())    return "Admin name required";
    if (!/^\d{10}$/.test(form.adminPhone)) return "Admin phone must be 10 digits";
    if (!form.adminEmail.trim())   return "Admin email required";
    // Require at least MIN_HOSTEL_PHOTOS hostel gallery photos before creating.
    if (form.photos.length < MIN_HOSTEL_PHOTOS) {
      return `Please add at least ${MIN_HOSTEL_PHOTOS} hostel photos`;
    }
    return null;
  };

  const handleAddNext = () => {
    const e = validateAddPage1();
    if (e) { toast.error(e); return; }
    setAddStep(2);
  };

  const handleAdd = async () => {
    // Re-check page 1 (in case something was changed), then page 2.
    const page1Error = validateAddPage1();
    if (page1Error) { toast.error(page1Error); setAddStep(1); return; }
    const bmError = validateBm(form.bm);
    if (bmError) { toast.error(bmError); return; }

    setSubmitting(true);
    try {
      const payload = buildHostelAdminPayload({
        name: form.name, address: form.address, city: form.city,
        totalBeds: Number(form.totalBeds), durationMonths: Number(form.duration),
        bedPrice: Number(form.bedPrice),
        adminName: form.adminName, adminPhone: form.adminPhone,
        adminEmail: form.adminEmail,
      }, form.document);
      const created = await createHostelWithAdmin(payload);
      const createdId = (created as any).id as number;

      try {
        await uploadHostelImages(createdId, form.photos);
      } catch {
        toast.error("Hostel created, but photo upload failed — you can add photos later from Edit");
      }

      // Save the business model for the new hostel.
      try {
        await saveBusinessModel(buildBmPayload(createdId, form.bm));
      } catch {
        toast.error("Hostel created, but the business model could not be saved — set it again from Edit");
      }

      toast.success("Hostel created — login details emailed to the admin");
      setForm({ ...EMPTY_FORM, bm: { ...EMPTY_BM } });
      setAddStep(1);
      setAddOpen(false);
      loadData();
    } catch (e: any) { err(e, "Create failed"); }
    finally { setSubmitting(false); }
  };

  /* ---------------------------------------------------------------- */
  /* EDIT                                                              */
  /* ---------------------------------------------------------------- */
  const openEdit = (h: EnrichedHostel) => {
    setEditHostel(h);
    setEditForm({
      name: h.name, address: h.address, city: h.city || "",
      totalBeds: h.capacityBeds ? String(h.capacityBeds) : "",
      duration: h.durationMonths ? String(h.durationMonths) : "",
      document: null,
      bedPrice: h.bedPrice ? String(h.bedPrice) : "",
      adminName: h.adminName || "", adminPhone: h.adminPhone || "", adminEmail: h.adminEmail || "",
      adminPassword: "",
      photos: [],
      bm: { ...EMPTY_BM },
    });
    setEditStep(1);
    setEditOpen(true);

    // Load this hostel's saved business model (ignore stale responses).
    const reqId = ++bmRequestRef.current;
    setBmLoading(true);
    setBmLoaded(false);
    getBusinessModel(h.id)
      .then((m) => {
        if (bmRequestRef.current !== reqId) return;
        setEditForm((p) => ({ ...p, bm: toBmForm(m) }));
        setBmLoaded(true);
      })
      .catch(() => {
        if (bmRequestRef.current !== reqId) return;
        toast.error("Failed to load business model — it will not be changed on save");
      })
      .finally(() => {
        if (bmRequestRef.current === reqId) setBmLoading(false);
      });
  };

  // Page 1 validation for Edit.
  const validateEditPage1 = (): string | null => {
    if (!editHostel) return "No hostel selected";
    if (!editForm.name.trim())    return "Hostel name required";
    if (!editForm.address.trim()) return "Address required";
    if (!editForm.city.trim())    return "City required";
    if (!editForm.totalBeds || Number(editForm.totalBeds) <= 0) return "Total beds required";
    if (!editForm.duration)       return "Duration required";
    if (!editForm.bedPrice || Number(editForm.bedPrice) <= 0) return "Price per bed is required";
    if (!editForm.adminName.trim()) return "Admin name required";
    if (!/^\d{10}$/.test(editForm.adminPhone)) return "Admin phone must be 10 digits";
    if (!editForm.adminEmail.trim()) return "Admin email required";

    const existingBedFloor = Math.max(editHostel.capacityBeds || 0, editHostel.totalBeds || 0);
    if (existingBedFloor > 0 && Number(editForm.totalBeds) < existingBedFloor) {
      return `Cannot reduce the bed limit to ${editForm.totalBeds} because ${existingBedFloor} beds have already been created. The bed limit must be at least ${existingBedFloor}.`;
    }

    return null;
  };

  const handleEditNext = () => {
    const e = validateEditPage1();
    if (e) { toast.error(e); return; }
    setEditStep(2);
  };

  const handleEdit = async () => {
    if (!editHostel) return;

    const page1Error = validateEditPage1();
    if (page1Error) { toast.error(page1Error); setEditStep(1); return; }

    // Only validate/save the business model if it was loaded successfully.
    if (bmLoaded) {
      const bmError = validateBm(editForm.bm);
      if (bmError) { toast.error(bmError); return; }
    }

    setSubmitting(true);
    try {
      const payload = buildHostelAdminPayload({
        name: editForm.name, address: editForm.address, city: editForm.city,
        totalBeds: Number(editForm.totalBeds), durationMonths: Number(editForm.duration),
        bedPrice: Number(editForm.bedPrice),
        adminName: editForm.adminName, adminPhone: editForm.adminPhone,
        adminEmail: editForm.adminEmail,
        adminPassword: editForm.adminPassword || undefined,
      }, editForm.document);
      await updateHostelWithAdmin(editHostel.id, payload);

      // Additive photo upload (appends to the existing gallery).
      if (editForm.photos.length > 0) {
        try {
          await uploadHostelImages(editHostel.id, editForm.photos);
        } catch {
          toast.error("Hostel updated, but photo upload failed");
        }
      }

      if (bmLoaded) {
        try {
          await saveBusinessModel(buildBmPayload(editHostel.id, editForm.bm));
        } catch (e: any) {
          toast.error(e?.response?.data?.message ?? "Hostel updated, but the business model could not be saved");
        }
      }

      toast.success("Hostel updated");
      setEditOpen(false);
      setEditHostel(null);
      setEditStep(1);
      loadData();
    } catch (e: any) { err(e, "Update failed"); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteHostelWithAdmin(id);
      toast.success("Hostel deleted");
      loadData();
    } catch (e: any) { err(e, "Delete failed — a hostel with branches assigned to it cannot be deleted"); }
  };

  const handleStatusChange = async (h: EnrichedHostel, status: "ACTIVE" | "INACTIVE" | "SUSPENDED") => {
    if (h.rawStatus === status) return;
    setStatusUpdatingId(h.id);
    try {
      await updateHostelStatus(h.id, status);
      toast.success(`${h.name} marked ${normalizeHostelStatus(status)}`);
      loadData();
    } catch (e: any) {
      err(e, "Failed to update hostel status");
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const openView = (h: EnrichedHostel) => { setViewHostel(h); setViewOpen(true); };

  return (
    <>
      <HostelAdminStyles colors={C} />

      <div className="h-wrap">
        <div className="h-panel">
          <div className="h-panel-header">
            <div className="h-panel-title">All Hostels</div>
            <div className="h-panel-actions">
              <button
                type="button"
                className={`h-btn-outline ${showFilters ? "active" : ""}`}
                onClick={() => setShowFilters(v => !v)}
                aria-pressed={showFilters}
                title={showFilters ? "Hide filters" : "Show filters"}
              >
                <Filter size={16} aria-hidden="true" /> Filter
              </button>
              <button type="button" className="h-btn-outline" onClick={handleExport}>
                <Download size={16} aria-hidden="true" /> Export
              </button>
              <button type="button" className="h-btn-primary" onClick={openAdd}>
                <Plus size={16} aria-hidden="true" /> Add Hostel
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="h-filters">
              <div className="h-search-box">
                <Search size={16} color={C.muted} aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search hostels or admins..."
                  aria-label="Search hostels or admins"
                  value={searchTerm}
                  onChange={e => { setSearchTerm(e.target.value); setPage(1); }}
                />
              </div>

              <div className="h-filter-group">
                <div className="h-filter-label">Status</div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className="h-filter-select" aria-label={`Filter by status: ${statusFilter}`}>
                      {statusFilter} <ChevronDown size={14} color={C.muted} aria-hidden="true" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {["All Status", "Pending", "Active", "Inactive", "Suspended"].map(s => (
                      <DropdownMenuItem key={s} onClick={() => { setStatusFilter(s); setPage(1); }}>{s}</DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="h-filter-group">
                <div className="h-filter-label">City</div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className="h-filter-select" aria-label={`Filter by city: ${cityFilter}`}>
                      {cityFilter} <ChevronDown size={14} color={C.muted} aria-hidden="true" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {["All Cities", ...cities].map(c => (
                      <DropdownMenuItem key={c} onClick={() => { setCityFilter(c!); setPage(1); }}>{c}</DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <button type="button" className="h-clear-filters" onClick={() => {
                setSearchTerm(""); setStatusFilter("All Status"); setCityFilter("All Cities"); setPage(1);
              }}>
                <RefreshCw size={14} aria-hidden="true" /> Clear Filters
              </button>
            </div>
          )}

          {/* Table View */}
          <div className="h-table-wrap">
            <table className="h-table">
              <thead>
                <tr>
                  <th>Hostel & Location</th>
                  <th>Pricing & Duration</th>
                  <th>Assigned Admin</th>
                  <th>Beds / Capacity</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: 32, color: C.muted }}>
                      Loading hostels...
                    </td>
                  </tr>
                ) : paginatedHostels.length === 0 && visiblePending.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: 32, color: C.muted }}>
                      No hostels found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  <>
                  {page === 1 && visiblePending.map((r) => (
                    <PendingRequestRow key={`req-${r.id}`} r={r}
                      onAccept={() => up.openApprove(r)} onReject={() => up.openReject(r)} />
                  ))}
                  {paginatedHostels.map((h, idx) => {
                    const iconBg = ["#eff6ff", "#f0fdf4", "#fef3c7"][idx % 3];
                    const iconColor = ["#2563eb", "#16a34a", "#d97706"][idx % 3];
                    return (
                      <tr key={h.id}>
                        <td>
                          <div className="h-cell-hostel">
                            <div className="h-cell-icon" style={{ background: iconBg }}>
                              <Building2 size={20} color={iconColor} aria-hidden="true" />
                            </div>
                            <div>
                              <div className="h-cell-name">{h.name}</div>
                              <div className="h-cell-sub">
                                {h.city} • {h.address}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>
                            <PriceBadge bedPrice={h.bedPrice} />
                            <div className="h-cell-sub" style={{ marginTop: 4 }}>
                              {h.durationMonths} month{h.durationMonths === 1 ? "" : "s"} plan
                            </div>
                          </div>
                        </td>
                        <td>
                          <AdminBadge hostel={h} />
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: "#0f172a" }}>
                            {h.occupiedBeds} / {h.capacityBeds || h.totalBeds} occupied
                          </div>
                          <div className="h-cell-sub">
                            {h.totalRooms} room{h.totalRooms === 1 ? "" : "s"} total
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={h.status} />
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div className="h-actions" style={{ justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="h-action-btn"
                              title="View Details"
                              aria-label={`View details for ${h.name}`}
                              onClick={() => openView(h)}
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              className="h-action-btn"
                              title="Edit Hostel"
                              aria-label={`Edit ${h.name}`}
                              onClick={() => openEdit(h)}
                            >
                              <Pencil size={15} />
                            </button>
                            {h.adminId ? (
                              <button
                                type="button"
                                className="h-action-btn"
                                title="Manage Permissions"
                                aria-label={`Manage permissions for the admin of ${h.name}`}
                                onClick={() => setPermHostel(h)}
                              >
                                <ShieldCheck size={15} />
                              </button>
                            ) : null}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  className="h-action-btn"
                                  title="More actions"
                                  aria-label={`More actions for ${h.name}`}
                                  disabled={statusUpdatingId === h.id}
                                >
                                  <MoreVertical size={15} />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {h.adminId ? (
                                  <>
                                    <DropdownMenuItem onClick={() => setPermHostel(h)}>
                                      <ShieldCheck size={14} style={{ marginRight: 8 }} aria-hidden="true" />
                                      Manage Permissions
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                  </>
                                ) : null}
                                {STATUS_ACTIONS.map(action => (
                                  <DropdownMenuItem
                                    key={action.status}
                                    onClick={() => handleStatusChange(h, action.status)}
                                    disabled={h.rawStatus === action.status}
                                  >
                                    <action.icon size={14} style={{ color: action.color, marginRight: 8 }} aria-hidden="true" />
                                    {action.label}
                                  </DropdownMenuItem>
                                ))}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleDelete(h.id)}
                                  style={{ color: C.danger }}
                                >
                                  <Trash2 size={14} style={{ marginRight: 8 }} aria-hidden="true" />
                                  Delete Hostel
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  </>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <nav className="h-pagination" aria-label="Hostel list pagination">
            <div className="h-page-info">
              Showing <strong>{totalItems === 0 ? 0 : (page - 1) * pageSize + 1}</strong> to{" "}
              <strong>{Math.min(page * pageSize, totalItems)}</strong> of <strong>{totalItems}</strong> hostels
            </div>
            <div className="h-page-controls">
              <button
                type="button"
                className="h-page-btn"
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    className={`h-page-btn ${page === pageNum ? "active" : ""}`}
                    aria-label={`Page ${pageNum}`}
                    aria-current={page === pageNum ? "page" : undefined}
                    onClick={() => setPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                type="button"
                className="h-page-btn"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </nav>
        </div>
      </div>

      <ViewHostelDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        hostel={viewHostel}
      />

      <HostelFormDialog
        mode="add"
        open={addOpen}
        onOpenChange={setAddOpen}
        dialogRef={addDialogRef}
        step={addStep}
        onStepChange={setAddStep}
        form={form}
        setForm={setForm}
        submitting={submitting}
        onNext={handleAddNext}
        onSubmit={handleAdd}
      />

      <HostelFormDialog
        mode="edit"
        open={editOpen}
        onOpenChange={setEditOpen}
        dialogRef={editDialogRef}
        step={editStep}
        onStepChange={setEditStep}
        form={editForm}
        setForm={setEditForm}
        editHostel={editHostel}
        bmLoading={bmLoading}
        bmLoaded={bmLoaded}
        submitting={submitting}
        onNext={handleEditNext}
        onSubmit={handleEdit}
      />
      {up.dialogs}

      <AdminPermissionsDrawer
        open={!!permHostel}
        onOpenChange={(o) => { if (!o) setPermHostel(null); }}
        adminId={permHostel?.adminId ?? null}
        hostelName={permHostel?.name}
      />
    </>
  );
};

export default HostelAdminPage;
