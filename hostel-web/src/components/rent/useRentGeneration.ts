import { generateRent } from "@/lib/store";
import { MONTHS, Rent, Room, Tenant } from "@/lib/types";
import { toast } from "sonner";
import { checkedInAfterMonth } from "@/components/rent/rentTypes";
import type { RentRow, EBBillRow } from "@/components/rent/rentTypes";
import type { CycleRentPreview } from "@/lib/rentPreview";

interface RentGenerationOptions {
  month: number;
  year: number;
  isFuturePeriod: boolean;
  billEBBeforeCheckin: boolean;
  ebBills: EBBillRow[];
  tenantMap: Map<number, Tenant>;
  rentsByTenant: Map<number, Rent[]>;
  informationalByTenant: Map<number, any>;
  getRoomObj: (roomNumber: string) => Room | undefined;
  getRoomById: (roomId: string | number) => Room | undefined;
  getRentStatus: (tenantId: number, roomNumber: string, roomId?: string | number) => Rent | undefined;
  getCyclePreview: (tenantId: number, room?: Room) => CycleRentPreview | null;
  isDailyTenant: (tenant?: Tenant) => boolean;
  computeDailyAdvance: (tenant: Tenant) => { advanceRent: number; advanceEB: number };
  resolveTenantRent: (tenantId: number, room?: Room) => number;
  resolveTenantEB: (
    tenant: Tenant | undefined,
    room: Room | undefined,
    liveEB: number,
    infoReading: any,
    tenantId: number
  ) => { eb: number; usedInfo: boolean };
  resolveInformationalAmount: (tenantId: number, reading: any) => number;
  reload: (mode?: "full" | "light") => Promise<void>;
}

