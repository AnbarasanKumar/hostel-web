import { Button } from "@/components/ui/button";
import { Ban, CalendarClock, ClipboardCheck, ArrowRightCircle, Phone } from "lucide-react";

export default function TenantStatusTables(props: any) {
  const {    pendingTenants,
    noticeTenants,
    noticeTotalElements,
    noticeLoading,
    getApiOrigin,
    getInitials,
    openApproveDialog,
    roomNo,
    bedNo,
    branchName,
    goToCheckout,
    handleCancelNotice,
  } = props;

  return (
    <>
        {pendingTenants.length > 0 && (
          <div className="tn-table-container" style={{ marginBottom: 24 }}>
            <div className="tn-pending-header">
              <div className="tn-pending-title">
                <ClipboardCheck size={18} className="shrink-0" style={{ color: "#b45309" }} aria-hidden="true" />
                Pending Approvals
                <span className="tn-pending-count">{pendingTenants.length}</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="tn-table">
                <thead>
                  <tr>
                    <th>NAME</th>
                    <th>CONTACT</th>
                    <th>ID PROOF</th>
                    <th>REQUESTED ON</th>
                    <th style={{ textAlign: 'center' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingTenants.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="tn-avatar" style={{ background: '#fffbeb', color: '#b45309' }}>
                            {t.tenantPhoto ? (
                              <img src={`${getApiOrigin()}${t.tenantPhoto}`} alt={t.name} />
                            ) : getInitials(t.name)}
                          </div>
                          <div>
                            <div className="tn-name">{t.name || "Unknown"}</div>
                            <div className="tn-email">{t.email || "No email provided"}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="tn-contact">
                          <Phone size={14} className="shrink-0" aria-hidden="true" /> {t.phone}
                        </div>
                      </td>
                      <td>
                        <div className="tn-email">{t.idProofType || "-"} · {t.idProofNumber || "-"}</div>
                      </td>
                      <td><div className="tn-date">{t.checkInDate || "-"}</div></td>
                      <td>
                        <div className="flex justify-center">
                          <Button size="sm" className="rounded-lg" onClick={() => openApproveDialog(t)}>
                            Approve & Allocate
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {noticeTenants.length > 0 && (
          <div className="tn-table-container" style={{ marginBottom: 24 }}>
            <div className="tn-pending-header">
              <div className="tn-pending-title">
                <CalendarClock size={18} className="shrink-0" style={{ color: "#4338ca" }} aria-hidden="true" />
                Tenants in Notice Period
                <span className="tn-notice-count">{noticeTotalElements}</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="tn-table">
                <thead>
                  <tr>
                    <th>TENANT</th>
                    <th>ROOM & BED</th>
                    <th>BRANCH</th>
                    <th>REQUESTED ON</th>
                    <th>EXPECTED CHECKOUT</th>
                    <th>DAYS REMAINING</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'center' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {noticeLoading ? (
                    <tr><td colSpan={8} className="text-center py-8 text-slate-500">Loading…</td></tr>
                  ) : (
                    noticeTenants.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="tn-avatar" style={{ background: '#eef2ff', color: '#4338ca' }}>
                              {t.tenantPhoto ? (
                                <img src={`${getApiOrigin()}${t.tenantPhoto}`} alt={t.name} />
                              ) : getInitials(t.name)}
                            </div>
                            <div>
                              <div className="tn-name">{t.name || "Unknown"}</div>
                              <div className="tn-email">{t.phone}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="tn-room-name">
                            {t.roomNumber ?? roomNo(t.roomId)} - Bed {t.bedNumber ?? bedNo(t.bedId)}
                          </div>
                        </td>
                        <td><div className="tn-branch-name">{t.branchName ?? branchName(t.roomId)}</div></td>
                        <td><div className="tn-date">{t.checkoutRequestDate ?? "-"}</div></td>
                        <td><div className="tn-date">{t.noticePeriodEndDate ?? "-"}</div></td>
                        <td>
                          <div className="tn-rent">
                            {t.checkoutStatus === "NOTICE_COMPLETED"
                              ? "Due now"
                              : `${t.remainingNoticeDays ?? "-"} day(s)`}
                          </div>
                        </td>
                        <td>
                          <div className={`tn-status-badge ${t.checkoutStatus === "NOTICE_COMPLETED" ? "checkedout" : "notice"}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${t.checkoutStatus === "NOTICE_COMPLETED" ? "bg-blue-500" : "bg-indigo-500"}`}></div>
                            {t.checkoutStatusLabel ?? "-"}
                          </div>
                        </td>
                        <td>
                          <div className="flex justify-center gap-2">
                            {t.checkoutStatus === "NOTICE_COMPLETED" && (
                              <button className="tn-action-btn" onClick={() => goToCheckout(t)} title="Proceed to Checkout" aria-label="Proceed to checkout">
                                <ArrowRightCircle size={16} color="#2563eb" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}
                            <button className="tn-action-btn" onClick={() => handleCancelNotice(t)} title="Cancel Notice" aria-label="Cancel notice">
                              <Ban size={16} color="#ef4444" strokeWidth={2} className="shrink-0" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

    </>
  );
}
