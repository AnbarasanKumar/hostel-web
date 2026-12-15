import { useMemo } from "react";
import { naturalCompare } from "@/components/eb/ebHelpers";

export function useEBReadingDisplayRows(context: Record<string, any>) {
  const {    tenantRows,
    selectedBranch,
    selectedFlatId,
    rooms,
    selectedRoomId,
    roomMap,
    tenantById,
    transferMap,
  } = context;

  const filteredTenantRows = useMemo(() => {
    let data = tenantRows;
    if (selectedBranch !== "all") {
      data = data.filter(row => {
        const room = rooms.find(r => Number(r.id) === Number(row.roomId));
        const unit = room?.unitId ?? row.branchId;
        return unit != null ? Number(unit) === Number(selectedBranch) : true;
      });
    }
    if (selectedFlatId !== "all") {
      data = data.filter(row => {
        const rowFlatId =
          row.flatId ?? rooms.find(r => Number(r.id) === Number(row.roomId))?.flatId;
        return rowFlatId != null && String(rowFlatId) === String(selectedFlatId);
      });
    }
    if (selectedRoomId !== "all") {
      data = data.filter(row => String(row.roomId) === String(selectedRoomId));
    }

    // ROOM TRANSFERS: a transferred tenant owns ONE bill for the month. When
    // the old-room row and the current-room row are both here, fold the
    // old-room row(s) into the row of the tenant's CURRENT room, so the tenant
    // is listed once with the combined units / amount (e.g. 10u + 25u = 35u).
    const byTenant = new Map<number, any[]>();
    data.forEach(row => {
      if (row.tenantId == null || row.informational) return;
      const k = Number(row.tenantId);
      byTenant.set(k, [...(byTenant.get(k) ?? []), row]);
    });

    const folded = new Map<any, any>();
    const absorbed = new Set<any>();
    byTenant.forEach((list, tid) => {
      if (list.length < 2) return;
      const currentRoomId = tenantById.get(tid)?.roomId;
      if (currentRoomId == null) return;
      const home = list.find(r => String(r.roomId) === String(currentRoomId));
      if (!home) return;
      const others = list.filter(r => r !== home);

      folded.set(home, {
        ...home,
        unitsConsumed: list.reduce((s, r) => s + Number(r.unitsConsumed ?? 0), 0),
        tenantAmount:  list.reduce((s, r) => s + Number(r.tenantAmount ?? 0), 0),
        mergedParts: others.map(o => ({
          roomNumber: roomMap[String(o.roomId)] || o.roomNumber,
          units: Number(o.unitsConsumed ?? 0),
          amount: Number(o.tenantAmount ?? 0),
        })),
      });
      others.forEach(o => absorbed.add(o));
    });

    if (absorbed.size > 0) {
      data = data.filter(r => !absorbed.has(r)).map(r => folded.get(r) ?? r);
    }

    const roomLabelOf = (row: any) =>
      String(roomMap[String(row.roomId)] || row.roomNumber || "");

    return [...data].sort((a, b) => {
      const byRoom = naturalCompare(roomLabelOf(a), roomLabelOf(b));
      if (byRoom !== 0) return byRoom;
      return naturalCompare(a.tenantName ?? "", b.tenantName ?? "");
    });
  }, [tenantRows, selectedBranch, selectedFlatId, rooms, selectedRoomId, roomMap, tenantById]);

  /* ─── ROOM TRANSFER DISPLAY HELPERS ─────────────────────── */

  // Combined units / amount of ONE tenant across every room row on this page.
  // Transferred tenants are already folded into one row above, so this only
  // matters when a fold was not possible (e.g. rows on different pages).
  const tenantTotals = useMemo(() => {
    const m = new Map<number, { units: number; amount: number; count: number }>();
    filteredTenantRows.forEach(row => {
      if (row.tenantId == null || row.informational) return;
      const k = Number(row.tenantId);
      const c = m.get(k) ?? { units: 0, amount: 0, count: 0 };
      c.units  += Number(row.unitsConsumed ?? 0);
      c.amount += Number(row.tenantAmount ?? 0);
      c.count  += 1;
      m.set(k, c);
    });
    return m;
  }, [filteredTenantRows]);

  const getTransferNote = (row: any): string | null => {
    if (row.tenantId == null || row.informational) return null;
    const list = transferMap[Number(row.tenantId)];
    if (!list?.length) return null;

    const rid = Number(row.roomId);
    const out = list.find(tr => Number(tr.previousRoomId ?? tr.previousRoom?.id) === rid);
    const inn = list.find(tr => Number(tr.newRoomId ?? tr.newRoom?.id) === rid);

    if (out) {
      const fin = out.previousRoomFinalReading;
      const curr = Number(row.currentReading ?? 0);
      // Show the reading THIS month's row actually bills to (never above it).
      const billedTill = fin != null ? (curr > 0 ? Math.min(Number(fin), curr) : fin) : null;
      return `Transferred out${out.effectiveDate ? ` on ${out.effectiveDate}` : ""}` +
        (billedTill != null ? ` · billed here till reading ${billedTill}` : "");
    }
    if (inn) {
      const join = inn.newRoomJoinReading;
      return `Transferred in${inn.effectiveDate ? ` on ${inn.effectiveDate}` : ""}` +
        (join != null ? ` · billed from reading ${join}` : "");
    }
    return null;
  };

  return { filteredTenantRows, tenantTotals, getTransferNote };
}
