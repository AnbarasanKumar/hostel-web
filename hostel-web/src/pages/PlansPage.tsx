// import { useState, useEffect, useCallback } from "react";
// import { getHostels, getPlans, createPlan, updatePlan, deletePlan, assignHostelPlan } from "@/lib/store";
// import { Hostel, Plan, PlanRequest } from "@/lib/types";
// import {
//   Dialog, DialogContent, DialogHeader, DialogTitle
// } from "@/components/ui/dialog";
// import {
//   Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
// } from "@/components/ui/select";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { toast } from "sonner";
// import {
//   Layers, CheckCircle2, Clock, IndianRupee, Filter, Plus,
//   Crown, Star, Zap, Eye, Edit2, Trash2, MoreVertical,
//   ChevronLeft, ChevronRight, ChevronDown, Users, X,
// } from "lucide-react";

// // ── Icon/color fallback for plans without a stored icon (backend only
// // stores colorHex + name; we map a sensible icon client-side) ──────────
// const ICONS = [Zap, Star, Crown, Layers];
// const iconForIndex = (i: number) => ICONS[i % ICONS.length];

// // Maps the stored billingPeriod value to what's shown next to the price
// // (e.g. "/ 3 Months" instead of the raw "/ Quarter").
// const billingPeriodLabel = (period: string) =>
//   period === "Month" ? "Month" : period === "Quarter" ? "3 Months" : period === "Year" ? "Year" : period;

// const emptyForm: PlanRequest = {
//   name: "",
//   price: 0,
//   billingPeriod: "Month",
//   durationLabel: "1 Month",
//   description: "",
//   hostelLimit: 1, // Fixed — Admin ↔ Hostel is always 1:1, so this is not editable
//   branchLimit: null, // FIX: was 2 — now null so "Create New Plan" starts blank
//                       // and shows the "Unlimited" placeholder instead of a
//                       // pre-filled "2". Matches how Edit already treats
//                       // null as unlimited (value={form.branchLimit ?? ""}).
//   features: [],
//   status: "Active",
//   colorHex: "#3b82f6",
// };

// export default function PlansPage() {
//   // ── Plans (real, backend-persisted) ───────────────────────────────
//   const [plans, setPlans] = useState<Plan[]>([]);
//   const [plansLoading, setPlansLoading] = useState(true);
//   const [plansTotal, setPlansTotal] = useState(0);
//   const [page, setPage] = useState(0);
//   const pageSize = 10;

//   // ── Hostels + their assigned plan (from hostel.plan / hostel.planId,
//   // returned by backend — no local mock distribution anymore) ────────
//   const [hostels, setHostels] = useState<Hostel[]>([]);
//   const [hostelsLoading, setHostelsLoading] = useState(true);

//   const [viewPlan, setViewPlan] = useState<Plan | null>(null);

//   // ── Create / Edit dialog ───────────────────────────────────────────
//   const [dialogOpen, setDialogOpen] = useState(false);
//   const [editTarget, setEditTarget] = useState<Plan | null>(null);
//   const [form, setForm] = useState<PlanRequest>(emptyForm);
//   const [featureInput, setFeatureInput] = useState("");
//   const [saving, setSaving] = useState(false);

//   // ── Load plans from backend ────────────────────────────────────────
//   const loadPlans = useCallback(async () => {
//     setPlansLoading(true);
//     try {
//       const res = await getPlans(page, pageSize);
//       setPlans(res.content);
//       setPlansTotal(res.totalElements);
//     } catch {
//       toast.error("Failed to load plans");
//     } finally {
//       setPlansLoading(false);
//     }
//   }, [page]);

//   // ── Load hostels (plan assignment comes straight from hostel.plan) ──
//   const loadHostels = useCallback(async () => {
//     setHostelsLoading(true);
//     try {
//       const res = await getHostels(0, 100);
//       setHostels(res.content || []);
//     } catch {
//       toast.error("Failed to load hostels");
//     } finally {
//       setHostelsLoading(false);
//     }
//   }, []);

//   useEffect(() => { loadPlans(); }, [loadPlans]);
//   useEffect(() => { loadHostels(); }, [loadHostels]);

//   // ── Derived stats (from real plan data) ────────────────────────────
//   const activeCount = plans.filter(p => p.status === "Active").length;
//   const inactiveCount = plans.filter(p => p.status !== "Active").length;
//   const startingPrice = plans.length
//     ? `₹${Math.min(...plans.map(p => p.price)).toLocaleString("en-IN")}`
//     : "₹0";

//   // ── Assign / change a hostel's plan (persisted via API) ────────────
//   const handleUpgrade = async (hostelId: number, planId: number, planName: string) => {
//     const prev = hostels;
//     // optimistic update
//     setHostels(hs => hs.map(h => h.id === hostelId ? { ...h, plan: planName, planId } : h));
//     try {
//       await assignHostelPlan(hostelId, planId);
//       toast.success(`Hostel plan updated to ${planName}`);
//     } catch {
//       setHostels(prev); // rollback on failure
//       toast.error("Failed to update hostel plan");
//     }
//   };

//   // ── Create / Edit dialog helpers ────────────────────────────────────
//   const openCreate = () => {
//     setEditTarget(null);
//     setForm(emptyForm);
//     setFeatureInput("");
//     setDialogOpen(true);
//   };

//   const openEdit = (plan: Plan) => {
//     setEditTarget(plan);
//     setForm({
//       name: plan.name,
//       price: plan.price,
//       billingPeriod: plan.billingPeriod,
//       durationLabel: plan.durationLabel,
//       description: plan.description || "",
//       hostelLimit: 1, // FIX: Admin ↔ Hostel is always 1:1 — hostelLimit is not
//                        // a real scaling knob, so it's forced to 1 regardless of
//                        // whatever was previously stored. Branch Limit below is
//                        // the actual per-plan scaling lever.
//       branchLimit: plan.branchLimit,
//       tenantLimit: plan.tenantLimit,
//       features: plan.features,
//       status: plan.status,
//       colorHex: plan.colorHex || "#3b82f6",
//     });
//     setFeatureInput("");
//     setDialogOpen(true);
//   };

//   const addFeature = () => {
//     const val = featureInput.trim();
//     if (!val) return;
//     setForm(f => ({ ...f, features: [...f.features, val] }));
//     setFeatureInput("");
//   };

