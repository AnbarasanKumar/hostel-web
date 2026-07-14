import { useEffect, useState, useCallback, useMemo } from "react";
import {
  fetchAllPages, getHostels, getPlans,
  getSubscriptions, getSubscriptionSummary, getSubscriptionPaymentHistory,
  saveSubscription, updateSubscriptionPaymentStatus, cancelSubscription,
} from "@/lib/store";
import {
  Hostel, Plan, Subscription, SubscriptionSummary, SubscriptionPayment,
} from "@/lib/types";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Crown, CheckCircle2, Clock, XCircle, Search,
  ChevronDown, Plus, Building2, Eye, MoreVertical, IndianRupee,
  ChevronLeft, ChevronRight, RefreshCw, RotateCw, Ban, BadgeCheck,
} from "lucide-react";

const PAGE_SIZE = 10;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const billingPeriodLabel = (period: string) =>
  period === "Month" ? "Month" : period === "Quarter" ? "3 Months" : period === "Year" ? "Year" : period;

const planBadgeStyle = (planName: string, colorHex?: string) => {
  if (colorHex) return { background: `${colorHex}1a`, color: colorHex };
  // Fallback palette for plans without a stored accent color
  const lower = (planName || "").toLowerCase();
  if (lower.includes("enterprise")) return { background: "#f3e8ff", color: "#8b5cf6" };
  if (lower.includes("professional")) return { background: "#eff6ff", color: "#3b82f6" };
  return { background: "#dcfce7", color: "#22c55e" };
};

