import { MONTHS, type Rent } from '@/lib/types';

export function useRentRecordCalculations(context: Record<string, any>) {
  const { rentsByTenant, resolveRoom, normalizeStatus, month, year } = context;

  const getRentStatus = (
    tenantId: number,
    roomNumber: string,
    roomId?: string | number
  ): Rent | undefined => {
    const room = resolveRoom(roomNumber, roomId);
    if (!room) return undefined;
    const roomKey = String(room.id);
    const matches = (rentsByTenant.get(tenantId) ?? []).filter(
      (r) =>
        Number(r.rentMonth) === month &&
        Number(r.rentYear) === year &&
        String(r.roomId) === roomKey
    );
    if (matches.length === 0) return undefined;
    const paid = matches.find(
      (r) => normalizeStatus(r.paymentStatus) === "PAID"
    );
    if (paid) return paid;
    const partials = matches.filter(
      (r) => normalizeStatus(r.paymentStatus) === "PARTIAL"
    );
    if (partials.length > 0) {
      return partials.reduce((best, r) =>
        Number(r.paidAmount || 0) > Number(best.paidAmount || 0) ? r : best
      );
    }
    return matches[0];
  };

  const computePreviousPending = (
    tenantId: number,
    beforeMonth: number,
    beforeYear: number
  ): { previousPending: number; prevUnpaidRents: Rent[] } => {
    const prevRents = (rentsByTenant.get(tenantId) ?? []).filter(
      (r) =>
        Number(r.rentYear) < beforeYear ||
        (Number(r.rentYear) === beforeYear &&
          Number(r.rentMonth) < beforeMonth)
    );

    const byKey = new Map<string, Rent>();
    prevRents.forEach((r) => {
      const key      = `${r.roomId}-${r.rentYear}-${r.rentMonth}`;
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, r);
      } else {
        const es = normalizeStatus(existing.paymentStatus);
        const ns = normalizeStatus(r.paymentStatus);
        if (
          ns === "PAID" ||
          (ns === "PARTIAL" && es === "PENDING") ||
          (ns === "PARTIAL" &&
            es === "PARTIAL" &&
            Number(r.paidAmount || 0) > Number(existing.paidAmount || 0))
        ) {
          byKey.set(key, r);
        }
      }
    });

    const prevUnpaidRents = Array.from(byKey.values()).filter(
      (r) => normalizeStatus(r.paymentStatus) !== "PAID"
    );

    // Whole rupees, same as the backend: round total and paid before subtracting.
    const previousPending = prevUnpaidRents.reduce((sum, r) => {
      const rTotal = Math.round(Number(r.totalAmount || 0));
      const rPaid  = Math.round(Number(r.paidAmount  || 0));
      return sum + Math.max(0, rTotal - rPaid);
    }, 0);

    return { previousPending, prevUnpaidRents };
  };

  /* Unused overpaid credit from EARLIER months of this tenant.
     e.g. Dec: paid 9,500 on 9,255 -> Rent.excessAmount = 245 waits for January.
     The backend consumes it (and lowers excessAmount) the moment the next bill
     is generated, so a generated bill never double-counts it: its paidAmount
     already contains the credit. This is only used to PREVIEW rows that are
     not generated yet. */
  const getAvailableCredit = (tenantId: number): number => {
    const viewIdx = year * 12 + month;
    return (rentsByTenant.get(tenantId) ?? []).reduce((sum, r) => {
      const idx = Number(r.rentYear) * 12 + Number(r.rentMonth);
      return idx < viewIdx ? sum + Math.round(Number((r as any).excessAmount ?? 0)) : sum;
    }, 0);
  };

  const previousMonthsLabel = (rs: Rent[]): string =>
    [...rs]
      .sort(
        (a, b) =>
          Number(a.rentYear) - Number(b.rentYear) ||
          Number(a.rentMonth) - Number(b.rentMonth)
      )
      .map((r) => `${MONTHS[Number(r.rentMonth) - 1]?.slice(0, 3)} ${r.rentYear}`)
      .join(", ");


  return { getRentStatus, computePreviousPending, getAvailableCredit, previousMonthsLabel };
}
