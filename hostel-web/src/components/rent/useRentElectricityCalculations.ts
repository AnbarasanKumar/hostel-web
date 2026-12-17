import { useCallback, useMemo } from 'react';
import type { Room, Tenant } from '@/lib/types';
import { isInformationalReading } from '@/components/rent/rentTypes';

export function useRentElectricityCalculations(context: Record<string, any>) {
  const { allEBReadings, month, year, roomById, getOccupants, tenantsByRoomId, tenantsByFlatId } = context;

  const tenantLastBilledReadingAll = useMemo(() => {
    const map = new Map<number, number>();
    allEBReadings.forEach((r: any) => {
      if (r.tenantId == null) return;
      const val = Number(r.currentReading ?? 0);
      const key = Number(r.tenantId);
      const prevMax = map.get(key);
      if (prevMax == null || val > prevMax) map.set(key, val);
    });
    return map;
  }, [allEBReadings]);

  const calculateInformationalShare = useCallback(
    (
      targetTenantId: number,
      prevReading: number,
      currReading: number,
      rate: number,
      occupants: Tenant[]
    ): { units: number; amount: number } => {
      if (!(currReading > prevReading) || occupants.length === 0) {
        return { units: 0, amount: 0 };
      }

      const isPresentInSegment = (t: Tenant, segStart: number, segEnd: number): boolean => {
        const join = Number(t.joinReading);
        if (!Number.isFinite(join) || join > segStart) return false;

        if (Number(t.id) === targetTenantId) {
          return currReading >= segEnd;
        }

        const lastBilled = tenantLastBilledReadingAll.get(Number(t.id));
        if (lastBilled != null && lastBilled >= segStart) return false;

        if (t.status === "Checked_Out") {
          const co = Number(t.checkoutReading);
          if (!Number.isFinite(co)) return false;
          return co >= segEnd;
        }

        return true;
      };

      const boundarySet = new Set<number>();
      occupants.forEach(t => {
        const join = Number(t.joinReading);
        if (Number.isFinite(join) && join > prevReading && join < currReading) {
          boundarySet.add(join);
        }
        if (Number(t.id) !== targetTenantId && t.status === "Checked_Out") {
          const co = Number(t.checkoutReading);
          if (Number.isFinite(co) && co > prevReading && co < currReading) {
            boundarySet.add(co);
          }
        }
      });

      const points = [
        prevReading,
        ...Array.from(boundarySet).sort((a, b) => a - b),
        currReading,
      ];

      let units = 0;
      let amount = 0;

      for (let i = 0; i < points.length - 1; i++) {
        const segStart = points[i];
        const segEnd = points[i + 1];
        const segUnits = segEnd - segStart;
        if (segUnits <= 0) continue;

        const presentInSegment = occupants.filter(t => isPresentInSegment(t, segStart, segEnd));
        const presentCount = presentInSegment.length || 1;
        const tenantPresent = presentInSegment.some(t => Number(t.id) === targetTenantId);

        if (tenantPresent) {
          units  += segUnits / presentCount;
          amount += (segUnits * rate) / presentCount;
        }
      }

      return { units, amount };
    },
    [tenantLastBilledReadingAll]
  );

  const informationalByTenant = useMemo(() => {
    const map = new Map<number, any>();
    allEBReadings.forEach((r: any) => {
      if (Number(r.month) !== month || Number(r.year) !== year) return;
      if (!isInformationalReading(r)) return;
      const tid = Number(r.tenantId);
      const existing = map.get(tid);
      if (!existing || Number(r.id ?? 0) > Number(existing.id ?? 0)) {
        map.set(tid, r);
      }
    });
    return map;
  }, [allEBReadings, month, year]);

  const resolveInformationalAmount = useCallback(
    (tenantId: number, r: any): number => {
      const storedUnits  = Number(r.unitsConsumed ?? 0);
      const storedAmount = Number(r.ebAmount ?? 0);
      if (storedUnits || storedAmount) return storedAmount;

      const prevReading = Number(r.previousReading ?? 0);
      const currReading = Number(r.currentReading ?? 0);
      const rate = Number(r.ebRate ?? 0) || 13;
      const room = r.roomId != null ? roomById.get(String(r.roomId)) : undefined;
      const occupants = getOccupants(room, r.roomId);

      return calculateInformationalShare(tenantId, prevReading, currReading, rate, occupants).amount;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roomById, tenantsByRoomId, tenantsByFlatId, calculateInformationalShare]
  );

  const resolveTenantEB = (
    tenant: Tenant | undefined,
    room: Room | undefined,
    liveEB: number,
    infoReading: any | undefined,
    tenantId: number
  ): { eb: number; usedInfo: boolean } => {
    if (!infoReading) return { eb: liveEB, usedInfo: false };

    const isCheckedOut = tenant?.status === "Checked_Out";
    const sameRoom =
      infoReading.roomId != null &&
      room != null &&
      String(infoReading.roomId) === String(room.id);

    if (isCheckedOut || sameRoom) {
      return { eb: liveEB, usedInfo: false };
    }

    return {
      eb: liveEB + resolveInformationalAmount(tenantId, infoReading),
      usedInfo: true,
    };
  };


  return { calculateInformationalShare, informationalByTenant, resolveInformationalAmount, resolveTenantEB };
}
