import type { Tenant, TenantStay } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { CalendarClock, ChevronLeft, ChevronRight, Eye, History, MoreHorizontal, Pencil, Phone, RotateCcw, ShieldX, Trash2, ArrowLeftRight } from "lucide-react";
import CheckoutReportButton from "@/components/CheckoutReportButton";
import { PAGE_SIZE } from "@/components/tenants/tenantHelpers";

export default function TenantListTable(props: any) {
  const {
    loading,
    tenants,
    COLORS,
    roomNo,
    bedNo,
    allRooms,
    getApiOrigin,
    getInitials,
    statusLabel,
    setViewTenant,
    setViewOpen,
    setEditTenant,
    dispatch,
    getRoomUnitId,
    setEditOpen,
    handleDeleteTenant,
    setAbscondTarget,
    setAbscondOpen,
    setResolveTarget,
    setResolveStatus,
    setResolveNote,
    setResolveOpen,
    openTransferDialog,
    openHistoryDialog,
    totalElements,
    page,
    pageNumbers,
    currentPage1Based,
    totalPages,
    goToPage,
  } = props;

  return (
        <div className="tn-table-container">
          <div className="overflow-x-auto">
            <table className="tn-table tn-table-compact">
              <colgroup>
                <col />
                <col style={{ width: 150 }} />
                <col style={{ width: 170 }} />
                <col style={{ width: 150 }} />
                <col style={{ width: 232 }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">TENANT</th>
                  <th scope="col">PHONE</th>
                  <th scope="col">ROOM & BED</th>
                  <th scope="col">STATUS</th>
                  <th scope="col">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-12 text-slate-500">Loading tenants...</td></tr>
                ) : tenants.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-12 text-slate-500">No tenants found.</td></tr>
                ) : (
                  tenants.map((t) => {
                    const avatarColor = COLORS[t.id % COLORS.length];
                    const rNo = t.roomNumber ?? roomNo(t.roomId);
                    const bNo = t.bedNumber ?? bedNo(t.bedId);
                    const roomBedLabel = `${rNo} - Bed ${bNo}`;

                    const room = allRooms.find((r) => r.id === t.roomId);

                    const statusClass =
                      t.status === "Active" ? "active" :
                      t.status === "Absconded" ? "absconded" :
                      t.status === "Checked_Out" ? "checkedout" :
                      t.status === "PENDING" ? "pending" : "other";

                    return (
                      <tr key={t.id}>
                        {/* TENANT */}
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="tn-avatar" style={{ background: avatarColor.bg, color: avatarColor.color }}>
                              {t.tenantPhoto ? (
                                <img src={`${getApiOrigin()}${t.tenantPhoto}`} alt={t.name} loading="lazy" />
                              ) : getInitials(t.name)}
                            </div>
                            <div>
                              <div className="tn-name" title={t.name || "Unknown"}>{t.name || "Unknown"}</div>
                              <div className="tn-email" title={t.email || "No email provided"}>{t.email || "No email provided"}</div>
                            </div>
                          </div>
                        </td>

                        {/* PHONE */}
                        <td>
                          <div className="tn-contact">
                            <Phone size={14} className="shrink-0" aria-hidden="true" /> {t.phone}
                          </div>
                        </td>

                        {/* ROOM & BED — room number and bed number */}
                        <td>
                          <div className="tn-room-name" title={roomBedLabel}>{roomBedLabel}</div>
                        </td>

                        {/* STATUS */}
                        <td>
                          <div className={`tn-status-badge ${statusClass}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${
                              t.status === 'Active' ? 'bg-green-500' :
                              t.status === 'Absconded' ? 'bg-red-500' :
                              t.status === 'Checked_Out' ? 'bg-blue-500' :
                              t.status === 'PENDING' ? 'bg-amber-500' : 'bg-slate-400'
                            }`}></div>
                            {statusLabel(t.status)}
                          </div>

                          {t.checkoutStatus && (
                            <div
                              className="tn-notice-tag"
                              style={{ color: t.checkoutStatus === "NOTICE_COMPLETED" ? "#1d4ed8" : "#4338ca" }}
                            >
                              <CalendarClock size={12} className="shrink-0" aria-hidden="true" />
                              {t.checkoutStatus === "NOTICE_COMPLETED"
                                ? "Checkout due"
                                : `${t.remainingNoticeDays ?? "-"}d left in notice`}
                            </div>
                          )}
                        </td>

                        {/* ACTIONS */}
                        <td>
                          <div className="tn-actions-cell">
                            <button className="tn-action-btn" onClick={() => { setViewTenant(t); setViewOpen(true); }} title="View" aria-label="View tenant">
                              <Eye size={16} color="#64748b" strokeWidth={2} className="shrink-0" />
                            </button>
                            <button className="tn-action-btn" aria-label="Edit tenant" onClick={() => {
                              /* Branch comes straight from the tenants API (branchId), so Edit works
                                 even before rooms/beds have finished loading in the background. */
                              const apiBranchId = Number((t as any).branchId);
                              const roomBranchId = room ? getRoomUnitId(room) : NaN;
                              const derivedBranchId = !isNaN(apiBranchId) ? apiBranchId : roomBranchId;
                              setEditTenant(t);
                              dispatch({ type: "load", payload: {
                                name: t.name, phone: t.phone, email: t.email || "",
                                idProofType: t.idProofType, idProofNumber: t.idProofNumber || "",
                                branchId: isNaN(derivedBranchId) ? "" : derivedBranchId,
                                roomId: t.roomId, bedId: t.bedId,
                                tenantStay: (t.tenantStay as TenantStay) ?? "MONTHLY",
                                advance: String(t.advance), monthlyRent: String(t.monthlyRent),
                                registrationFees: String(t.registrationFees ?? ""),
                                pendingAmount: String(t.pendingAmount ?? 0),
                                noOfDays: String(t.noOfDays ?? ""),
                                amountPerDay: String(t.amountPerDay ?? ""),
                                // Advance EB Amount (₹)
                                ebAmount: String(t.ebAmount ?? ""),
                                // Current EB Reading (meter)
                                currentReading: String(t.joinReading ?? ""),
                                acJoinReading: String(t.acJoinReading ?? ""),
                                checkInDate: t.checkInDate, idProofDoc: null, tenantPhoto: null,
                              }});
                              setEditOpen(true);
                            }} title="Edit">
                              <Pencil size={16} color="#64748b" strokeWidth={2} className="shrink-0" />
                            </button>
                            <button className="tn-action-btn" onClick={() => handleDeleteTenant(t)} title="Delete" aria-label="Delete tenant">
                              <Trash2 size={16} color="#ef4444" strokeWidth={2} className="shrink-0" />
                            </button>
                            {t.status === "Active" && (
                              <button className="tn-action-btn" onClick={() => { setAbscondTarget(t); setAbscondOpen(true); }} title="Mark as Absconded" aria-label="Mark as absconded">
                                <ShieldX size={16} color="#f97316" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {/* Absconded tenant came back (-> Active) or is closed out (-> Checked Out) */}
                            {t.status === "Absconded" && (
                              <button className="tn-action-btn"
                                onClick={() => { setResolveTarget(t); setResolveStatus(""); setResolveNote(""); setResolveOpen(true); }}
                                title="Change Absconded Status" aria-label="Change absconded status">
                                <RotateCcw size={16} color="#16a34a" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {/* Submit Checkout Notice removed: admin/warden are not
                                permitted to create a notice on a tenant's behalf.
                                See TenantController — only POST /tenants/me/checkout-notice
                                (tenant self-service) exists on the backend. */}

                            {t.status === "Active" && !t.checkoutStatus && (
                              <button className="tn-action-btn" onClick={() => openTransferDialog(t)} title="Transfer Room/Bed" aria-label="Transfer room or bed">
                                <ArrowLeftRight size={16} color="#0891b2" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {t.status !== "PENDING" && (
                              <button className="tn-action-btn" onClick={() => openHistoryDialog(t)} title="Transfer History" aria-label="Transfer history">
                                <History size={16} color="#64748b" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {t.status === "Checked_Out" && (
                              <CheckoutReportButton
                                variant="icon"
                                className="tn-action-btn"
                                tenantId={t.id}
                                tenantName={t.name}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="tn-pagination">
            <div className="tn-page-info">
              Showing {totalElements === 0 ? 0 : page * PAGE_SIZE + 1} to {Math.min((page + 1) * PAGE_SIZE, totalElements)} of {totalElements} tenants
            </div>
            <div className="tn-page-controls">
              <Button size="icon" variant="outline" aria-label="Previous page" className="w-8 h-8 rounded-lg" disabled={page === 0} onClick={() => goToPage(Math.max(page - 1, 0))}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Button>

              {pageNumbers.map((p, idx) =>
                p === "..." ? (
                  <span key={`ellipsis-${idx}`} className="tn-page-ellipsis">
                    <MoreHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </span>
                ) : (
                  <button
                    key={p}
                    aria-label={`Page ${p}`}
                    aria-current={p === currentPage1Based ? "page" : undefined}
                    className={`tn-page-btn ${p === currentPage1Based ? "active" : ""}`}
                    onClick={() => goToPage(p - 1)}
                  >
                    {p}
                  </button>
                )
              )}

              <Button size="icon" variant="outline" aria-label="Next page" className="w-8 h-8 rounded-lg" disabled={currentPage1Based >= totalPages} onClick={() => goToPage(Math.min(page + 1, totalPages - 1))}>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>  );
}
