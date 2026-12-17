import { useEffect } from "react";
import { getTenantWiseEBBill } from "@/lib/store";
import { toast } from "sonner";
import type { Room } from "@/lib/types";
import type { EBBillRow } from "@/components/rent/rentTypes";
import { checkedInAfterMonth, extractFlatNumber, extractRoomNumber } from "@/components/rent/rentTypes";

const EB_CONCURRENCY = 6;

export function useRentEBBills(context: Record<string, any>) {
  const {
    rooms,
    tenants,
    month,
    year,
    isFuturePeriod,
    prevMonth,
    prevYear,
    roomById,
    roomByNumber,
    tenantsByRoomId,
    setEbBillsMap,
    ebBillsMapRef,
    fetchedEBKeys,
    ebRunIds,
    getValidCache,
    carryUnbilledEB,
  } = context;

  useEffect(() => {
    if (rooms.length === 0) return;
    if (isFuturePeriod) return;

    const ensureEB = (month: number, year: number) => {
      const key = `${month}-${year}`;
      if (fetchedEBKeys.current.has(key)) return;
      fetchedEBKeys.current.add(key);

      const myRun = (ebRunIds.current.get(key) ?? 0) + 1;
      ebRunIds.current.set(key, myRun);
      const stillCurrent = () => ebRunIds.current.get(key) === myRun;

      // Only rooms that have (or had) a tenant who was already checked in by
      // the end of this month need an EB request. Empty rooms are skipped.
      const activeRoomIds = new Set<string>();
      tenants.forEach((t) => {
        if (t.roomId == null) return;
        if (checkedInAfterMonth(t.checkInDate, month, year)) return;
        activeRoomIds.add(String(t.roomId));
      });

      const flatIds = [
        ...new Set(
          rooms
            .filter((r) => r.flatId && activeRoomIds.has(String(r.id)))
            .map((r) => r.flatId as number)
        ),
      ];
      const standaloneRooms = rooms.filter(
        (r) => !r.flatId && activeRoomIds.has(String(r.id))
      );

      const tenantRoomLookup = new Map<number, Room>();
      tenants.forEach((t) => {
        const room = roomById.get(String(t.roomId));
        if (room) tenantRoomLookup.set(Number(t.id), room);
      });

      const roomByNumberLocal = roomByNumber;

      const flatJob = (flatId: number) => async (): Promise<EBBillRow[]> => {
        try {
          const bills = await getTenantWiseEBBill({ flatId, roomId: null, month, year });
          if (!bills || bills.length === 0) return [];

          return bills
            .filter((b: any) => {
              if (b.tenantId != null) {
                const room = tenantRoomLookup.get(Number(b.tenantId));
                if (room) return String(room.flatId) === String(flatId);
              }
              const echoedRoomNumber = extractRoomNumber(b);
              if (echoedRoomNumber) {
                const room = roomByNumberLocal.get(echoedRoomNumber);
                if (room) return String(room.flatId) === String(flatId);
              }
              return false;
            })
            .map((b): EBBillRow => {
              const bAny = b as any;
              let roomNumber = extractRoomNumber(bAny);
              let flatNumber = extractFlatNumber(bAny);

              if (!roomNumber && bAny.tenantId) {
                const room = tenantRoomLookup.get(Number(bAny.tenantId));
                if (room) roomNumber = room.roomNumber;
              }
              if (!flatNumber) flatNumber = String(flatId);

              return { ...b, roomNumber, flatNumber, month, year };
            });
        } catch {
          return [];
        }
      };

      const roomJob = (room: Room) => async (): Promise<EBBillRow[]> => {
        try {
          const bills = await getTenantWiseEBBill({ roomId: room.id, flatId: null, month, year });
          if (!bills || bills.length === 0) return [];

          const roomTenantIds = new Set(
            (tenantsByRoomId.get(String(room.id)) ?? []).map((t) => Number(t.id))
          );

          return bills
            .filter((b: any) => {
              if (b.tenantId != null) {
                if (roomTenantIds.has(Number(b.tenantId))) return true;
                // Transferred tenant: the bill belongs to the room whose meter
                // produced it (e.g. Amal's Nov EB from "Room Transfer").
                const echoed = extractRoomNumber(b);
                return !!echoed && echoed === room.roomNumber;
              }
              const echoedRoomNumber = extractRoomNumber(b);
              if (echoedRoomNumber) return echoedRoomNumber === room.roomNumber;
              return false;
            })
            .map((b): EBBillRow => {
              const bAny = b as any;
              const flatNumber =
                extractFlatNumber(bAny) ||
                (room as any).flatNumber ||
                (room as any).flatName ||
                "";
              return { ...b, roomNumber: room.roomNumber, flatNumber, month, year };
            });
        } catch {
          return [];
        }
      };

      const jobs: (() => Promise<EBBillRow[]>)[] = [
        ...flatIds.map(flatJob),
        ...standaloneRooms.map(roomJob),
      ];

      // Merge job results in job order.
      // • The same tenant twice from the SAME job is a plain duplicate → dropped.
      // • The same tenant from DIFFERENT jobs is a transferred tenant (old-room
      //   share + new-room share, e.g. Amal in Dec: ₹130 + ₹325 = ₹455). The
      //   shares are ADDED and shown as ONE row in the tenant's CURRENT room.
      // A fresh copy is made on every call, so partial (progressive) merges
      // never accumulate twice.
      const merge = (results: (EBBillRow[] | undefined)[]): EBBillRow[] => {
        const byTenant = new Map<number, { row: any; jobs: Set<number> }>();
        const out: EBBillRow[] = [];
        results.forEach((list, jobIdx) => {
          if (!list) return;
          for (const b of list as any[]) {
            if (b.tenantId == null) {
              out.push(b);
              continue;
            }
            const tid = Number(b.tenantId);
            const hit = byTenant.get(tid);
            if (!hit) {
              const row = { ...b };
              byTenant.set(tid, { row, jobs: new Set([jobIdx]) });
              out.push(row);
              continue;
            }
            if (hit.jobs.has(jobIdx)) continue; // duplicate inside one job
            hit.jobs.add(jobIdx);

            hit.row.amount = Number(hit.row.amount ?? 0) + Number(b.amount ?? 0);
            hit.row.unitsConsumed =
              Number(hit.row.unitsConsumed ?? 0) + Number(b.unitsConsumed ?? 0);

            const cur = tenantRoomLookup.get(tid);
            if (cur) {
              hit.row.roomNumber = cur.roomNumber;
              hit.row.roomId = Number(cur.id);
              hit.row.flatNumber =
                (cur as any).flatNumber ||
                (cur as any).flatName ||
                hit.row.flatNumber;
            }
          }
        });
        return out;
      };

      const publish = (bills: EBBillRow[]) => {
        setEbBillsMap((prev) => {
          const next = new Map(prev);
          next.set(key, bills);
          return next;
        });
      };

      // If this month is already on screen (cached), only swap at the very end
      // to avoid flicker. First-time loads show rows progressively.
      const hadExisting = ebBillsMapRef.current.has(key);

      const run = async () => {
        if (jobs.length === 0) {
          if (stillCurrent()) publish([]);
          return;
        }

        const results: (EBBillRow[] | undefined)[] = new Array(jobs.length);
        let next = 0;
        let sinceFlush = 0;

        const worker = async () => {
          while (true) {
            const i = next++;
            if (i >= jobs.length) return;
            results[i] = await jobs[i]();
            sinceFlush++;
            if (!hadExisting && sinceFlush >= EB_CONCURRENCY && stillCurrent()) {
              sinceFlush = 0;
              publish(merge(results));
            }
          }
        };

        await Promise.all(
          Array.from({ length: Math.min(EB_CONCURRENCY, jobs.length) }, worker)
        );

        if (!stillCurrent()) return;
        const finalBills = merge(results);
        publish(finalBills);

        const cache = getValidCache();
        if (cache) cache.ebBills = new Map(cache.ebBills).set(key, finalBills);
      };

      run().catch(() => {
        toast.error("Failed to load EB data");
        if (stillCurrent()) publish([]);
      });
    };

    ensureEB(month, year);
    if (carryUnbilledEB) ensureEB(prevMonth, prevYear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, tenants, month, year, isFuturePeriod]);

}
