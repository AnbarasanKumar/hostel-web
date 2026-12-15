import { ChevronLeft, ChevronRight, MoreHorizontal, Send, Trash2 } from "lucide-react";

type EBTableRow = Record<string, any>;

interface TenantTotal {
  units: number;
  amount: number;
  count: number;
}

interface EBReadingsTableProps {
  rows: EBTableRow[];
  roomMap: Record<string, string>;
  tenantTotals: Map<number, TenantTotal>;
  getTransferNote: (row: EBTableRow) => string | null;
  hasAccess: boolean;
  billsLoading: boolean;
  onSendBill: (roomId: string) => void;
  onDeleteReading: (row: EBTableRow) => void;
  unitLabel: string;
  pageStart: number;
  pageEnd: number;
  totalUnits: number;
  rangeFrom?: string;
  rangeTo?: string;
  currentPage: number;
  totalPages: number;
  pageNumbers: (number | "...")[];
  onPageChange: (update: (currentPage: number) => number) => void;
}

const formatRupees = (amount: number) => new Intl.NumberFormat("en-IN").format(Math.round(amount));

export default function EBReadingsTable({
  rows, roomMap, tenantTotals, getTransferNote, hasAccess, billsLoading,
  onSendBill, onDeleteReading, unitLabel, pageStart, pageEnd, totalUnits,
  rangeFrom, rangeTo, currentPage, totalPages, pageNumbers, onPageChange,
}: EBReadingsTableProps) {
  return (
    <>
      <div className="eb-table-scroll overflow-x-auto" role="region" aria-label="Scrollable EB readings table" tabIndex={0}>
        <table className="eb-table">
          <caption className="sr-only">EB readings for the selected month</caption>
          <thead><tr>
            <th scope="col">ROOM / BED</th><th scope="col">TENANT</th><th scope="col">PREV READING</th>
            <th scope="col">CURR READING</th><th scope="col">UNITS</th><th scope="col">AMOUNT (₹)</th>
            <th scope="col">STATUS</th><th scope="col">ACTIONS</th>
          </tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-12 eb-empty">{billsLoading ? "Loading EB bills…" : "No EB readings found."}</td></tr>
            ) : rows.map((row, index) => {
              const roomName = roomMap[row.roomId] || row.roomNumber || "Unknown";
              const tenantName = row.tenantName || "Unassigned";
              const previous = Number(row.previousReading ?? 0);
              const current = Number(row.currentReading ?? 0);
              const informational = row.informational === true;
              const units = informational
                ? Math.round(Number(row.unitsConsumed ?? 0))
                : row.unitsConsumed != null
                  ? Math.round(Number(row.unitsConsumed))
                  : Math.round(current - previous);
              const amount = Math.round(Number(row.tenantAmount ?? 0));
              const netAmount = Number(row.netAmount ?? 0);
              const status = informational
                ? (netAmount > 0 ? "Pay" : netAmount < 0 ? "Refund" : "Settled")
                : (row.tenantAmount ? "Pending" : "Not Read");
              const transferNote = getTransferNote(row);
              const mergedParts: { roomNumber: string; units: number; amount: number }[] = row.mergedParts ?? [];
              const totals = row.tenantId != null ? tenantTotals.get(Number(row.tenantId)) : undefined;
              const showCombined = !!transferNote && !!totals && totals.count > 1;

              return (
                <tr key={`${row.id ?? "no-id"}-${row.roomId ?? "no-room"}-${row.tenantId ?? "no-tenant"}-${index}`} className={informational ? "eb-row-informational" : undefined}>
                  <td><div className="eb-room-name">{roomName}{informational && <span className="eb-daily-tag">DAILY</span>}</div></td>
                  <td>
                    <div className="eb-room-name">{tenantName}{(transferNote || mergedParts.length > 0) && <span className="eb-transfer-tag">TRANSFER</span>}</div>
                    {(informational || row.checkedOut) && <div className="eb-tenant-name">Checked out</div>}
                    {row.movedTo && !transferNote && <div className="eb-tenant-name">Moved to {row.movedTo}</div>}
                    {transferNote && <div className="eb-tenant-name">{transferNote}</div>}
                    {mergedParts.map((part, partIndex) => <div key={`${part.roomNumber}-${partIndex}`} className="eb-tenant-name">Includes {Math.round(part.units)}u · ₹{formatRupees(part.amount)} from {part.roomNumber}</div>)}
                  </td>
                  <td><span className="eb-reading-val">{previous}</span></td>
                  <td><span className="eb-reading-val">{current || "—"}</span></td>
                  <td>
                    <span className="eb-reading-val">{units || "—"}</span>
                    {showCombined && <div className="eb-tenant-name eb-transfer-total">Total across rooms: {Math.round(totals!.units)}u · ₹{formatRupees(totals!.amount)}</div>}
                  </td>
                  <td><span className="eb-amount">{informational ? `₹${formatRupees(Number(row.tenantAmount ?? 0))}` : amount ? `₹${formatRupees(amount)}` : "—"}</span></td>
                  <td><div className={`eb-status ${status.toLowerCase().replace(/\s+/g, "-")}`}>{status}</div></td>
                  <td><div className="flex gap-2">
                    {!informational && <button type="button" className="eb-action-btn" onClick={() => onSendBill(row.roomId)} title="Send Bill" aria-label={`Send bill for room ${roomName} on WhatsApp`}><Send size={14} aria-hidden="true" /></button>}
                    {hasAccess && <button type="button" className="eb-action-btn" onClick={() => onDeleteReading(row)} title={informational ? "Remove record" : "Delete"} aria-label={informational ? `Remove checkout record for room ${roomName}` : `Delete EB reading for room ${roomName}`}><Trash2 size={14} aria-hidden="true" /></button>}
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="eb-mobile-pagination flex items-center justify-between px-5 py-4 border-t border-[#f1f5f9]">
        <div className="text-[13px] text-[#475569]" aria-live="polite">Showing {unitLabel} {pageStart}–{pageEnd} of {totalUnits}{rangeFrom && rangeTo && ` (${rangeFrom} – ${rangeTo})`}{billsLoading && " · loading…"}</div>
        <nav aria-label="Pagination" className="flex gap-2 eb-pagination-row">
          <button type="button" className="eb-action-btn w-8" aria-label="Previous page" disabled={currentPage === 0} onClick={() => onPageChange((page) => Math.max(0, page - 1))}><ChevronLeft size={14} aria-hidden="true" /></button>
          {pageNumbers.map((page, index) => page === "..."
            ? <span key={`ellipsis-${index}`} className="eb-action-btn w-8 eb-page-ellipsis" aria-hidden="true"><MoreHorizontal size={14} /></span>
            : <button type="button" key={page} className={`eb-action-btn w-8 ${page === currentPage + 1 ? "active" : ""}`} aria-label={`Page ${page}`} aria-current={page === currentPage + 1 ? "page" : undefined} onClick={() => onPageChange(() => page - 1)}>{page}</button>
          )}
          <button type="button" className="eb-action-btn w-8" aria-label="Next page" disabled={currentPage + 1 >= totalPages} onClick={() => onPageChange((page) => Math.min(totalPages - 1, page + 1))}><ChevronRight size={14} aria-hidden="true" /></button>
        </nav>
      </div>
    </>
  );
}
