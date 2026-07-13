import { useEffect, useState, useCallback } from "react";
import { fetchAllPages, getHostels } from "@/lib/store";
import { Hostel } from "@/lib/types";
import { toast } from "sonner";
import {
  Crown, CheckCircle2, Clock, XCircle, Search, 
  ChevronDown, Calendar, Plus, Building2, Eye, MoreVertical, IndianRupee,
  ChevronLeft, ChevronRight, RefreshCw
} from "lucide-react";

export default function SubscriptionsPage() {
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAllPages<Hostel>((pg, size) => getHostels(pg, size), 50);
      setHostels(list);
    } catch {
      toast.error("Failed to load hostels");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Derive mock details from real hostel list
  const plans = ["Enterprise", "Professional", "Professional", "Starter", "Starter"];
  const statuses = ["Active", "Active", "Expiring Soon", "Active", "Expired"];
  const paymentStatuses = ["Paid", "Paid", "Paid", "Pending", "Paid"];
  
  const subscriptionRows = hostels.map((h, i) => {
    const plan = (h as any).plan || plans[i % plans.length];
    const status = (h as any).subscriptionStatus || statuses[i % statuses.length];
    const paymentStatus = paymentStatuses[i % paymentStatuses.length];
    
    // Check if the backend provided an amount, otherwise infer from plan
    const backendAmount = (h as any).amount;
    const amountValue = backendAmount ? Number(backendAmount) : (plan === "Enterprise" ? 24999 : plan === "Professional" ? 14999 : 4999);
    
    const amount = new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR', 
      maximumFractionDigits: 0 
    }).format(amountValue);
    
    // Create deterministic dates based on index to mock expiry
    const startObj = new Date();
    startObj.setFullYear(startObj.getFullYear() - 1);
    startObj.setDate(startObj.getDate() + (30 - i * 7));
    const endObj = new Date(startObj);
    endObj.setFullYear(endObj.getFullYear() + 1);

    const periodStart = startObj.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
    const periodEnd = endObj.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
    const renewalDate = periodEnd;
    
    const diffTime = endObj.getTime() - new Date().getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let renewalDays = "";
    let renewalStatus = "success";
    if (diffDays > 0) {
      renewalDays = `In ${diffDays} days`;
    } else {
      renewalDays = "Expired";
      renewalStatus = "danger";
    }
    
    if (status === "Expired") {
      renewalDays = "Expired";
      renewalStatus = "danger";
    }

    return {
      id: h.id,
      hostel: h.name,
      admin: (h as any).ownerName || "Ravi Kumar",
      location: h.address || "Bangalore, Karnataka",
      plan,
      periodStart,
      periodEnd,
      status,
      paymentStatus,
      amount,
      amountValue,
      renewalDate,
      renewalDays,
      renewalStatus
    };
  });

  const filtered = subscriptionRows.filter(r =>
    r.hostel.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.plan.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCount = subscriptionRows.filter(r => r.status === "Active").length;
  const expiringSoonCount = subscriptionRows.filter(r => r.status === "Expiring Soon").length;
  const expiredCount = subscriptionRows.filter(r => r.status === "Expired").length;
  
  // Calculate total revenue from data
  const totalRevenueValue = subscriptionRows.reduce((sum, row) => sum + row.amountValue, 0);
  const formattedTotalRevenue = new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(totalRevenueValue);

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
              <span className="sub-stat-value">{loading ? "—" : subscriptionRows.length}</span>
              <span className="sub-stat-subtext">All Subscriptions</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#dcfce7" }}>
              <CheckCircle2 size={20} color="#22c55e" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Active Subscriptions</span>
              <span className="sub-stat-value">{loading ? "—" : activeCount}</span>
              <span className="sub-stat-subtext">Currently Active</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#ffedd5" }}>
              <Clock size={20} color="#f97316" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Expiring Soon</span>
              <span className="sub-stat-value">{loading ? "—" : expiringSoonCount}</span>
              <span className="sub-stat-subtext">Next 30 Days</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#fee2e2" }}>
              <XCircle size={20} color="#ef4444" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Expired</span>
              <span className="sub-stat-value">{loading ? "—" : expiredCount}</span>
              <span className="sub-stat-subtext">Subscriptions</span>
            </div>
          </div>

          <div className="sub-stat-card">
            <div className="sub-stat-icon-wrapper" style={{ background: "#e0f2fe" }}>
              <IndianRupee size={20} color="#0ea5e9" />
            </div>
            <div className="sub-stat-content">
              <span className="sub-stat-title">Total Revenue</span>
              <span className="sub-stat-value">{loading ? "—" : formattedTotalRevenue}</span>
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
                <div className="sub-select">
                  <span>All Status</span>
                  <ChevronDown size={14} color="#94a3b8" />
                </div>
              </div>
              <div className="sub-filter-group">
                <span className="sub-filter-label">Plan</span>
                <div className="sub-select">
                  <span>All Plans</span>
                  <ChevronDown size={14} color="#94a3b8" />
                </div>
              </div>
              <div className="sub-filter-group">
                <span className="sub-filter-label">Payment Status</span>
                <div className="sub-select">
                  <span>All</span>
                  <ChevronDown size={14} color="#94a3b8" />
                </div>
              </div>
            </div>
            <div className="sub-filters-right">
              <div className="sub-date">
                <Calendar size={14} />
                <span>May 28, 2025 - Jun 27, 2025</span>
                <ChevronDown size={14} color="#94a3b8" />
              </div>
              <button type="button" className="sub-add-btn">
                <Plus size={14} /> Add Subscription
              </button>
              <button type="button" className="sub-refresh-btn" onClick={load}>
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
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      No subscriptions found matching "{searchTerm}".
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: "#e0f2fe", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2 }}>
                            <Building2 size={14} color="#3b82f6" />
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{row.hostel}</span>
                            <span style={{ fontSize: 11, color: "#64748b" }}>{row.admin}</span>
                            <span style={{ fontSize: 11, color: "#94a3b8" }}>{row.location}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        {row.plan === "Enterprise" && <span className="sub-plan-badge" style={{ background: "#f3e8ff", color: "#8b5cf6" }}>Enterprise</span>}
                        {row.plan === "Professional" && <span className="sub-plan-badge" style={{ background: "#eff6ff", color: "#3b82f6" }}>Professional</span>}
                        {row.plan === "Starter" && <span className="sub-plan-badge" style={{ background: "#dcfce7", color: "#22c55e" }}>Starter</span>}
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 12, color: "#0f172a", fontWeight: 500 }}>
                          <span>{row.periodStart}</span>
                          <span style={{ color: "#64748b", fontWeight: 400 }}>to {row.periodEnd}</span>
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
                        ) : (
                          <div className="sub-status" style={{ color: "#ef4444", background: "#fee2e2", padding: "4px 8px", borderRadius: 4 }}>
                            Expired
                          </div>
                        )}
                      </td>
                      <td>
                        {row.paymentStatus === "Paid" ? (
                          <div className="sub-pay-badge" style={{ background: "#dcfce7", color: "#22c55e" }}>Paid</div>
                        ) : (
                          <div className="sub-pay-badge" style={{ background: "#ffedd5", color: "#f97316" }}>
                            <div className="sub-status-dot" style={{ background: "#f97316" }} /> Pending
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 12, color: "#0f172a", fontWeight: 700 }}>
                          <span>{row.amount}</span>
                          <span style={{ color: "#94a3b8", fontWeight: 400, fontSize: 11 }}>/ Year</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: 12, color: "#0f172a", fontWeight: 500 }}>
                          <span>{row.renewalDate}</span>
                          <span style={{ color: row.renewalStatus === "success" ? "#22c55e" : "#ef4444", fontWeight: 400 }}>{row.renewalDays}</span>
                        </div>
                      </td>
                      <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                        <button type="button" className="sub-action-btn" title="View">
                          <Eye size={12} />
                        </button>
                        <button type="button" className="sub-action-btn" style={{ marginRight: 0 }} title="More">
                          <MoreVertical size={12} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="sub-footer">
            <span className="sub-footer-text">Showing {filtered.length > 0 ? 1 : 0} to {filtered.length} of {subscriptionRows.length} subscriptions</span>
            <div className="sub-pagination">
              <button type="button" className="sub-page-btn"><ChevronLeft size={14} /></button>
              <button type="button" className="sub-page-btn active">1</button>
              <button type="button" className="sub-page-btn"><ChevronRight size={14} /></button>
              <div className="sub-per-page">
                10 / page <ChevronDown size={12} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}