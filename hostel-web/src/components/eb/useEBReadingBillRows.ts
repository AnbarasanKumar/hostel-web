import { useEffect } from 'react';
import { getTenantWiseEBBill } from '@/lib/store';
import type { EBReading, Room } from '@/lib/types';
import { BILL_CONCURRENCY, runPool, type BillUnit, UNITS_PER_PAGE } from '@/components/eb/ebHelpers';

const DEBUG_EB_BILLS = false;

export function useEBReadingBillRows(context: Record<string, any>) {
  const { pageUnits, billUnits, currentPage, roomMap, rooms, monthlyTenants, tenantById, tenants, calculateInformationalShare, allReadings, selMonth, selYear, cacheGenRef, billCacheRef, rowsCacheRef, setTenantRows, setBillsLoading } = context;

  useEffect(() => {
    let cancelled = false;
    const gen = cacheGenRef.current;

    const resolveBillRoomId = (
      b: any,
      flatId: number | null | undefined
    ): number | undefined => {
      const sameNumber = rooms.filter(rm => rm.roomNumber === b.roomNumber);
      if (flatId != null) {
        const inFlat = sameNumber.find(rm => String(rm.flatId) === String(flatId));
        if (inFlat) return inFlat.id;
      }
      if (b.tenantId != null) {
        const t = tenantById.get(Number(b.tenantId));
        if (t?.roomId != null) return Number(t.roomId);
      }
      return sameNumber[0]?.id;
    };

    const tagMoved = (rows: any[]) =>
      rows.map(row => {
        const t = row.tenantId != null ? tenantById.get(Number(row.tenantId)) : undefined;
        return t?.roomId != null && row.roomId != null && String(t.roomId) !== String(row.roomId)
          ? { ...row, movedTo: roomMap[String(t.roomId)] }
          : row;
      });

    const fetchBills = (params: {
      flatId?: number;
      roomId?: number;
      month: number;
      year: number;
    }): Promise<any[]> => {
      const key = `${params.flatId != null ? "f" + params.flatId : "r" + params.roomId}:${params.month}:${params.year}`;
      const hit = billCacheRef.current.get(key);
      if (hit) return hit;
      const p = getTenantWiseEBBill(params);
      if (gen === cacheGenRef.current) {
        billCacheRef.current.set(key, p);
        p.catch(() => {
          if (billCacheRef.current.get(key) === p) billCacheRef.current.delete(key);
        });
      }
      return p;
    };

    const monthlyIds = new Set(monthlyTenants.map(t => Number(t.id)));

    const buildInfoRows = (r: EBReading): any[] => {
      const room = rooms.find(rm => rm.id === r.roomId);
      const tenantIdRaw = (r as any).tenantId;
      const tenantId = tenantIdRaw != null ? Number(tenantIdRaw) : null;
      const tenant = tenantId != null ? tenantById.get(tenantId) : undefined;

      const prevReading = Number(r.previousReading ?? 0);
      const currReading = Number(r.currentReading ?? 0);
      const rate = Number((r as any).ebRate ?? 0) || 13;

      const flatId = room?.flatId ?? null;
      const occupants = flatId != null
        ? tenants.filter(t => {
            const tRoom = rooms.find(rm => rm.id === t.roomId);
            return tRoom?.flatId != null && String(tRoom.flatId) === String(flatId);
          })
        : tenants.filter(t => String(t.roomId) === String(r.roomId));

      const storedUnits  = Number((r as any).unitsConsumed ?? 0);
      const storedAmount = Number((r as any).ebAmount ?? 0);

      let grossUnits  = storedUnits;
      let grossAmount = storedAmount;

      if (!grossUnits && !grossAmount && tenantId != null) {
        const computed = calculateInformationalShare(
          tenantId, prevReading, currReading, rate, occupants,
          flatId, r.roomId ?? null
        );
        grossUnits  = computed.units;
        grossAmount = computed.amount;
      }

      const advancePaid = Number(tenant?.ebAmount ?? 0);
      const netAmount   = grossAmount - advancePaid;

      return [{
        id: r.id,
        roomId: r.roomId,
        flatId: room?.flatId ?? null,
        roomNumber: room?.roomNumber ?? "-",
        flatNumber: "-",
        branchId: (r as any).branchId ?? null,
        branchName: (r as any).branchName ?? null,
        tenantName: (r as any).tenantName ?? tenant?.name ?? "Daily tenant",
        previousReading: r.previousReading,
        currentReading: r.currentReading,
        acPreviousReading: r.acPreviousReading,
        acCurrentReading: r.acCurrentReading,
        unitsConsumed: grossUnits,
        tenantAmount: grossAmount,
        ebRate: rate,
        advancePaid,
        netAmount,
        informational: true,
      }];
    };

    const buildFlatRows = async (r: EBReading): Promise<any[]> => {
      const bills = await fetchBills({
        flatId: r.flatId!,
        month: r.month,
        year: r.year,
      });

      if (DEBUG_EB_BILLS) {
        console.log("EB bills (flat)", r.flatId, r.month, r.year,
          bills.map((b: any) => [b.tenantName, b.roomNumber, b.previousReading, b.currentReading, b.totalUnits, b.amount]));
      }

      const rows: any[] = [];

      bills
        .filter((b: any) => b.tenantId == null || monthlyIds.has(Number(b.tenantId)))
        .forEach((b: any) => {
          const billTenant = b.tenantId != null ? tenantById.get(Number(b.tenantId)) : undefined;
          rows.push({
            id: r.id,
            roomId: resolveBillRoomId(b, r.flatId),
            flatId: r.flatId,
            roomNumber: b.roomNumber,
            flatNumber: b.flatNumber,
            branchId: (r as any).branchId ?? null,
            branchName: (r as any).branchName ?? null,
            tenantId: b.tenantId ?? null,
            tenantName: b.tenantName,
            checkedOut: billTenant?.status === "Checked_Out",
            previousReading: b.previousReading,
            currentReading: b.currentReading,
            acPreviousReading: b.acPreviousReading,
            acCurrentReading: b.acCurrentReading,
            unitsConsumed: b.totalUnits,
            tenantAmount: b.amount,
            ebRate: Number((r as any).ebRate ?? 0) || null,
          });
        });

      return rows;
    };

    const buildRoomRows = async (r: EBReading): Promise<any[]> => {
      const room = rooms.find(rm => rm.id === r.roomId);
      if (!room) return [];

      const bills = await fetchBills({
        roomId: r.roomId!,
        month: r.month,
        year: r.year,
      });

      if (DEBUG_EB_BILLS) {
        console.log("EB bills (room)", r.roomId, r.month, r.year,
          bills.map((b: any) => [b.tenantName, b.roomNumber, b.previousReading, b.currentReading, b.totalUnits, b.amount]));
      }

      const matchedBills = bills.filter(
        (b: any) => b.tenantId == null || monthlyIds.has(Number(b.tenantId))
      );

      const rows: any[] = [];

      if (matchedBills.length > 0) {
        matchedBills.forEach((b: any) => {
          const billTenant = b.tenantId != null ? tenantById.get(Number(b.tenantId)) : undefined;
          rows.push({
            id: r.id,
            roomId: room.id,
            flatId: room.flatId,
            roomNumber: room.roomNumber,
            flatNumber: b.flatNumber,
            branchId: (r as any).branchId ?? null,
            branchName: (r as any).branchName ?? null,
            tenantId: b.tenantId ?? null,
            tenantName: b.tenantName,
            checkedOut: billTenant?.status === "Checked_Out",
            previousReading: b.previousReading ?? r.previousReading,
            currentReading: b.currentReading ?? r.currentReading,
            acPreviousReading: b.acPreviousReading,
            acCurrentReading: b.acCurrentReading,
            unitsConsumed: Number(b.totalUnits ?? 0),
            tenantAmount: b.amount,
            ebRate: Number((r as any).ebRate ?? 0) || null,
          });
        });
      } else if (bills.length === 0) {
        rows.push({
          id: r.id,
          roomId: room.id,
          flatId: room.flatId,
          roomNumber: room.roomNumber,
          flatNumber: "-",
          branchId: (r as any).branchId ?? null,
          branchName: (r as any).branchName ?? null,
          tenantName: "-",
          previousReading: r.previousReading,
          currentReading: r.currentReading,
          acPreviousReading: r.acPreviousReading,
          acCurrentReading: r.acCurrentReading,
          unitsConsumed:
            r.currentReading != null && r.previousReading != null
              ? Number(r.currentReading) - Number(r.previousReading)
              : 0,
          tenantAmount: 0,
          ebRate: Number((r as any).ebRate ?? 0) || null,
        });
      }

      return rows;
    };

    const buildUnitRows = (u: BillUnit): Promise<any[]> => {
      const ck = `${selMonth}-${selYear}:${u.key}`;
      const hit = rowsCacheRef.current.get(ck);
      if (hit) return hit;

      const p: Promise<any[]> = Promise.resolve().then(async () => {
        try {
          return u.kind === "info" ? buildInfoRows(u.r)
            : u.kind === "flat" ? await buildFlatRows(u.r)
            : await buildRoomRows(u.r);
        } catch {
          if (rowsCacheRef.current.get(ck) === p) rowsCacheRef.current.delete(ck);
          return [];
        }
      });
      if (gen === cacheGenRef.current) rowsCacheRef.current.set(ck, p);
      return p;
    };

    const run = async () => {
      if (pageUnits.length === 0) {
        setTenantRows([]);
        setBillsLoading(false);
        return;
      }

      setBillsLoading(true);

      const byKey = new Map<string, any[]>();
      const publish = () => {
        if (cancelled) return;
        setTenantRows(tagMoved(pageUnits.flatMap(u => byKey.get(u.key) ?? [])));
      };

      await runPool<BillUnit>(pageUnits, BILL_CONCURRENCY, async u => {
        if (cancelled) return;
        byKey.set(u.key, await buildUnitRows(u));
        publish();
      });

      if (cancelled) return;
      setBillsLoading(false);

      const nextUnits = billUnits.slice(
        (currentPage + 1) * UNITS_PER_PAGE,
        (currentPage + 2) * UNITS_PER_PAGE
      );
      await runPool<BillUnit>(nextUnits, 1, async u => {
        if (cancelled) return;
        await buildUnitRows(u);
      });
    };

    run();

    return () => { cancelled = true; };
  }, [pageUnits, billUnits, currentPage, roomMap, rooms, monthlyTenants, tenantById, tenants, calculateInformationalShare, allReadings, selMonth, selYear]);


}