//   const removeFeature = (idx: number) => {
//     setForm(f => ({ ...f, features: f.features.filter((_, i) => i !== idx) }));
//   };

//   const handleSubmit = async () => {
//     if (!form.name.trim()) { toast.error("Plan name is required"); return; }
//     if (form.price < 0) { toast.error("Price must be 0 or more"); return; }
//     if (form.features.length === 0) { toast.error("Add at least one feature"); return; }

//     setSaving(true);
//     try {
//       if (editTarget) {
//         await updatePlan(editTarget.id, form);
//         toast.success("Plan updated");
//       } else {
//         await createPlan(form);
//         toast.success("Plan created");
//       }
//       setDialogOpen(false);
//       loadPlans();
//     } catch (e: any) {
//       toast.error(e?.response?.data?.message || "Failed to save plan");
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDelete = async (plan: Plan) => {
//     const inUse = hostels.some(h => (h as any).planId === plan.id || (h as any).plan === plan.name);
//     if (inUse && !confirm(`"${plan.name}" is assigned to one or more hostels. Delete anyway?`)) return;
//     if (!inUse && !confirm(`Delete "${plan.name}"?`)) return;

//     try {
//       await deletePlan(plan.id);
//       toast.success("Plan deleted");
//       loadPlans();
//     } catch (e: any) {
//       toast.error(e?.response?.data?.message || "Failed to delete plan");
//     }
//   };

//   const totalPages = Math.max(1, Math.ceil(plansTotal / pageSize));

//   return (
//     <>
//       <style>{`
//         @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
//         .plans-wrap { font-family: 'Inter', sans-serif; width: 100%; max-width: 100%; }
//         .plans-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
//         @media (max-width: 1100px) { .plans-stats { grid-template-columns: repeat(2, 1fr); } }
//         .plans-stat-card { background: #fff; border-radius: 12px; padding: 16px; display: flex; align-items: center; gap: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #f1f5f9; }
//         .plans-stat-icon-wrapper { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
//         .plans-stat-content { display: flex; flex-direction: column; }
//         .plans-stat-title { font-size: 11px; color: #64748b; font-weight: 500; margin-bottom: 4px; }
//         .plans-stat-value { font-size: 22px; font-weight: 700; color: #0f172a; line-height: 1; margin-bottom: 4px; }
//         .plans-stat-subtext { font-size: 11px; color: #94a3b8; font-weight: 400; }

//         .plans-panel { background: #fff; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #f1f5f9; overflow: hidden; }
//         .plans-header-row { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; gap: 16px; }
//         .plans-panel-title { font-size: 16px; font-weight: 700; color: #0f172a; }
//         .plans-actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }

//         .plans-filter-btn { display: flex; align-items: center; gap: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 14px; height: 36px; font-size: 12px; color: #475569; font-weight: 500; cursor: pointer; }
//         .plans-add-btn { background: #3b82f6; color: #fff; border: none; border-radius: 8px; padding: 0 14px; height: 36px; font-size: 12px; font-weight: 500; display: flex; align-items: center; gap: 6px; cursor: pointer; transition: background 0.2s; }
//         .plans-add-btn:hover { background: #2563eb; }
//         .plans-add-btn:disabled { opacity: .6; cursor: not-allowed; }

//         .plans-table-wrapper { overflow-x: auto; width: 100%; }
//         .plans-table { width: 100%; border-collapse: collapse; min-width: 900px; }
//         .plans-table th { padding: 14px 20px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #94a3b8; background: #fff; border-bottom: 1px solid #f1f5f9; letter-spacing: 0.5px; }
//         .plans-table td { padding: 16px 20px; vertical-align: middle; border-bottom: 1px solid #f1f5f9; }
//         .plans-table tr:hover td { background: #f8fafc; }

//         .plan-type-badge { display: inline-flex; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; }
//         .plan-status { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; padding: 4px 8px; border-radius: 4px; }
//         .plan-status.active { color: #22c55e; background: #f0fdf4; }
//         .plan-status.inactive { color: #94a3b8; background: #f1f5f9; }
//         .plan-status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

//         /* Action buttons — padding:0 + explicit svg rules so the icon can
//            never collapse to zero size or get swallowed by inherited styles. */
//         .plan-action-btn { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; color: #94a3b8; cursor: pointer; margin-right: 6px; padding: 0; }
//         .plan-action-btn svg { display: block; flex-shrink: 0; pointer-events: none; }
//         .plan-action-btn:hover { background: #f8fafc; color: #475569; }
//         .plan-action-btn.danger:hover { background: #fef2f2; color: #ef4444; border-color: #fecaca; }

//         .plans-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; flex-wrap: wrap; gap: 12px; }
//         .plans-footer-text { font-size: 12px; color: #64748b; }
//         .plans-pagination { display: flex; align-items: center; gap: 6px; }
//         /* FIX: same icon-collapse bug as .plan-action-btn — the prev/next
//            chevron buttons had no svg protection rule, so ChevronLeft /
//            ChevronRight were collapsing to zero size, rendering as empty
//            boxes flanking the page number instead of "‹ 1 ›". */
//         .plans-page-btn { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; border: 1px solid #e2e8f0; background: #fff; color: #64748b; font-size: 12px; font-weight: 500; cursor: pointer; padding: 0; }
//         .plans-page-btn svg { display: block; flex-shrink: 0; pointer-events: none; }
//         .plans-page-btn:disabled { color: #cbd5e1; cursor: default; }
//         .plans-page-btn.active { border-color: #8b5cf6; color: #8b5cf6; }

//         .feature-chip { display: inline-flex; align-items: center; gap: 6px; background: #f1f5f9; color: #334155; border-radius: 6px; padding: 4px 8px; font-size: 12px; }
//         .feature-chip button { background: none; border: none; cursor: pointer; color: #94a3b8; display: flex; }
//         .feature-chip button:hover { color: #ef4444; }

//         .plans-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 20px; color: #94a3b8; font-size: 13px; gap: 10px; }
//       `}</style>

//       <div className="plans-wrap">
//         {/* ── Stats ───────────────────────────────────── */}
//         <div className="plans-stats">
//           <div className="plans-stat-card">
//             <div className="plans-stat-icon-wrapper" style={{ background: "#f3e8ff" }}>
//               <Layers size={20} color="#a855f7" />
//             </div>
//             <div className="plans-stat-content">
//               <span className="plans-stat-title">Total Plans</span>
//               <span className="plans-stat-value">{plansLoading ? "—" : plans.length}</span>
//               <span className="plans-stat-subtext">All Plans</span>
//             </div>
//           </div>

//           <div className="plans-stat-card">
//             <div className="plans-stat-icon-wrapper" style={{ background: "#dcfce7" }}>
//               <CheckCircle2 size={20} color="#22c55e" />
//             </div>
//             <div className="plans-stat-content">
//               <span className="plans-stat-title">Active Plans</span>
//               <span className="plans-stat-value">{plansLoading ? "—" : activeCount}</span>
//               <span className="plans-stat-subtext">Currently Active</span>
//             </div>
//           </div>

//           <div className="plans-stat-card">
//             <div className="plans-stat-icon-wrapper" style={{ background: "#ffedd5" }}>
//               <Clock size={20} color="#f97316" />
//             </div>
//             <div className="plans-stat-content">
//               <span className="plans-stat-title">Inactive Plans</span>
//               <span className="plans-stat-value">{plansLoading ? "—" : inactiveCount}</span>
//               <span className="plans-stat-subtext">Not Active</span>
//             </div>
//           </div>

//           <div className="plans-stat-card">
//             <div className="plans-stat-icon-wrapper" style={{ background: "#e0f2fe" }}>
//               <IndianRupee size={20} color="#0ea5e9" />
//             </div>
//             <div className="plans-stat-content">
//               <span className="plans-stat-title">Starting Price</span>
//               <span className="plans-stat-value">{plansLoading ? "—" : startingPrice}</span>
//               <span className="plans-stat-subtext">Lowest Plan Price</span>
//             </div>
//           </div>
//         </div>

//         {/* ── Table Area ──────────────────────────────── */}
//         <div className="plans-panel">
//           <div className="plans-header-row">
//             <div className="plans-panel-title">All Plans</div>
//             <div className="plans-actions">
//               <button type="button" className="plans-filter-btn">
//                 <Filter size={14} /> Filter
//               </button>
//               <button type="button" className="plans-add-btn" onClick={openCreate}>
//                 <Plus size={14} /> Create New Plan
//               </button>
//             </div>
//           </div>

//           <div className="plans-table-wrapper">
//             {plansLoading ? (
//               <div className="plans-empty">Loading plans…</div>
//             ) : plans.length === 0 ? (
//               <div className="plans-empty">
//                 <Layers size={28} color="#cbd5e1" />
//                 No plans created yet.
//                 <button type="button" className="plans-add-btn" onClick={openCreate}>
//                   <Plus size={14} /> Create your first plan
//                 </button>
//               </div>
//             ) : (
//               <table className="plans-table">
//                 <thead>
//                   <tr>
//                     <th>Plan Name</th>
//                     <th>Plan Type</th>
//                     <th>Price</th>
//                     <th>Duration</th>
//                     <th>Limits</th>
//                     <th>Status</th>
//                     <th style={{ textAlign: 'center' }}>Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {plans.map((row, i) => {
//                     const Icon = iconForIndex(i);
//                     const color = row.colorHex || "#3b82f6";
//                     const bg = color + "1a"; // light tint
//                     return (
//                       <tr key={row.id}>
//                         <td>
//                           <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
//                             <div style={{ width: 36, height: 36, borderRadius: 8, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
//                               <Icon size={16} color={color} />
//                             </div>
//                             <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
//                               <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{row.name} Plan</span>
//                               <span style={{ fontSize: 11, color: "#64748b" }}>{row.description}</span>
//                             </div>
//                           </div>
//                         </td>
//                         <td>
//                           <span className="plan-type-badge" style={{ background: bg, color }}>{row.name}</span>
//                         </td>
//                         <td>
//                           <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 13, color: "#0f172a", fontWeight: 700, whiteSpace: "nowrap" }}>
//                             <span>₹{row.price.toLocaleString("en-IN")}</span>
//                             <span style={{ color: "#94a3b8", fontWeight: 400, fontSize: 11 }}>/ {billingPeriodLabel(row.billingPeriod)}</span>
//                           </div>
//                         </td>
//                         <td style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>
//                           {row.durationLabel}
//                         </td>
//                         {/* Limits column — shows both hostel count cap and
//                             branch-per-hostel cap (Plan.branchLimit), enforced
//                             server-side in BranchServiceImpl.createUnit */}
//                         <td style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>
//                           <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
//                             <span>1 Hostel</span>
//                             <span style={{ color: "#94a3b8" }}>
//                               {row.branchLimit == null ? "Unlimited branches" : `${row.branchLimit} branch${row.branchLimit > 1 ? "es" : ""}/hostel`}
//                             </span>
//                           </div>
//                         </td>
//                         <td>
//                           <div className={`plan-status ${row.status === "Active" ? "active" : "inactive"}`}>
//                             <div className="plan-status-dot" /> {row.status}
//                           </div>
//                         </td>
//                         <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
//                           <button type="button" className="plan-action-btn" onClick={() => setViewPlan(row)} title="View Customers">
//                             <Eye size={12} />
//                           </button>
//                           <button type="button" className="plan-action-btn" onClick={() => openEdit(row)} title="Edit Plan">
//                             <Edit2 size={12} />
//                           </button>
//                           <button type="button" className="plan-action-btn danger" style={{ marginRight: 0 }} onClick={() => handleDelete(row)} title="Delete Plan">
//                             <Trash2 size={12} />
//                           </button>
//                         </td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             )}
//           </div>

//           {!plansLoading && plans.length > 0 && (
//             <div className="plans-footer">
//               <span className="plans-footer-text">
//                 Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, plansTotal)} of {plansTotal} plans
//               </span>
//               <div className="plans-pagination">
//                 <button type="button" className="plans-page-btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
//                   <ChevronLeft size={14} />
//                 </button>
//                 <button type="button" className="plans-page-btn active">{page + 1}</button>
//                 <button type="button" className="plans-page-btn" disabled={page + 1 >= totalPages} onClick={() => setPage(p => p + 1)}>
//                   <ChevronRight size={14} />
//                 </button>
//               </div>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* ════ View Plan Customers Dialog ════ */}
//       <Dialog open={!!viewPlan} onOpenChange={(open) => !open && setViewPlan(null)}>
//         <DialogContent className="sm:max-w-[600px] rounded-2xl border border-slate-200 shadow-2xl p-0 overflow-hidden">
//           <DialogHeader className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
//             <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
//               <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
//                 <Users size={18} />
//               </span>
//               Customers in {viewPlan?.name} Plan
//             </DialogTitle>
//           </DialogHeader>

//           <div className="max-h-[60vh] overflow-y-auto px-6 py-4 bg-white">
//             {viewPlan && (
//               <div className="space-y-4">
//                 {hostelsLoading ? (
//                   <div className="text-center py-8 text-slate-500 text-sm">Loading hostels…</div>
//                 ) : hostels.filter(h => (h as any).planId === viewPlan.id || (h as any).plan === viewPlan.name).length === 0 ? (
//                   <div className="text-center py-8 text-slate-500 text-sm">
//                     No hostels are currently subscribed to this plan.
//                   </div>
//                 ) : (
//                   hostels
//                     .filter(h => (h as any).planId === viewPlan.id || (h as any).plan === viewPlan.name)
//                     .map(h => (
//                       <div key={h.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-white hover:border-indigo-100 hover:shadow-sm transition-all group">
//                         <div className="flex items-center gap-3">
//                           <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold text-sm">
//                             {h.name.substring(0, 2).toUpperCase()}
//                           </div>
//                           <div>
//                             <div className="font-semibold text-sm text-slate-900">{h.name}</div>
//                             <div className="text-xs text-slate-500 mt-0.5">{h.address || "No address provided"}</div>
//                           </div>
//                         </div>

//                         <div className="flex items-center gap-3">
//                           <Select
//                             value={String((h as any).planId ?? "")}
//                             onValueChange={(val) => {
//                               const target = plans.find(p => String(p.id) === val);
//                               if (target) handleUpgrade(h.id, target.id, target.name);
//                             }}
//                           >
//                             <SelectTrigger className="w-[140px] h-9 text-xs font-medium border-slate-200">
//                               <SelectValue placeholder="Select Plan" />
//                             </SelectTrigger>
//                             <SelectContent>
//                               {plans.map(p => (
//                                 <SelectItem key={p.id} value={String(p.id)} className="text-xs">
//                                   {p.name}
//                                 </SelectItem>
//                               ))}
//                             </SelectContent>
//                           </Select>
//                         </div>
//                       </div>
//                     ))
//                 )}
//               </div>
//             )}
//           </div>
//         </DialogContent>
//       </Dialog>

//       {/* ════ Create / Edit Plan Dialog ════ */}
//       <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
//         <DialogContent className="sm:max-w-[480px] rounded-2xl border border-slate-200 shadow-2xl">
//           <DialogHeader>
//             <DialogTitle className="text-lg font-semibold text-slate-900">
//               {editTarget ? "Edit Plan" : "Create New Plan"}
//             </DialogTitle>
//           </DialogHeader>

//           <div className="space-y-4 pt-2 max-h-[65vh] overflow-y-auto pr-1">
//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Plan Name</label>
//               <Input
//                 placeholder="e.g. Professional"
//                 value={form.name}
//                 onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
//                 className="border-slate-200 focus-visible:ring-indigo-500"
//               />
//             </div>

//             <div className="grid grid-cols-2 gap-3">
//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">Price (₹)</label>
//                 <Input
//                   type="number"
//                   min={0}
//                   value={form.price}
//                   onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))}
//                   className="border-slate-200 focus-visible:ring-indigo-500"
//                 />
//               </div>
//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">Billing Period</label>
//                 <Select
//                   value={form.billingPeriod}
//                   onValueChange={v => setForm(f => ({
//                     ...f,
//                     billingPeriod: v,
//                     durationLabel: v === "Month" ? "1 Month" : v === "Quarter" ? "3 Months" : "1 Year",
//                   }))}
//                 >
//                   <SelectTrigger className="border-slate-200 focus:ring-indigo-500">
//                     <SelectValue />
//                   </SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="Month">Month</SelectItem>
//                     <SelectItem value="Quarter">3 Months</SelectItem>
//                     <SelectItem value="Year">Year</SelectItem>
//                   </SelectContent>
//                 </Select>
//               </div>
//             </div>

//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Description</label>
//               <Input
//                 placeholder="Short description shown on the plan card"
//                 value={form.description}
//                 onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
//                 className="border-slate-200 focus-visible:ring-indigo-500"
//               />
//             </div>

//             <div className="grid grid-cols-2 gap-3">
//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">Hostel Limit</label>
//                 <Input
//                   type="number"
//                   value={1}
//                   disabled
//                   readOnly
//                   className="border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
//                 />
//                 <span className="text-[11px] text-slate-400">Fixed — 1 hostel per admin</span>
//               </div>

//               {/* Branch Limit per Hostel. Maps to Plan.branchLimit, enforced
//                   server-side in BranchServiceImpl.createUnit when an ADMIN
//                   tries to create another branch under their hostel.
//                   form.branchLimit is null by default now (see emptyForm),
//                   so this correctly renders the "Unlimited" placeholder on
//                   create instead of a pre-filled "2". */}
//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">Branch Limit / Hostel</label>
//                 <Input
//                   type="number"
//                   min={0}
//                   placeholder="Unlimited"
//                   value={form.branchLimit ?? ""}
//                   onChange={e => setForm(f => ({ ...f, branchLimit: e.target.value === "" ? null : Number(e.target.value) }))}
//                   className="border-slate-200 focus-visible:ring-indigo-500"
//                 />
//                 <span className="text-[11px] text-slate-400">Blank = unlimited</span>
//               </div>
//             </div>

//             <div className="space-y-1">
//               <label className="text-xs font-semibold text-slate-600">Features</label>
//               <div className="flex gap-2">
//                 <Input
//                   placeholder="Add a feature and press Enter"
//                   value={featureInput}
//                   onChange={e => setFeatureInput(e.target.value)}
//                   onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }}
//                   className="border-slate-200 focus-visible:ring-indigo-500"
//                 />
//                 <Button type="button" variant="outline" onClick={addFeature} className="border-slate-200">Add</Button>
//               </div>
//               {form.features.length > 0 && (
//                 <div className="flex flex-wrap gap-2 pt-2">
//                   {form.features.map((feat, idx) => (
//                     <span key={idx} className="feature-chip">
//                       {feat}
//                       <button type="button" onClick={() => removeFeature(idx)}><X size={12} /></button>
//                     </span>
//                   ))}
//                 </div>
//               )}
//             </div>

//             <div className="grid grid-cols-2 gap-3">
//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">Status</label>
//                 <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as "Active" | "Inactive" }))}>
//                   <SelectTrigger className="border-slate-200 focus:ring-indigo-500">
//                     <SelectValue />
//                   </SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="Active">Active</SelectItem>
//                     <SelectItem value="Inactive">Inactive</SelectItem>
//                   </SelectContent>
//                 </Select>
//               </div>
//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">Accent Color</label>
//                 <Input
//                   type="color"
//                   value={form.colorHex}
//                   onChange={e => setForm(f => ({ ...f, colorHex: e.target.value }))}
//                   className="border-slate-200 h-9 p-1"
//                 />
//               </div>
//             </div>

//             <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 mt-2">
//               <Button variant="outline" className="border-slate-200 text-slate-700" onClick={() => setDialogOpen(false)} disabled={saving}>
//                 Cancel
//               </Button>
//               <Button onClick={handleSubmit} className="bg-indigo-600 hover:bg-indigo-700 text-white" disabled={saving}>
//                 {saving ? "Saving…" : editTarget ? "Save Changes" : "Create Plan"}
//               </Button>
//             </div>
//           </div>
//         </DialogContent>
//       </Dialog>
//     </>
//   );
// }













































































import { useState, useEffect, useCallback } from "react";
import { getHostels, getPlans, createPlan, updatePlan, deletePlan, assignHostelPlan, updatePlanStatus } from "@/lib/store";
import { Hostel, Plan, PlanRequest } from "@/lib/types";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Layers, CheckCircle2, Clock, IndianRupee, Filter, Plus,
  Crown, Star, Zap, Eye, Edit2, Trash2, MoreVertical,
  ChevronLeft, ChevronRight, ChevronDown, Users, X,
} from "lucide-react";