/** Rent generation workflows, separated from RentPage's rendering and row state. */
export default function useRentGeneration({
  month, year, isFuturePeriod, billEBBeforeCheckin, ebBills, tenantMap, rentsByTenant,
  informationalByTenant, getRoomObj, getRoomById, getRentStatus, getCyclePreview,
  isDailyTenant, computeDailyAdvance, resolveTenantRent, resolveTenantEB,
  resolveInformationalAmount, reload,
}: RentGenerationOptions) {
  const handleGenerate = async (bill: RentRow) => {
    if (isFuturePeriod) {
      return toast.error(`Rent can't be generated for ${MONTHS[month - 1]} ${year} — that month hasn't started yet`);
    }
    let room = getRoomObj(bill.roomNumber);
    if (!room) {
      const tenant = tenantMap.get(bill.tenantId);
      if (tenant) room = getRoomById(tenant.roomId);
    }

    if (!room) return toast.error("Room not found for this tenant");
    if (!Number(bill.tenantId)) return toast.error("No tenant is assigned to this room - rent can't be generated");

    if (bill.noEbReading && !confirm(
      `No EB reading has been entered for ${bill.tenantName}'s room/flat this month.\n\n` +
        `Generate rent WITHOUT EB? The EB amount will not be added to this bill later.`
    )) return;

    const tenant = tenantMap.get(bill.tenantId);
    const daily = tenant && isDailyTenant(tenant);
    const rentAmount = daily ? 0 : resolveTenantRent(bill.tenantId, room);
    const ebAmount = Math.round(daily ? Math.max(0, -(bill.ebBalance ?? 0)) : bill.amount);

    try {
      await generateRent({
        tenantId: String(bill.tenantId), roomId: String(room.id), rentMonth: month,
        rentYear: year, rentAmount, ebAmount,
      });
      toast.success((bill.creditPreview ?? 0) > 0
        ? `Rent generated for ${bill.tenantName} (₹${new Intl.NumberFormat("en-IN").format(bill.creditPreview ?? 0)} earlier credit adjusted)`
        : `Rent generated for ${bill.tenantName}`);
      void reload("light");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to generate rent");
    }
  };

  const handleGenerateAll = async () => {
    if (isFuturePeriod) {
      return toast.error(`Rent can't be generated for ${MONTHS[month - 1]} ${year} — that month hasn't started yet`);
    }
    if (!confirm("Generate rent for all tenants?")) return;

    let skippedNotStarted = 0;
    const candidateBills = ebBills.filter((bill) => {
      const row = bill as any;
      if (!Number(row.tenantId)) return false;
      let room = getRoomObj(bill.roomNumber);
      if (!room) {
        const tenant = tenantMap.get(Number(row.tenantId));
        if (tenant) room = getRoomById(tenant.roomId);
      }
      const tenant = row.tenantId != null ? tenantMap.get(Number(row.tenantId)) : undefined;
      const preCheckIn = checkedInAfterMonth(tenant?.checkInDate, month, year);
      if (preCheckIn && !(billEBBeforeCheckin && Number(row.amount ?? 0) > 0)) return false;
      if (getRentStatus(row.tenantId, bill.roomNumber, room?.id)) return false;
      const cycle = preCheckIn ? null : getCyclePreview(Number(row.tenantId), room);
      if (cycle && !cycle.billable) {
        skippedNotStarted++;
        return false;
      }
      return true;
    });

    const noEbCount = candidateBills.filter((bill) => (bill as any).noEbReading).length;
    let billsToGenerate = candidateBills;
    if (noEbCount > 0 && !confirm(
      `${noEbCount} tenant(s) have no EB reading for ${MONTHS[month - 1]} ${year}.\n\n` +
        `OK  = generate their rent WITHOUT EB (EB will not be added to those bills later)\n` +
        `Cancel = skip them and generate only tenants that have an EB reading`
    )) {
      billsToGenerate = candidateBills.filter((bill) => !(bill as any).noEbReading);
    }

    if (billsToGenerate.length === 0 && informationalByTenant.size === 0) {
      toast.info(skippedNotStarted > 0
        ? `Nothing can be generated yet - ${skippedNotStarted} tenant(s) have a rent cycle that starts later`
        : "No rents left to generate for this month");
      return;
    }

    const mergedInformationalTenantIds = new Set<number>();
    try {
      const results = await Promise.allSettled(billsToGenerate.map(async (bill) => {
        const row = bill as any;
        if (!Number(row.tenantId)) return;
        let room = getRoomObj(bill.roomNumber);
        if (!room) {
          const tenant = tenantMap.get(Number(row.tenantId));
          if (tenant) room = getRoomById(tenant.roomId);
        }
        if (!room) return;

        const tenant = tenantMap.get(Number(row.tenantId));
        if (tenant && isDailyTenant(tenant)) {
          const { advanceEB } = computeDailyAdvance(tenant);
          const ebBalance = Math.round(advanceEB - (row.amount ?? 0));
          if (ebBalance >= 0) return;
          await generateRent({ tenantId: String(row.tenantId), roomId: String(room.id), rentMonth: month, rentYear: year, rentAmount: 0, ebAmount: -ebBalance });
          return;
        }

        const infoReading = informationalByTenant.get(Number(row.tenantId));
        const resolved = resolveTenantEB(tenant, room, row.amount ?? 0, infoReading, Number(row.tenantId));
        if (resolved.usedInfo) mergedInformationalTenantIds.add(Number(row.tenantId));
        await generateRent({
          tenantId: String(row.tenantId), roomId: String(room.id), rentMonth: month,
          rentYear: year, rentAmount: resolveTenantRent(Number(row.tenantId), room),
          ebAmount: Math.round(resolved.eb),
        });
      }));

      const rejected = results.filter((result) => result.status === "rejected") as PromiseRejectedResult[];
      const firstError = (rejected[0]?.reason as any)?.response?.data?.message || (rejected[0]?.reason as any)?.message;

      await Promise.all(Array.from(informationalByTenant.entries()).map(async ([tenantIdRaw, reading]) => {
        const tenantId = Number(tenantIdRaw);
        if (mergedInformationalTenantIds.has(tenantId)) return;
        const tenant = tenantMap.get(tenantId);
        if (!tenant || !isDailyTenant(tenant)) return;
        const room = (reading.roomId != null ? getRoomById(reading.roomId) : undefined) ?? getRoomById(tenant.roomId);
        if (!room) return;
        const alreadyHasRent = (rentsByTenant.get(tenantId) ?? []).some((rent) =>
          Number(rent.rentMonth) === month && Number(rent.rentYear) === year && String(rent.roomId) === String(room.id));
        if (alreadyHasRent) return;
        const grossAmount = Math.round(resolveInformationalAmount(tenantId, reading));
        const { advanceEB } = computeDailyAdvance(tenant);
        const ebBalance = Math.round(advanceEB - grossAmount);
        if (ebBalance >= 0) return;
        await generateRent({ tenantId: String(tenantId), roomId: String(room.id), rentMonth: month, rentYear: year, rentAmount: 0, ebAmount: -ebBalance });
      }));

      const notes: string[] = [];
      if (skippedNotStarted > 0) notes.push(`${skippedNotStarted} skipped (cycle not started yet)`);
      if (rejected.length > 0) notes.push(`${rejected.length} failed${firstError ? ` (${firstError})` : ""}`);
      if (notes.length > 0) toast.warning(`Rents generated — ${notes.join(", ")}`);
      else toast.success("All rents generated");
      void reload("light");
    } catch {
      toast.error("Failed generating rents");
    }
  };

  return { handleGenerate, handleGenerateAll };
}