export default function SubscriptionsPage() {
  // ── Table data (real, backend-persisted) ────────────────────────────
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);

  const [summary, setSummary] = useState<SubscriptionSummary | null>(null);

  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);

  // ── Filters ──────────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [planFilter, setPlanFilter] = useState<string>("All Plans");
  const [paymentFilter, setPaymentFilter] = useState("All");

  const loadLookups = useCallback(async () => {
    try {
      const [hostelList, planList] = await Promise.all([
        fetchAllPages<Hostel>((pg, size) => getHostels(pg, size), 50),
        fetchAllPages<Plan>((pg, size) => getPlans(pg, size), 50),
      ]);
      setHostels(hostelList);
      setPlans(planList);
    } catch {
      // Non-fatal — only powers the filter/Add-Subscription dropdowns.
    }
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await getSubscriptionSummary());
    } catch {
      // Stat cards just stay blank if this fails; the table below still works.
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const selectedPlan = plans.find(p => p.name === planFilter);
      const res = await getSubscriptions(page, PAGE_SIZE, {
        status: statusFilter === "All Status" ? undefined : statusFilter,
        planId: planFilter === "All Plans" ? undefined : selectedPlan?.id,
        paymentStatus: paymentFilter === "All" ? undefined : paymentFilter,
        search: searchTerm || undefined,
      });
      setSubscriptions(res.content);
      setTotal(res.totalElements);
    } catch {
      toast.error("Failed to load subscriptions");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, planFilter, paymentFilter, searchTerm, plans]);

  useEffect(() => { loadLookups(); loadSummary(); }, [loadLookups, loadSummary]);
  useEffect(() => { load(); }, [load]);

  // Reset to page 0 whenever a filter changes so the user isn't stranded on
  // a now-nonexistent page.
  useEffect(() => { setPage(0); }, [statusFilter, planFilter, paymentFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const refreshAll = () => { load(); loadSummary(); };

  // ── Add / Renew / Switch Plan dialog ────────────────────────────────
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogHostelId, setDialogHostelId] = useState<number | null>(null);
  const [dialogPlanId, setDialogPlanId] = useState<number | null>(null);
  const [dialogPaymentStatus, setDialogPaymentStatus] = useState<"Paid" | "Pending">("Paid");
  const [dialogTxnId, setDialogTxnId] = useState("");
  const [saving, setSaving] = useState(false);

  const openAddDialog = (hostelId?: number, planId?: number) => {
    setDialogHostelId(hostelId ?? null);
    setDialogPlanId(planId ?? null);
    setDialogPaymentStatus("Paid");
    setDialogTxnId("");
    setDialogOpen(true);
  };

  const handleSaveSubscription = async () => {
    if (!dialogHostelId) { toast.error("Select a hostel"); return; }
    if (!dialogPlanId) { toast.error("Select a plan"); return; }

    setSaving(true);
    try {
      await saveSubscription({
        hostelId: dialogHostelId,
        planId: dialogPlanId,
        paymentStatus: dialogPaymentStatus,
        transactionId: dialogTxnId || undefined,
      });
      toast.success("Subscription saved");
      setDialogOpen(false);
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to save subscription");
    } finally {
      setSaving(false);
    }
  };

  // ── View / history dialog ────────────────────────────────────────────
  const [historyFor, setHistoryFor] = useState<Subscription | null>(null);
  const [history, setHistory] = useState<SubscriptionPayment[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const openHistory = async (row: Subscription) => {
    setHistoryFor(row);
    setHistoryLoading(true);
    try {
      setHistory(await getSubscriptionPaymentHistory(row.hostelId));
    } catch {
      toast.error("Failed to load payment history");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleMarkPaid = async (row: Subscription) => {
    try {
      await updateSubscriptionPaymentStatus(row.id, "Paid");
      toast.success(`Marked ${row.hostelName}'s payment as Paid`);
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to update payment status");
    }
  };

  const handleCancel = async (row: Subscription) => {
    if (!confirm(`Cancel ${row.hostelName}'s subscription?`)) return;
    try {
      await cancelSubscription(row.hostelId);
      toast.success("Subscription cancelled");
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to cancel subscription");
    }
  };

  // Hostels not shown in the current filtered page still need to be
  // selectable when starting a brand-new subscription from scratch.
  const hostelOptions = useMemo(
    () => hostels.slice().sort((a, b) => a.name.localeCompare(b.name)),
    [hostels]
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .sub-wrap {
          font-family: 'Inter', sans-serif;
          width: 100%;
          max-width: 100%;
        }
        .sub-stats {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }
        @media (max-width: 1100px) {
          .sub-stats { grid-template-columns: repeat(3, 1fr); }
        }
        .sub-stat-card {
          background: #fff;
          border-radius: 12px;
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.02);
          border: 1px solid #f1f5f9;
        }
        .sub-stat-icon-wrapper {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .sub-stat-content {
          display: flex;
          flex-direction: column;
        }
        .sub-stat-title {
          font-size: 11px;
          color: #64748b;
          font-weight: 500;
          margin-bottom: 4px;
        }
        .sub-stat-value {
          font-size: 22px;
          font-weight: 700;
          color: #0f172a;
          line-height: 1;
          margin-bottom: 4px;
        }
        .sub-stat-subtext {
          font-size: 11px;
          color: #94a3b8;
          font-weight: 400;
        }

        .sub-panel {
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.02);
          border: 1px solid #f1f5f9;
          overflow: hidden;
        }

        .sub-filters {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          padding: 16px 20px;
          border-bottom: 1px solid #f1f5f9;
          flex-wrap: wrap;
          gap: 16px;
        }
        .sub-filters-left {
          display: flex;
          gap: 12px;
          align-items: flex-end;
          flex-wrap: wrap;
        }
        .sub-filters-right {
          display: flex;
          gap: 12px;
          align-items: flex-end;
          flex-wrap: wrap;
        }
        .sub-filter-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .sub-filter-label {
          font-size: 11px;
          font-weight: 600;
          color: #94a3b8;
          text-transform: uppercase;
        }
        .sub-input-wrap {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0 12px;
          height: 36px;
          width: 200px;
        }
        .sub-input-wrap input {
          border: none;
          outline: none;
          background: transparent;
          font-size: 12px;
          color: #0f172a;
          font-family: inherit;
          width: 100%;
        }
        .sub-input-wrap input::placeholder {
          color: #94a3b8;
        }
        .sub-select {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0 12px;
          font-size: 12px;
          color: #0f172a;
          font-weight: 500;
          cursor: pointer;
          min-width: 120px;
          height: 36px;
        }
        .sub-date {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0 12px;
          font-size: 12px;
          color: #475569;
          font-weight: 500;
          cursor: pointer;
          height: 36px;
        }
        .sub-add-btn {
          background: #3b82f6;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 0 14px;
          height: 36px;
          font-size: 12px;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          font-family: inherit;
          transition: background 0.2s;
        }
        .sub-add-btn:hover {
          background: #2563eb;
        }
        .sub-refresh-btn {
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0 12px;
          height: 36px;
          background: #fff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          transition: all 0.2s;
        }
        .sub-refresh-btn:hover {
          background: #f8fafc;
        }
        
        .sub-table-wrapper {
          overflow-x: auto;
          width: 100%;
        }
        .sub-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 800px;
        }
        .sub-table th {
          padding: 12px 16px;
          text-align: left;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          color: #94a3b8;
          background: #fff;
          border-bottom: 1px solid #f1f5f9;
          letter-spacing: 0.5px;
        }
        .sub-table td {
          padding: 12px 16px;
          vertical-align: middle;
          border-bottom: 1px solid #f1f5f9;
        }
        .sub-table tr:hover td {
          background: #f8fafc;
        }
        
        .sub-plan-badge {
          display: inline-flex;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }
        
        .sub-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 600;
        }
        .sub-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }
        
        .sub-pay-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }
        
        /* Actions — padding:0 + explicit svg rules so the icon can never
           collapse to zero size or get swallowed by inherited styles. */
        .sub-action-btn {
          width: 28px;
          height: 28px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          background: #fff;
          color: #94a3b8;
          cursor: pointer;
          margin-right: 6px;
          padding: 0;
        }
        .sub-action-btn svg {
          display: block;
          flex-shrink: 0;
          pointer-events: none;
        }
        .sub-action-btn:hover {
          background: #f8fafc;
          color: #475569;
        }
        
        .sub-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 20px;
          flex-wrap: wrap;
          gap: 12px;
        }
        .sub-footer-text {
          font-size: 12px;
          color: #64748b;
        }
        .sub-pagination {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        /* FIX: same icon-collapse bug already fixed on .sub-action-btn —
           the prev/next chevron buttons had no svg protection rule, so
           ChevronLeft/ChevronRight collapsed to zero size, rendering as
           empty boxes flanking the page number instead of "‹ 1 ›". */
        .sub-page-btn {
          width: 28px;
          height: 28px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
          background: #fff;
          color: #64748b;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          padding: 0;
        }
        .sub-page-btn svg {
          display: block;
          flex-shrink: 0;
          pointer-events: none;
        }
        .sub-page-btn:disabled {
          color: #cbd5e1;
          cursor: default;
        }
        .sub-page-btn.active {
          border-color: #8b5cf6;
          color: #8b5cf6;
        }
        .sub-per-page {
          display: flex;
          align-items: center;
          gap: 6px;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 0 8px;
          height: 28px;
          font-size: 11px;
          color: #64748b;
          margin-left: 8px;
          background: #fff;
          cursor: pointer;
        }
      `}</style>

      <div className="sub-wrap">
        {/* ── Stats ───────────────────────────────────── */}
        <div className="sub-stats">
          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#f3e8ff" }}>
              <Crown size={20} color="#8b5cf6" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Total Subscriptions</span>
              <span className="sub-stat-value">{summary ? summary.totalSubscriptions : "—"}</span>
              <span className="sub-stat-subtext">All Subscriptions</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#dcfce7" }}>
              <CheckCircle2 size={20} color="#22c55e" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Active Subscriptions</span>
              <span className="sub-stat-value">{summary ? summary.activeSubscriptions : "—"}</span>
              <span className="sub-stat-subtext">Currently Active</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#ffedd5" }}>
              <Clock size={20} color="#f97316" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Expiring Soon</span>
              <span className="sub-stat-value">{summary ? summary.expiringSoon : "—"}</span>
              <span className="sub-stat-subtext">Next 30 Days</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#fee2e2" }}>
              <XCircle size={20} color="#ef4444" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Expired</span>
              <span className="sub-stat-value">{summary ? summary.expired : "—"}</span>
              <span className="sub-stat-subtext">Subscriptions</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#e0f2fe" }}>
              <IndianRupee size={20} color="#0ea5e9" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Total Revenue</span>
              <span className="sub-stat-value">{summary ? formatCurrency(summary.totalRevenueThisMonth) : "—"}</span>
              <span className="sub-stat-subtext">This Month</span>
            </div>
          </div>
        </div>

        {/* ── Table Area ──────────────────────────────── */}
        <div className="sub-panel">
          <div className="sub-filters">
            <div className="sub-filters-left">
              <div className="sub-input-wrap">
                <Search size={14} color="#94a3b8" />
                <input
                  type="text"
                  placeholder="Search subscriptions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="sub-filter-group">
                <span className="sub-filter-label">Status</span>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="sub-select !h-9 !w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Status">All Status</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Expiring Soon">Expiring Soon</SelectItem>
                    <SelectItem value="Expired">Expired</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="sub-filter-group">
                <span className="sub-filter-label">Plan</span>
                <Select value={planFilter} onValueChange={setPlanFilter}>
                  <SelectTrigger className="sub-select !h-9 !w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Plans">All Plans</SelectItem>
                    {plans.map(p => (
                      <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sub-filter-group">
                <span className="sub-filter-label">Payment Status</span>
                <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                  <SelectTrigger className="sub-select !h-9 !w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All</SelectItem>
                    <SelectItem value="Paid">Paid</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Partial">Partial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="sub-filters-right">
              <button type="button" className="sub-add-btn" onClick={() => openAddDialog()}>
                <Plus size={14} /> Add Subscription
              </button>
              <button type="button" className="sub-refresh-btn" onClick={refreshAll} title="Refresh">
                <RefreshCw size={14} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} />
              </button>
            </div>
          </div>

          <div className="sub-table-wrapper">
            <table className="sub-table">
              <thead>
                <tr>
                  <th>Hostel / Admin</th>
                  <th>Plan</th>
                  <th>Subscription Period</th>
                  <th>Status</th>
                  <th>Payment Status</th>
                  <th>Amount</th>
                  <th>Next Renewal</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      Loading subscriptions...
                    </td>
                  </tr>
                ) : subscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      No subscriptions found{searchTerm ? ` matching "${searchTerm}"` : ""}.
                    </td>
                  </tr>
                ) : (
                  subscriptions.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: "#e0f2fe", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2 }}>
                            <Building2 size={14} color="#3b82f6" />
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{row.hostelName}</span>
                            <span style={{ fontSize: 11, color: "#64748b" }}>{row.adminName || "—"}</span>
                            <span style={{ fontSize: 11, color: "#94a3b8" }}>{row.hostelCity || ""}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="sub-plan-badge" style={planBadgeStyle(row.planName, row.colorHex)}>{row.planName}</span>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 12, color: "#0f172a", fontWeight: 500 }}>
                          <span>{formatDate(row.startDate)}</span>
                          <span style={{ color: "#64748b", fontWeight: 400 }}>to {formatDate(row.endDate)}</span>
                        </div>
                      </td>
                      <td>
                        {row.status === "Active" ? (
                          <div className="sub-status" style={{ color: "#22c55e", background: "#f0fdf4", padding: "4px 8px", borderRadius: 4 }}>
                            <div className="sub-status-dot" style={{ background: "#22c55e" }} /> Active
                          </div>
                        ) : row.status === "Expiring Soon" ? (
                          <div className="sub-status" style={{ color: "#f97316", background: "#fff7ed", padding: "4px 8px", borderRadius: 4 }}>
                            <div className="sub-status-dot" style={{ background: "#f97316" }} /> Expiring Soon
                          </div>
                        ) : row.status === "Cancelled" ? (
                          <div className="sub-status" style={{ color: "#64748b", background: "#f1f5f9", padding: "4px 8px", borderRadius: 4 }}>
                            Cancelled
                          </div>
                        ) : (
                          <div className="sub-status" style={{ color: "#ef4444", background: "#fee2e2", padding: "4px 8px", borderRadius: 4 }}>
                            Expired
                          </div>
                        )}
                      </td>
                      <td>
                        {row.paymentStatus === "Paid" ? (
                          <div className="sub-pay-badge" style={{ background: "#dcfce7", color: "#22c55e" }}>Paid</div>
                        ) : row.paymentStatus === "Partial" ? (
                          <div className="sub-pay-badge" style={{ background: "#e0f2fe", color: "#0ea5e9" }}>Partial</div>
                        ) : (
                          <div className="sub-pay-badge" style={{ background: "#ffedd5", color: "#f97316" }}>
                            <div className="sub-status-dot" style={{ background: "#f97316" }} /> Pending
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 12, color: "#0f172a", fontWeight: 700 }}>
                          <span>{formatCurrency(row.amount)}</span>
                          <span style={{ color: "#94a3b8", fontWeight: 400, fontSize: 11 }}>/ {billingPeriodLabel(row.billingPeriod)}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 12, color: "#0f172a", fontWeight: 500 }}>
                          <span>{formatDate(row.nextRenewalDate)}</span>
                          <span style={{ color: row.daysToRenewal >= 0 ? "#22c55e" : "#ef4444", fontWeight: 400 }}>
                            {row.status === "Cancelled" ? "—" : row.daysToRenewal >= 0 ? `In ${row.daysToRenewal} days` : "Expired"}
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                        <button type="button" className="sub-action-btn" title="View" onClick={() => openHistory(row)}>
                          <Eye size={12} />
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button type="button" className="sub-action-btn" style={{ marginRight: 0 }} title="More">
                              <MoreVertical size={12} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openAddDialog(row.hostelId, row.planId)}>
                              <RotateCw size={14} className="mr-2" /> Renew / Change Plan
                            </DropdownMenuItem>
                            {row.paymentStatus !== "Paid" && (
                              <DropdownMenuItem onClick={() => handleMarkPaid(row)}>
                                <BadgeCheck size={14} className="mr-2" /> Mark as Paid
                              </DropdownMenuItem>
                            )}
                            {row.status !== "Cancelled" && (
                              <DropdownMenuItem onClick={() => handleCancel(row)} className="text-red-600">
                                <Ban size={14} className="mr-2" /> Cancel Subscription
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="sub-footer">
            <span className="sub-footer-text">
              Showing {subscriptions.length > 0 ? page * PAGE_SIZE + 1 : 0} to {page * PAGE_SIZE + subscriptions.length} of {total} subscriptions
            </span>
            <div className="sub-pagination">
              <button type="button" className="sub-page-btn" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>
                <ChevronLeft size={14} />
              </button>
              <button type="button" className="sub-page-btn active">{page + 1}</button>
              <button type="button" className="sub-page-btn" disabled={page + 1 >= totalPages} onClick={() => setPage(p => p + 1)}>
                <ChevronRight size={14} />
              </button>
              <div className="sub-per-page">
                {PAGE_SIZE} / page <ChevronDown size={12} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ════ Add / Renew / Switch Plan Dialog ════ */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[440px] rounded-2xl border border-slate-200 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-slate-900">
              {dialogHostelId && subscriptions.some(s => s.hostelId === dialogHostelId) ? "Renew / Change Plan" : "Add Subscription"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Hostel</label>
              <Select
                value={dialogHostelId ? String(dialogHostelId) : undefined}
                onValueChange={(v) => setDialogHostelId(Number(v))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a hostel" />
                </SelectTrigger>
                <SelectContent>
                  {hostelOptions.map(h => (
                    <SelectItem key={h.id} value={String(h.id)}>{h.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Plan</label>
              <Select
                value={dialogPlanId ? String(dialogPlanId) : undefined}
                onValueChange={(v) => setDialogPlanId(Number(v))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a plan" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map(p => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name} — {formatCurrency(p.price)} / {billingPeriodLabel(p.billingPeriod)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Payment Status</label>
              <Select value={dialogPaymentStatus} onValueChange={(v) => setDialogPaymentStatus(v as "Paid" | "Pending")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Paid">Paid</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Transaction / Reference ID (optional)</label>
              <Input
                value={dialogTxnId}
                onChange={(e) => setDialogTxnId(e.target.value)}
                placeholder="e.g. UPI ref, invoice no."
              />
            </div>

            <p className="text-xs text-slate-400">
              Picking the hostel's current plan again records a renewal (extends the validity period).
              Picking a different plan switches the hostel to it and resets the billing period from today.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="border-slate-200 text-slate-700" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSaveSubscription} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving ? "Saving..." : "Save Subscription"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════ Payment History Dialog ════ */}
      <Dialog open={!!historyFor} onOpenChange={(open) => !open && setHistoryFor(null)}>
        <DialogContent className="sm:max-w-[560px] rounded-2xl border border-slate-200 shadow-2xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
            <DialogTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Building2 size={18} className="text-blue-500" />
              {historyFor?.hostelName} — Payment History
            </DialogTitle>
          </DialogHeader>

          <div className="px-6 py-4 max-h-[400px] overflow-y-auto">
            {historyLoading ? (
              <p className="text-sm text-slate-400 text-center py-8">Loading history...</p>
            ) : history.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No payment history yet.</p>
            ) : (
              <div className="space-y-3">
                {history.map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {h.planName}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          ({h.type === "NEW" ? "New" : h.type === "RENEWAL" ? "Renewal" : "Plan Change"})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDate(h.periodStart)} → {formatDate(h.periodEnd)}
                      </div>
                      <div className="text-xs text-slate-400">Paid on {formatDate(h.paidAt)}{h.recordedBy ? ` · ${h.recordedBy}` : ""}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-slate-900">{formatCurrency(h.amount)}</div>
                      <div className={`text-xs font-medium ${h.paymentStatus === "Paid" ? "text-green-600" : "text-orange-500"}`}>
                        {h.paymentStatus}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}