// ── Icon/color fallback for plans without a stored icon (backend only
// stores colorHex + name; we map a sensible icon client-side) ──────────
const ICONS = [Zap, Star, Crown, Layers];
const iconForIndex = (i: number) => ICONS[i % ICONS.length];

// Maps the stored billingPeriod value to what's shown next to the price
// (e.g. "/ 3 Months" instead of the raw "/ Quarter").
const billingPeriodLabel = (period: string) =>
  period === "Month" ? "Month" : period === "Quarter" ? "3 Months" : period === "Year" ? "Year" : period;

const emptyForm: PlanRequest = {
  name: "",
  price: 0,
  billingPeriod: "Month",
  durationLabel: "1 Month",
  description: "",
  hostelLimit: 1, // Fixed — Admin ↔ Hostel is always 1:1, so this is not editable
  branchLimit: null, // null so "Create New Plan" starts blank and shows the
                      // "Unlimited" placeholder instead of a pre-filled value.
  features: [],
  status: "Active",
  colorHex: "#3b82f6",
};

export default function PlansPage() {
  // ── Plans (real, backend-persisted) ───────────────────────────────
  const [plans, setPlans] = useState<Plan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansTotal, setPlansTotal] = useState(0);
  const [page, setPage] = useState(0);
  const pageSize = 10;

  // ── Hostels + their assigned plan (from hostel.plan / hostel.planId,
  // returned by backend — no local mock distribution anymore) ────────
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [hostelsLoading, setHostelsLoading] = useState(true);

  const [viewPlan, setViewPlan] = useState<Plan | null>(null);

  // ── Create / Edit dialog ───────────────────────────────────────────
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Plan | null>(null);
  const [form, setForm] = useState<PlanRequest>(emptyForm);
  const [featureInput, setFeatureInput] = useState("");
  const [saving, setSaving] = useState(false);

  // ── Status toggle (Active <-> Inactive) — quick action, separate from
  // the full Edit dialog. Tracks which row is mid-request so we can
  // disable just that badge and show a "Updating…" state. ─────────────
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // ── Load plans from backend ────────────────────────────────────────
  const loadPlans = useCallback(async () => {
    setPlansLoading(true);
    try {
      const res = await getPlans(page, pageSize);
      setPlans(res.content);
      setPlansTotal(res.totalElements);
    } catch {
      toast.error("Failed to load plans");
    } finally {
      setPlansLoading(false);
    }
  }, [page]);

  // ── Load hostels (plan assignment comes straight from hostel.plan) ──
  const loadHostels = useCallback(async () => {
    setHostelsLoading(true);
    try {
      const res = await getHostels(0, 100);
      setHostels(res.content || []);
    } catch {
      toast.error("Failed to load hostels");
    } finally {
      setHostelsLoading(false);
    }
  }, []);

  useEffect(() => { loadPlans(); }, [loadPlans]);
  useEffect(() => { loadHostels(); }, [loadHostels]);

  // ── Derived stats (from real plan data) ────────────────────────────
  const activeCount = plans.filter(p => p.status === "Active").length;
  const inactiveCount = plans.filter(p => p.status !== "Active").length;
  const startingPrice = plans.length
    ? `₹${Math.min(...plans.map(p => p.price)).toLocaleString("en-IN")}`
    : "₹0";

  // ── Assign / change a hostel's plan (persisted via API) ────────────
  const handleUpgrade = async (hostelId: number, planId: number, planName: string) => {
    const prev = hostels;
    // optimistic update
    setHostels(hs => hs.map(h => h.id === hostelId ? { ...h, plan: planName, planId } : h));
    try {
      await assignHostelPlan(hostelId, planId);
      toast.success(`Hostel plan updated to ${planName}`);
    } catch {
      setHostels(prev); // rollback on failure
      toast.error("Failed to update hostel plan");
    }
  };

  // ── Toggle a plan's status (Active <-> Inactive) ────────────────────
  // Hits PATCH /api/plans/:id/status via updatePlanStatus() in store.ts,
  // which already round-trips to PlanController#updatePlanStatus ->
  // PlanServiceImpl#updateStatus. Optimistic UI update with rollback on
  // failure, same pattern as handleUpgrade above.
  const handleToggleStatus = async (plan: Plan) => {
    const nextStatus: "Active" | "Inactive" = plan.status === "Active" ? "Inactive" : "Active";
    const prevPlans = plans;

    setTogglingId(plan.id);
    setPlans(ps => ps.map(p => p.id === plan.id ? { ...p, status: nextStatus } : p));

    try {
      await updatePlanStatus(plan.id, nextStatus);
      toast.success(`"${plan.name}" marked ${nextStatus}`);
    } catch (e: any) {
      setPlans(prevPlans); // rollback on failure
      toast.error(e?.response?.data?.message || "Failed to update plan status");
    } finally {
      setTogglingId(null);
    }
  };

  // ── Create / Edit dialog helpers ────────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    setForm(emptyForm);
    setFeatureInput("");
    setDialogOpen(true);
  };

  const openEdit = (plan: Plan) => {
    setEditTarget(plan);
    setForm({
      name: plan.name,
      price: plan.price,
      billingPeriod: plan.billingPeriod,
      durationLabel: plan.durationLabel,
      description: plan.description || "",
      hostelLimit: 1, // FIX: Admin ↔ Hostel is always 1:1 — hostelLimit is not
                       // a real scaling knob, so it's forced to 1 regardless of
                       // whatever was previously stored. Branch Limit below is
                       // the actual per-plan scaling lever.
      branchLimit: plan.branchLimit,
      tenantLimit: plan.tenantLimit,
      features: plan.features,
      status: plan.status,
      colorHex: plan.colorHex || "#3b82f6",
    });
    setFeatureInput("");
    setDialogOpen(true);
  };

  const addFeature = () => {
    const val = featureInput.trim();
    if (!val) return;
    setForm(f => ({ ...f, features: [...f.features, val] }));
    setFeatureInput("");
  };

  const removeFeature = (idx: number) => {
    setForm(f => ({ ...f, features: f.features.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error("Plan name is required"); return; }
    if (form.price < 0) { toast.error("Price must be 0 or more"); return; }
    if (form.features.length === 0) { toast.error("Add at least one feature"); return; }

    setSaving(true);
    try {
      if (editTarget) {
        await updatePlan(editTarget.id, form);
        toast.success("Plan updated");
      } else {
        await createPlan(form);
        toast.success("Plan created");
      }
      setDialogOpen(false);
      loadPlans();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to save plan");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (plan: Plan) => {
    const inUse = hostels.some(h => (h as any).planId === plan.id || (h as any).plan === plan.name);
    if (inUse && !confirm(`"${plan.name}" is assigned to one or more hostels. Delete anyway?`)) return;
    if (!inUse && !confirm(`Delete "${plan.name}"?`)) return;

    try {
      await deletePlan(plan.id);
      toast.success("Plan deleted");
      loadPlans();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to delete plan");
    }
  };

  const totalPages = Math.max(1, Math.ceil(plansTotal / pageSize));

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        .plans-wrap { font-family: 'Inter', sans-serif; width: 100%; max-width: 100%; }
        .plans-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
        @media (max-width: 1100px) { .plans-stats { grid-template-columns: repeat(2, 1fr); } }
        .plans-stat-card { background: #fff; border-radius: 12px; padding: 16px; display: flex; align-items: center; gap: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #f1f5f9; }
        .plans-stat-icon-wrapper { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .plans-stat-content { display: flex; flex-direction: column; }
        .plans-stat-title { font-size: 11px; color: #64748b; font-weight: 500; margin-bottom: 4px; }
        .plans-stat-value { font-size: 22px; font-weight: 700; color: #0f172a; line-height: 1; margin-bottom: 4px; }
        .plans-stat-subtext { font-size: 11px; color: #94a3b8; font-weight: 400; }

        .plans-panel { background: #fff; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); border: 1px solid #f1f5f9; overflow: hidden; }
        .plans-header-row { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; gap: 16px; }
        .plans-panel-title { font-size: 16px; font-weight: 700; color: #0f172a; }
        .plans-actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }

        .plans-filter-btn { display: flex; align-items: center; gap: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 14px; height: 36px; font-size: 12px; color: #475569; font-weight: 500; cursor: pointer; }
        .plans-add-btn { background: #3b82f6; color: #fff; border: none; border-radius: 8px; padding: 0 14px; height: 36px; font-size: 12px; font-weight: 500; display: flex; align-items: center; gap: 6px; cursor: pointer; transition: background 0.2s; }
        .plans-add-btn:hover { background: #2563eb; }
        .plans-add-btn:disabled { opacity: .6; cursor: not-allowed; }

        .plans-table-wrapper { overflow-x: auto; width: 100%; }
        .plans-table { width: 100%; border-collapse: collapse; min-width: 900px; }
        .plans-table th { padding: 14px 20px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #94a3b8; background: #fff; border-bottom: 1px solid #f1f5f9; letter-spacing: 0.5px; }
        .plans-table td { padding: 16px 20px; vertical-align: middle; border-bottom: 1px solid #f1f5f9; }
        .plans-table tr:hover td { background: #f8fafc; }

        .plan-type-badge { display: inline-flex; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; }

        /* Status badge is now an interactive toggle button (was a plain
           <div>). Reset button chrome, keep the pill look, add a subtle
           hover/disabled state so it reads as clickable without being loud. */
        .plan-status { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; padding: 4px 8px; border-radius: 4px; border: 1px solid transparent; cursor: pointer; font-family: inherit; transition: filter 0.15s, opacity 0.15s; }
        .plan-status:hover:not(:disabled) { filter: brightness(0.96); }
        .plan-status:disabled { cursor: wait; opacity: 0.7; }
        .plan-status.active { color: #22c55e; background: #f0fdf4; }
        .plan-status.inactive { color: #94a3b8; background: #f1f5f9; }
        .plan-status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex-shrink: 0; }

        /* Action buttons — padding:0 + explicit svg rules so the icon can
           never collapse to zero size or get swallowed by inherited styles. */
        .plan-action-btn { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; color: #94a3b8; cursor: pointer; margin-right: 6px; padding: 0; }
        .plan-action-btn svg { display: block; flex-shrink: 0; pointer-events: none; }
        .plan-action-btn:hover { background: #f8fafc; color: #475569; }
        .plan-action-btn.danger:hover { background: #fef2f2; color: #ef4444; border-color: #fecaca; }

        .plans-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; flex-wrap: wrap; gap: 12px; }
        .plans-footer-text { font-size: 12px; color: #64748b; }
        .plans-pagination { display: flex; align-items: center; gap: 6px; }
        /* FIX: same icon-collapse bug as .plan-action-btn — the prev/next
           chevron buttons had no svg protection rule, so ChevronLeft /
           ChevronRight were collapsing to zero size, rendering as empty
           boxes flanking the page number instead of "‹ 1 ›". */
        .plans-page-btn { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; border: 1px solid #e2e8f0; background: #fff; color: #64748b; font-size: 12px; font-weight: 500; cursor: pointer; padding: 0; }
        .plans-page-btn svg { display: block; flex-shrink: 0; pointer-events: none; }
        .plans-page-btn:disabled { color: #cbd5e1; cursor: default; }
        .plans-page-btn.active { border-color: #8b5cf6; color: #8b5cf6; }

        .feature-chip { display: inline-flex; align-items: center; gap: 6px; background: #f1f5f9; color: #334155; border-radius: 6px; padding: 4px 8px; font-size: 12px; }
        .feature-chip button { background: none; border: none; cursor: pointer; color: #94a3b8; display: flex; }
        .feature-chip button:hover { color: #ef4444; }

        .plans-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 20px; color: #94a3b8; font-size: 13px; gap: 10px; }
      `}</style>

      <div className="plans-wrap">
        {/* ── Stats ───────────────────────────────────── */}
        <div className="plans-stats">
          <div className="plans-stat-card">
            <div className="plans-stat-icon-wrapper" style={{ background: "#f3e8ff" }}>
              <Layers size={20} color="#a855f7" />
            </div>
            <div className="plans-stat-content">
              <span className="plans-stat-title">Total Plans</span>
              <span className="plans-stat-value">{plansLoading ? "—" : plans.length}</span>
              <span className="plans-stat-subtext">All Plans</span>
            </div>
          </div>

          <div className="plans-stat-card">
            <div className="plans-stat-icon-wrapper" style={{ background: "#dcfce7" }}>
              <CheckCircle2 size={20} color="#22c55e" />
            </div>
            <div className="plans-stat-content">
              <span className="plans-stat-title">Active Plans</span>
              <span className="plans-stat-value">{plansLoading ? "—" : activeCount}</span>
              <span className="plans-stat-subtext">Currently Active</span>
            </div>
          </div>

          <div className="plans-stat-card">
            <div className="plans-stat-icon-wrapper" style={{ background: "#ffedd5" }}>
              <Clock size={20} color="#f97316" />
            </div>
            <div className="plans-stat-content">
              <span className="plans-stat-title">Inactive Plans</span>
              <span className="plans-stat-value">{plansLoading ? "—" : inactiveCount}</span>
              <span className="plans-stat-subtext">Not Active</span>
            </div>
          </div>

          <div className="plans-stat-card">
            <div className="plans-stat-icon-wrapper" style={{ background: "#e0f2fe" }}>
              <IndianRupee size={20} color="#0ea5e9" />
            </div>
            <div className="plans-stat-content">
              <span className="plans-stat-title">Starting Price</span>
              <span className="plans-stat-value">{plansLoading ? "—" : startingPrice}</span>
              <span className="plans-stat-subtext">Lowest Plan Price</span>
            </div>
          </div>
        </div>

        {/* ── Table Area ──────────────────────────────── */}
        <div className="plans-panel">
          <div className="plans-header-row">
            <div className="plans-panel-title">All Plans</div>
            <div className="plans-actions">
              <button type="button" className="plans-filter-btn">
                <Filter size={14} /> Filter
              </button>
              <button type="button" className="plans-add-btn" onClick={openCreate}>
                <Plus size={14} /> Create New Plan
              </button>
            </div>
          </div>

          <div className="plans-table-wrapper">
            {plansLoading ? (
              <div className="plans-empty">Loading plans…</div>
            ) : plans.length === 0 ? (
              <div className="plans-empty">
                <Layers size={28} color="#cbd5e1" />
                No plans created yet.
                <button type="button" className="plans-add-btn" onClick={openCreate}>
                  <Plus size={14} /> Create your first plan
                </button>
              </div>
            ) : (
              <table className="plans-table">
                <thead>
                  <tr>
                    <th>Plan Name</th>
                    <th>Plan Type</th>
                    <th>Price</th>
                    <th>Duration</th>
                    <th>Limits</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {plans.map((row, i) => {
                    const Icon = iconForIndex(i);
                    const color = row.colorHex || "#3b82f6";
                    const bg = color + "1a"; // light tint
                    const isToggling = togglingId === row.id;
                    return (
                      <tr key={row.id}>
                        <td>
                          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                            <div style={{ width: 36, height: 36, borderRadius: 8, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <Icon size={16} color={color} />
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{row.name} Plan</span>
                              <span style={{ fontSize: 11, color: "#64748b" }}>{row.description}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="plan-type-badge" style={{ background: bg, color }}>{row.name}</span>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 13, color: "#0f172a", fontWeight: 700, whiteSpace: "nowrap" }}>
                            <span>₹{row.price.toLocaleString("en-IN")}</span>
                            <span style={{ color: "#94a3b8", fontWeight: 400, fontSize: 11 }}>/ {billingPeriodLabel(row.billingPeriod)}</span>
                          </div>
                        </td>
                        <td style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>
                          {row.durationLabel}
                        </td>
                        {/* Limits column — shows both hostel count cap and
                            branch-per-hostel cap (Plan.branchLimit), enforced
                            server-side in BranchServiceImpl.createUnit */}
                        <td style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                            <span>1 Hostel</span>
                            <span style={{ color: "#94a3b8" }}>
                              {row.branchLimit == null ? "Unlimited branches" : `${row.branchLimit} branch${row.branchLimit > 1 ? "es" : ""}/hostel`}
                            </span>
                          </div>
                        </td>
                        <td>
                          {/* Status is now a click-to-toggle action, wired to
                              PATCH /api/plans/:id/status via updatePlanStatus().
                              Optimistic update + rollback on failure. */}
                          <button
                            type="button"
                            className={`plan-status ${row.status === "Active" ? "active" : "inactive"}`}
                            onClick={() => handleToggleStatus(row)}
                            disabled={isToggling}
                            title={`Click to mark ${row.status === "Active" ? "Inactive" : "Active"}`}
                          >
                            <div className="plan-status-dot" />
                            {isToggling ? "Updating…" : row.status}
                          </button>
                        </td>
                        <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                          <button type="button" className="plan-action-btn" onClick={() => setViewPlan(row)} title="View Customers">
                            <Eye size={12} />
                          </button>
                          <button type="button" className="plan-action-btn" onClick={() => openEdit(row)} title="Edit Plan">
                            <Edit2 size={12} />
                          </button>
                          <button type="button" className="plan-action-btn danger" style={{ marginRight: 0 }} onClick={() => handleDelete(row)} title="Delete Plan">
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {!plansLoading && plans.length > 0 && (
            <div className="plans-footer">
              <span className="plans-footer-text">
                Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, plansTotal)} of {plansTotal} plans
              </span>
              <div className="plans-pagination">
                <button type="button" className="plans-page-btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft size={14} />
                </button>
                <button type="button" className="plans-page-btn active">{page + 1}</button>
                <button type="button" className="plans-page-btn" disabled={page + 1 >= totalPages} onClick={() => setPage(p => p + 1)}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ════ View Plan Customers Dialog ════ */}
      <Dialog open={!!viewPlan} onOpenChange={(open) => !open && setViewPlan(null)}>
        <DialogContent className="sm:max-w-[600px] rounded-2xl border border-slate-200 shadow-2xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
            <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                <Users size={18} />
              </span>
              Customers in {viewPlan?.name} Plan
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[60vh] overflow-y-auto px-6 py-4 bg-white">
            {viewPlan && (
              <div className="space-y-4">
                {hostelsLoading ? (
                  <div className="text-center py-8 text-slate-500 text-sm">Loading hostels…</div>
                ) : hostels.filter(h => (h as any).planId === viewPlan.id || (h as any).plan === viewPlan.name).length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    No hostels are currently subscribed to this plan.
                  </div>
                ) : (
                  hostels
                    .filter(h => (h as any).planId === viewPlan.id || (h as any).plan === viewPlan.name)
                    .map(h => (
                      <div key={h.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-white hover:border-indigo-100 hover:shadow-sm transition-all group">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold text-sm">
                            {h.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-slate-900">{h.name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{h.address || "No address provided"}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Select
                            value={String((h as any).planId ?? "")}
                            onValueChange={(val) => {
                              const target = plans.find(p => String(p.id) === val);
                              if (target) handleUpgrade(h.id, target.id, target.name);
                            }}
                          >
                            <SelectTrigger className="w-[140px] h-9 text-xs font-medium border-slate-200">
                              <SelectValue placeholder="Select Plan" />
                            </SelectTrigger>
                            <SelectContent>
                              {plans.map(p => (
                                <SelectItem key={p.id} value={String(p.id)} className="text-xs">
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ════ Create / Edit Plan Dialog ════ */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[480px] rounded-2xl border border-slate-200 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-slate-900">
              {editTarget ? "Edit Plan" : "Create New Plan"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2 max-h-[65vh] overflow-y-auto pr-1">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Plan Name</label>
              <Input
                placeholder="e.g. Professional"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="border-slate-200 focus-visible:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Price (₹)</label>
                <Input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))}
                  className="border-slate-200 focus-visible:ring-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Billing Period</label>
                <Select
                  value={form.billingPeriod}
                  onValueChange={v => setForm(f => ({
                    ...f,
                    billingPeriod: v,
                    durationLabel: v === "Month" ? "1 Month" : v === "Quarter" ? "3 Months" : "1 Year",
                  }))}
                >
                  <SelectTrigger className="border-slate-200 focus:ring-indigo-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Month">Month</SelectItem>
                    <SelectItem value="Quarter">3 Months</SelectItem>
                    <SelectItem value="Year">Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Description</label>
              <Input
                placeholder="Short description shown on the plan card"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className="border-slate-200 focus-visible:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Hostel Limit</label>
                <Input
                  type="number"
                  value={1}
                  disabled
                  readOnly
                  className="border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                />
                <span className="text-[11px] text-slate-400">Fixed — 1 hostel per admin</span>
              </div>

              {/* Branch Limit per Hostel. Maps to Plan.branchLimit, enforced
                  server-side in BranchServiceImpl.createUnit when an ADMIN
                  tries to create another branch under their hostel.
                  form.branchLimit is null by default (see emptyForm), so
                  this correctly renders the "Unlimited" placeholder on
                  create instead of a pre-filled value. */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Branch Limit / Hostel</label>
                <Input
                  type="number"
                  min={0}
                  placeholder="Unlimited"
                  value={form.branchLimit ?? ""}
                  onChange={e => setForm(f => ({ ...f, branchLimit: e.target.value === "" ? null : Number(e.target.value) }))}
                  className="border-slate-200 focus-visible:ring-indigo-500"
                />
                <span className="text-[11px] text-slate-400">Blank = unlimited</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Features</label>
              <div className="flex gap-2">
                <Input
                  placeholder="Add a feature and press Enter"
                  value={featureInput}
                  onChange={e => setFeatureInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }}
                  className="border-slate-200 focus-visible:ring-indigo-500"
                />
                <Button type="button" variant="outline" onClick={addFeature} className="border-slate-200">Add</Button>
              </div>
              {form.features.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {form.features.map((feat, idx) => (
                    <span key={idx} className="feature-chip">
                      {feat}
                      <button type="button" onClick={() => removeFeature(idx)}><X size={12} /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Status</label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as "Active" | "Inactive" }))}>
                  <SelectTrigger className="border-slate-200 focus:ring-indigo-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Accent Color</label>
                <Input
                  type="color"
                  value={form.colorHex}
                  onChange={e => setForm(f => ({ ...f, colorHex: e.target.value }))}
                  className="border-slate-200 h-9 p-1"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 mt-2">
              <Button variant="outline" className="border-slate-200 text-slate-700" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="bg-indigo-600 hover:bg-indigo-700 text-white" disabled={saving}>
                {saving ? "Saving…" : editTarget ? "Save Changes" : "Create Plan"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}