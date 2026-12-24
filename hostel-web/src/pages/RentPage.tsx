import { useRentRecordCalculations } from "@/components/rent/useRentRecordCalculations";
import { useRentElectricityCalculations } from "@/components/rent/useRentElectricityCalculations";
import { useEffect, useState, useRef, useMemo, useCallback, useDeferredValue } from "react";
import api from "@/lib/api";

import {
  getRooms,
  getRents,
  getTenants,
  getEBReadings,
  recordPayment,
  getUserRole,
  getBranchId,
  fetchAllPages,
  getPendingDamageSummary,
  getRentDueConfig,
} from "@/lib/store";

import {
  Room,
  Rent,
  Tenant,
  EBReading,
  MONTHS,
  PaymentMode,
  RentDueConfig,
} from "@/lib/types";


import { toast } from "sonner";
import { ChevronRight } from "lucide-react";
import { computeRentBreakdown, type RentBreakdown } from "@/lib/RentCalculation";
import { computeRentDue, NO_DUE_CONFIG, NO_DUE_RESULT, type RentDueResult } from "@/lib/rentDue";
import { parseLocalDate, fmtDate } from "@/lib/rentCycle";
import { previewCycleRent, toISODate, type BranchRentConfig } from "@/lib/rentPreview";
import {
  type EBBillRow,
  type PageSnapshot,
  type RentRow,
  isInformationalReading,
  checkedInAfterMonth,
  isCheckInMonth,
  isFixedDue,
} from "@/components/rent/rentTypes";
import { exportRentReportToExcel } from "@/components/rent/rentExcelExport";
import useRentGeneration from "@/components/rent/useRentGeneration";
import { RENT_PAGE_CSS } from "@/components/rent/rentPageStyles";
import RentCollectionPanel from "@/components/rent/RentCollectionPanel";
import { useRentRowData } from "@/components/rent/useRentRowData";
import { useRentEBBills } from "@/components/rent/useRentEBBills";

/* ══════════════════════════════════════════════════════════════════
   PERFORMANCE NOTES (why this page is now fast)
   1. fetchAllPages used page size 10 → hundreds of HTTP calls. Now 500
      per request (1–2 calls per list instead of 50+).
   2. Stale-while-revalidate cache: coming back to the page shows the
      last data INSTANTLY, then refreshes in the background.
   3. EB bills are only requested for rooms/flats that really have
      tenants, with limited concurrency, and rows appear as results
      arrive (no waiting for the slowest request).
   4. Payment / Generate only refresh rents + tenants + damages
      ("light" reload) instead of reloading everything.
   5. Lookups use Maps (O(1)) instead of Array.find / filter per row.
   6. Search typing is deferred so it never blocks the UI.

   DAILY TENANT BILLING
   A daily-stay tenant is billed as:
       RENT  = daily rent only (days x per-day, e.g. 29 x 250 = 7,250)
       EB    = max(advance EB, actual EB used)
       TOTAL = RENT + EB + damage + pending
       PAID  = what was collected at check-in (tenant.totalAmount, e.g. 7,500)
   Applied to the three daily-row builders: ebRows, informationalRows and
   missingActiveRows (safety net).

   CHECK-IN MONTH: ADVANCE + REGISTRATION FEES
   In a tenant's check-in month the row shows what the tenant really
   owed and paid at check-in:
       TOTAL   = advance + registration + rent + EB + damage + due
                 (+ any tenant pending left over that is not part of these)
       PAID    = (advance + registration + rent) - tenant pending at check-in
       PENDING = TOTAL - PAID
   • Generated record : advance / registration come from the Rent record.
   • Not generated yet: they are PREVIEWED from the tenant.
   • Advance is a refundable deposit: if you sum TOTAL as "rent income" anywhere,
     subtract advanceAmount there.

   OVERPAYMENT CREDIT (NEW)
   If a tenant pays more than a bill (e.g. 9,500 on 9,255) the backend keeps the
   extra (245) as Rent.excessAmount on that bill and applies it to the NEXT
   bill when it is generated (Rent.creditApplied, included in paidAmount):
       Dec : total 9,255  paid 9,255  (+245 extra -> next month)
       Jan : total 9,255  paid   245  pending 9,010
   • Generated bill : paidAmount already contains the credit, nothing to add.
   • Not generated  : the credit is PREVIEWED here (getAvailableCredit) so the
     row already shows the reduced pending before "Generate" is pressed.

   GENERATE
   Every row without a rent record has an ACTIVE "Generate" button,
   and "ALL Generation" includes every row. If the backend refuses a
   request, its message is shown in the error toast.

   ALL ACTIVE TENANTS ARE LISTED
   A final "missing active tenants" pass adds a row for every Active
   tenant that is still uncovered. Such rows are billed WITHOUT EB (EB cell
   shows "—") until the EB bill returns a share for the tenant.

   EXCEL REPORT (room-wise, one row per bed)
   Needs the `xlsx` (SheetJS) package:  npm install xlsx

   PENDING AMT FIX
   Tenant.pendingAmount is loaded for the current month AND for each
   tenant's own check-in month (when no rent record has been generated yet).

   EB CARRY-OVER (FIXED: matches the EB Readings page)
   An ACTIVE tenant whose month was never billed is hidden from that month
   ONLY once the NEXT month's rent has actually been GENERATED (that bill
   absorbed this month's EB). A later month merely having an EB reading no
   longer hides the earlier month, so e.g. November stays visible with a
   Generate button, and its EB is carried into December only until November
   is generated.

   TRANSFERRED TENANTS
   A tenant who moved room (e.g. Amal: Room Transfer -> Room Transfer 1) keeps
   his EB bill in the room whose meter produced it (roomJob filter).

   DUE COLUMN (Business Model)
     • FIXED_DUE → DUE column shown; due is added to TOTAL.
     • NO_DUE    → DUE column hidden; no due is added to TOTAL.

   WHOLE RUPEES (payment fix)
   Every amount on this page is rounded to whole rupees, and a payment must
   be a whole number of rupees. An amount ABOVE the outstanding is allowed now:
   the extra becomes credit for the next month.
   ══════════════════════════════════════════════════════════════════ */

// When an EB bill exists for a tenant in a month BEFORE his check-in month
// (e.g. Aravind joined 8 Dec but the Nov reading of his room is assigned to
// him), show it as an EB-only row (rent 0) so it can be generated, and carry
// it into the next month until it is generated. Set to false to hide such EB.
const BILL_EB_BEFORE_CHECKIN = true;

// false (default): every month shows ONLY its own EB (same as the EB Readings
// page: Dec = Anbu 520, Amal 455, Aravind 975). An ungenerated month keeps its
// own row; once generated, an unpaid balance flows into the next month's
// PREVIOUS DUE column. true: the old behaviour, where an ungenerated month's EB
// is added into the next month's EB ("incl. Nov ₹325") and hidden once the next
// month is generated.
const CARRY_UNBILLED_EB = false;

const BIG_PAGE = 10;      // rows per request when loading whole lists
const CACHE_FRESH_MS = 15_000;
// Module-level (survives navigating away and back) caches.
let pageCache: PageSnapshot | null = null;
const dueConfigCache = new Map<string, RentDueConfig>();

const currentCacheKey = () =>
  `${sessionStorage.getItem("token")}|${getUserRole()}|${getBranchId()}`;

const getValidCache = (): PageSnapshot | null =>
  pageCache && pageCache.key === currentCacheKey() ? pageCache : null;

const RentPage = () => {
  const role      = getUserRole()?.toUpperCase();
  const branchId  = getBranchId();
  const hasAccess = true;

  // Instant first paint: hydrate from the module cache when it is valid.
  const initialCache = useMemo(() => getValidCache(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [rooms,          setRooms]          = useState<Room[]>(initialCache?.rooms ?? []);
  const [rents,          setRents]          = useState<Rent[]>(initialCache?.rents ?? []);
  const [tenants,        setTenants]        = useState<Tenant[]>(initialCache?.tenants ?? []);
  const [loaded,         setLoaded]         = useState<boolean>(!!initialCache);
  const [selectedBranch, setSelectedBranch] = useState(
    role !== "ADMIN" && branchId ? String(branchId) : "all"
  );
  const [selectedRoom, setSelectedRoom] = useState("all");

  const [dueConfigByBranch, setDueConfigByBranch] =
    useState<Map<string, RentDueConfig>>(() => new Map(dueConfigCache));

  const [ebBillsMap, setEbBillsMap] = useState<Map<string, EBBillRow[]>>(
    () => new Map(initialCache?.ebBills ?? [])
  );
  const ebBillsMapRef = useRef(ebBillsMap);
  ebBillsMapRef.current = ebBillsMap;

  const [allEBReadings, setAllEBReadings] = useState<EBReading[]>(initialCache?.readings ?? []);

  const [pendingDamageMap, setPendingDamageMap] = useState<Map<number, number>>(
    () =>
      new Map(
        Object.entries(initialCache?.pendingDamages ?? {}).map(([k, v]) => [Number(k), Number(v)])
      )
  );

  const [search, setSearch] = useState("");
  // Typing in the search box never blocks the UI: heavy row building uses the deferred value.
  const deferredSearch = useDeferredValue(search);
  const [month,  setMonth]  = useState(new Date().getMonth() + 1);
  const [year,   setYear]   = useState(new Date().getFullYear());

  // True while the Excel report is being built (disables the button).
  const [exporting, setExporting] = useState(false);

  // Cached keys are treated as already fetched until a full reload clears them.
  const fetchedEBKeys = useRef<Set<string>>(new Set(initialCache ? initialCache.ebBills.keys() : []));
  const ebRunIds      = useRef<Map<string, number>>(new Map());
  const loadingRef    = useRef(false);
  const queuedRef     = useRef<"none" | "light" | "full">("none");

  /* ── helpers ── */
  const normalizeStatus = (status?: string) => (status || "").toUpperCase();

  const currentYear  = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const yearOptions = Array.from(
    { length: 6 },
    (_, index) => currentYear - 5 + index
  );

  const isFuturePeriod =
    year > currentYear || (year === currentYear && month > currentMonth);

  const isCurrentPeriod = year === currentYear && month === currentMonth;

  useEffect(() => {
    if (year > currentYear) {
      setYear(currentYear);
      setMonth(currentMonth);
    } else if (year === currentYear && month > currentMonth) {
      setMonth(currentMonth);
    }
  }, [month, year, currentMonth, currentYear]);

  const ebKey = `${month}-${year}`;

  // Previous / next month of the selected period (EB carry-over).
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear  = month === 1 ? year - 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear  = month === 12 ? year + 1 : year;
  const prevKey   = `${prevMonth}-${prevYear}`;
  const prevLabel = new Date(prevYear, prevMonth - 1, 1).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
  });

  // Raw EB bills of the selected month exactly as the backend returned them.
  const rawEbBills: EBBillRow[] = useMemo(() => {
    if (isFuturePeriod) return [];
    return ebBillsMap.get(ebKey) ?? [];
  }, [ebBillsMap, ebKey, isFuturePeriod]);

  // EB for the selected period (and the previous month, used for the
  // carry-over) is still being fetched.
  const ebLoading =
    !isFuturePeriod &&
    rooms.length > 0 &&
    (!ebBillsMap.has(ebKey) || (CARRY_UNBILLED_EB && !ebBillsMap.has(prevKey)));

  /* ── O(1) lookup indexes (replace Array.find / filter inside row loops) ── */
  const roomById = useMemo(() => {
    const m = new Map<string, Room>();
    rooms.forEach((r) => m.set(String(r.id), r));
    return m;
  }, [rooms]);

  const roomByNumber = useMemo(() => {
    const m = new Map<string, Room>();
    rooms.forEach((r) => { if (!m.has(r.roomNumber)) m.set(r.roomNumber, r); });
    return m;
  }, [rooms]);

  const getRoomObj  = (roomNumber: string) => roomByNumber.get(roomNumber);
  const getRoomById = (roomId: string | number) => roomById.get(String(roomId));

  const resolveRoom = (roomNumber: string, roomId?: string | number): Room | undefined =>
    getRoomObj(roomNumber) ?? (roomId ? getRoomById(roomId) : undefined);

  const rentsByTenant = useMemo(() => {
    const m = new Map<number, Rent[]>();
    rents.forEach((r) => {
      const k = Number(r.tenantId);
      const arr = m.get(k);
      if (arr) arr.push(r); else m.set(k, [r]);
    });
    return m;
  }, [rents]);

  const tenantNameMap = useMemo(() => {
    const map = new Map<number, string>();
    tenants.forEach((t) => map.set(Number(t.id), t.name));
    return map;
  }, [tenants]);

  const tenantPhoneMap = useMemo(() => {
    const map = new Map<number, string>();
    tenants.forEach((t) => map.set(Number(t.id), t.phone ?? ""));
    return map;
  }, [tenants]);

  const tenantMap = useMemo(() => {
    const map = new Map<number, Tenant>();
    tenants.forEach((t) => map.set(Number(t.id), t));
    return map;
  }, [tenants]);

  // Tenants grouped by room / by flat, so occupant lookups are not O(n²).
  const tenantsByRoomId = useMemo(() => {
    const m = new Map<string, Tenant[]>();
    tenants.forEach((t) => {
      const k = String(t.roomId);
      const arr = m.get(k);
      if (arr) arr.push(t); else m.set(k, [t]);
    });
    return m;
  }, [tenants]);

  const tenantsByFlatId = useMemo(() => {
    const m = new Map<string, Tenant[]>();
    tenants.forEach((t) => {
      const room = roomById.get(String(t.roomId));
      if (room?.flatId == null) return;
      const k = String(room.flatId);
      const arr = m.get(k);
      if (arr) arr.push(t); else m.set(k, [t]);
    });
    return m;
  }, [tenants, roomById]);

  const getOccupants = (room: Room | undefined, rawRoomId: any): Tenant[] => {
    const flatId = room?.flatId ?? null;
    return flatId != null
      ? tenantsByFlatId.get(String(flatId)) ?? []
      : tenantsByRoomId.get(String(rawRoomId)) ?? [];
  };

  /* ── EB BILLS USED BY THE PAGE (after carry-over) ──
     • DEFER: an ACTIVE monthly tenant whose selected-month rent is not
       generated AND whose NEXT month's rent IS ALREADY GENERATED is hidden
       here: the next month's bill already absorbed this month's EB, so showing
       it again would bill it twice. (Previously this was triggered by the next
       month merely having an EB reading, which made a month like November
       permanently un-generatable.)
     • CARRY: an ACTIVE monthly tenant whose previous-month rent was never
       generated gets last month's EB added on top of this month's EB
       (e.g. Balaji in November: ₹1,567 + ₹1,040 = ₹2,607). The carry stops
       as soon as the previous month is generated.
     Checked-out tenants are never moved (Mani stays in October). */
  // Is there a saved EB reading for this room's meter (flat meter for flat
  // rooms) in the SELECTED month? Informational (daily-tenant) readings don't count.
  const monthHasReading = (room: Room | undefined, roomId?: number | string | null): boolean =>
    allEBReadings.some(
      (x: any) =>
        Number(x.month) === month &&
        Number(x.year) === year &&
        !isInformationalReading(x) &&
        (room?.flatId != null
          ? Number(x.flatId) === Number(room.flatId)
          : Number(x.roomId) === Number(roomId ?? room?.id))
    );

  const ebBills: EBBillRow[] = useMemo(() => {
    if (isFuturePeriod) return rawEbBills;

    const prevBills = ebBillsMap.get(prevKey) ?? [];

    const billedThis = new Set(
      rents
        .filter((x) => Number(x.rentMonth) === month && Number(x.rentYear) === year)
        .map((x) => Number(x.tenantId))
    );
    const billedPrev = new Set(
      rents
        .filter((x) => Number(x.rentMonth) === prevMonth && Number(x.rentYear) === prevYear)
        .map((x) => Number(x.tenantId))
    );
    // Tenants whose NEXT month rent is already generated (it absorbed this month's EB).
    const billedNext = new Set(
      rents
        .filter((x) => Number(x.rentMonth) === nextMonth && Number(x.rentYear) === nextYear)
        .map((x) => Number(x.tenantId))
    );

    const out: EBBillRow[] = [];
    for (const b of rawEbBills) {
      const bAny = b as any;
      if (bAny.tenantId == null) {
        out.push(b);
        continue;
      }

      const tid = Number(bAny.tenantId);
      const tenant = tenantMap.get(tid);
      const movable =
        !!tenant && tenant.status !== "Checked_Out" && tenant.tenantStay !== "DAILY";

      // Hide only if the next month's generated bill already absorbed this EB.
      if (CARRY_UNBILLED_EB && movable && !billedThis.has(tid) && billedNext.has(tid)) {
        continue;
      }

      // Never carry a previous month's EB onto a tenant who only joined AFTER
      // that month (e.g. Aravind joined in Dec, so Nov's ₹1,300 is not his).
      if (
        CARRY_UNBILLED_EB &&
        movable &&
        !billedPrev.has(tid) &&
        (BILL_EB_BEFORE_CHECKIN || !checkedInAfterMonth(tenant!.checkInDate, prevMonth, prevYear))
      ) {
        const pb = prevBills.find((p: any) => Number(p.tenantId) === tid) as any;
        const amt = Number(pb?.amount ?? 0);
        if (pb && amt > 0) {
          out.push({
            ...b,
            amount: Number(bAny.amount ?? 0) + amt,
            carriedAmount: amt,
            carriedLabel: prevLabel,
          } as any);
          continue;
        }
      }

      out.push(b);
    }

    /* NO EB READING for this flat/room in the selected month → the tenant is
       still billed, but WITHOUT any EB: a zero-amount row flows through the
       normal rent / damage / previous-due / total / pending logic. The moment a
       reading is saved the backend returns a real bill for the tenant and this
       row is replaced by it (no duplicate EB, no stale EB). Only months that are
       actually in use are covered (current month, or a month that already has
       rents/readings) so untouched history isn't filled with phantom dues. */
    const monthInUse =
      isCurrentPeriod ||
      rents.some((x) => Number(x.rentMonth) === month && Number(x.rentYear) === year) ||
      allEBReadings.some((x: any) => Number(x.month) === month && Number(x.year) === year);

    if (monthInUse) {
      const covered = new Set<number>();
      out.forEach((b: any) => {
        if (b.tenantId != null) covered.add(Number(b.tenantId));
      });

      for (const tenant of tenants) {
        const tid = Number(tenant.id);
        if (covered.has(tid) || billedThis.has(tid)) continue;
        if (tenant.status === "Checked_Out" || tenant.tenantStay === "DAILY") continue;
        if (tenant.roomId == null) continue;
        if (checkedInAfterMonth(tenant.checkInDate, month, year)) continue;

        const room = roomById.get(String(tenant.roomId));
        if (!room || monthHasReading(room, tenant.roomId)) continue;

        out.push({
          tenantId: tid,
          tenantName: (tenant as any).name ?? `Tenant ${tid}`,
          roomId: Number(room.id),
          roomNumber: room.roomNumber,
          flatId: room.flatId ?? undefined,
          flatNumber: (room as any).flatNumber || (room as any).flatName || "",
          previousReading: 0,
          currentReading: 0,
          acPreviousReading: 0,
          acCurrentReading: 0,
          unitsConsumed: 0,
          amount: 0,
          month,
          year,
          noEbReading: true,
        } as any);
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    tenants,
    isCurrentPeriod,
    rawEbBills,
    ebBillsMap,
    prevKey,
    rents,
    month,
    year,
    prevMonth,
    prevYear,
    nextMonth,
    nextYear,
    prevLabel,
    tenantMap,
    roomById,
    allEBReadings,
    isFuturePeriod,
  ]);

  /* Tenant.pendingAmount (check-in pending / carried-over pending).
     It stays on the tenant until the first rent is generated (the backend then
     converts it into rent credit). So it must be shown:
       • in the CURRENT period, and
       • in any past period from the tenant's check-in month onward, as long as
         the tenant has NO rent record yet for that period or any earlier one
         (e.g. joined 16-Sep, nothing generated -> still visible in Oct).
     Once a LATER month has been generated, older months are left alone. */
  const tenantPendingMap = useMemo(() => {
    const map = new Map<number, number>();
    const viewIdx = year * 12 + month;
    tenants.forEach((t) => {
      const raw = Number(t.pendingAmount ?? 0);
      if (isCurrentPeriod) {
        map.set(Number(t.id), raw);
        return;
      }
      if (t.tenantStay === "DAILY" || !t.checkInDate) return;
      const [cy, cm] = String(t.checkInDate).slice(0, 10).split("-").map(Number);
      if (!cy || !cm) return;
      if (cy * 12 + cm > viewIdx) return; // joined after the viewed month
      const tenantRents = rentsByTenant.get(Number(t.id)) ?? [];
      const hasRentUpToView = tenantRents.some(
        (r) => Number(r.rentYear) * 12 + Number(r.rentMonth) <= viewIdx
      );
      // The pending balance belongs to the tenant's LATEST bill. After the month
      // rolls over (e.g. 1 Dec while the page still shows Nov) the viewed month is
      // still that latest bill until a later month is generated, so keep showing
      // it; otherwise the unpaid balance vanishes from the Rent page.
      const hasLaterRent = tenantRents.some(
        (r) => Number(r.rentYear) * 12 + Number(r.rentMonth) > viewIdx
      );
      if (!hasRentUpToView || !hasLaterRent) map.set(Number(t.id), raw);
    });
    return map;
  }, [tenants, isCurrentPeriod, month, year, rentsByTenant]);

  const tenantRentMap = useMemo(() => {
    const map = new Map<number, number>();
    tenants.forEach((t) => {
      if (t.monthlyRent != null && t.monthlyRent > 0) {
        map.set(Number(t.id), Number(t.monthlyRent));
      }
    });
    return map;
  }, [tenants]);

  const resolveTenantName = (tenantId: number): string =>
    tenantNameMap.get(tenantId) ?? `Tenant ${tenantId}`;

    const getCyclePreview = (
    tenantId: number,
    room?: Room,
    forMonth = month,
    forYear = year
  ) => {
    const tenant = tenantMap.get(Number(tenantId));
    if (!tenant || isDailyTenant(tenant) || !tenant.checkInDate) return null;

    const branchCfg = dueConfigByBranch.get(String(room?.unitId)) as unknown as
      | BranchRentConfig
      | undefined;
      
    const cfg =
      branchCfg && tenant.rentBillingMode
        ? ({ ...branchCfg, rentBillingMode: tenant.rentBillingMode } as BranchRentConfig)
        : branchCfg;

    const tenantRent = tenantRentMap.get(Number(tenantId));
    const flatRent = tenantRent != null ? tenantRent : (room?.rentPerBed ?? 0);
    return previewCycleRent({
      monthlyRent: flatRent,
      checkIn: parseLocalDate(tenant.checkInDate),
      month: forMonth,
      year: forYear,
      config: cfg,
    });
  };

  // Whole rupees: the rent shown / billed never carries paise.
  const resolveTenantRent = (tenantId: number, room?: Room, forMonth = month, forYear = year): number => {
    // Before the tenant joined there is no rent (only EB can exist for that month).
    const joined = tenantMap.get(Number(tenantId));
    if (joined?.checkInDate && checkedInAfterMonth(joined.checkInDate, forMonth, forYear)) return 0;

    const cyc = getCyclePreview(tenantId, room, forMonth, forYear);
    if (cyc) return Math.round(cyc.rentAmount);

    const tenantRent = tenantRentMap.get(Number(tenantId));
    const flatRent = tenantRent != null ? tenantRent : (room?.rentPerBed ?? 0);
    const tenant = tenantMap.get(Number(tenantId));
    if (!tenant?.checkInDate) return Math.round(flatRent);
    return Math.round(computeRentBreakdown(flatRent, tenant.checkInDate, forMonth, forYear).rentAmount);
  };

  const resolveTenantRentBreakdown = (
    tenantId: number,
    room?: Room,
    forMonth = month,
    forYear = year
  ): RentBreakdown => {
    const tenantRent = tenantRentMap.get(Number(tenantId));
    const flatRent = tenantRent != null ? tenantRent : (room?.rentPerBed ?? 0);
    const tenant = tenantMap.get(Number(tenantId));
    return computeRentBreakdown(flatRent, tenant?.checkInDate, forMonth, forYear);
  };

  const resolveTenantDue = (
    tenantId: number,
    room: Room | undefined,
    rentRecord: Rent | undefined
  ): RentDueResult => {
    // A generated record keeps what was billed.
    if (rentRecord) {
      return {
        dueDate: rentRecord.dueDate ?? null,
        dueDays: Number(rentRecord.dueDays ?? 0),
        dueAmount: Math.round(Number(rentRecord.dueAmount ?? 0)),
        perDay: Number(rentRecord.duePerDay ?? 0),
      };
    }
    const tenant = tenantMap.get(Number(tenantId));
    if (!tenant || isDailyTenant(tenant)) return NO_DUE_RESULT;

    // NO_DUE (or config not loaded yet) => no due at all.
    const cfg = dueConfigByBranch.get(String(room?.unitId)) ?? NO_DUE_CONFIG;
    if (!isFixedDue(cfg)) return NO_DUE_RESULT;

    const cyc = getCyclePreview(tenantId, room);
    if (cyc) {
      return {
        dueDate: cyc.dueDate ? toISODate(cyc.dueDate) : null,
        dueDays: cyc.dueDays,
        dueAmount: Math.round(cyc.dueAmount),
        perDay: cyc.duePerDay,
      } as RentDueResult;
    }

    const computed = computeRentDue(cfg, tenant.checkInDate, month, year);
    return { ...computed, dueAmount: Math.round(computed.dueAmount) } as RentDueResult;
  };

  const isDailyTenant = (tenant?: Tenant): boolean => tenant?.tenantStay === "DAILY";

  const computeDailyAdvance = (tenant: Tenant) => {
    const advanceEB = tenant.ebAmount ?? 0;
    const advanceRent =
      tenant.totalAmount != null
        ? tenant.totalAmount - advanceEB
        : (tenant.amountPerDay ?? 0) * (tenant.noOfDays ?? 0);
    return { advanceRent, advanceEB };
  };

  const splitCheckInPending = (tenantId: number, rent: number) => {
    const tenant = tenantMap.get(tenantId);
    const shown  = tenantPendingMap.get(tenantId) ?? 0;
    if (!tenant || isDailyTenant(tenant) || !isCheckInMonth(tenant.checkInDate, month, year)) {
      return { extraPending: shown, rentCredit: 0 };
    }
    const raw = Number(tenant.pendingAmount ?? 0);
    return {
      rentCredit:   Math.max(0, rent - raw),
      extraPending: isCurrentPeriod ? Math.max(0, raw - rent) : 0,
    };
  };

  // Advance + registration the tenant paid/owes at check-in. Only counted in
  // the tenant's check-in month (same rule as the backend).
  const getCheckInFees = (tenant?: Tenant) => {
    if (
      !tenant ||
      isDailyTenant(tenant) ||
      !isCheckInMonth(tenant.checkInDate, month, year)
    ) {
      return { advance: 0, regFees: 0 };
    }
    return {
      advance: Math.round(Number(tenant.advance ?? 0)),
      regFees: Math.round(Number(tenant.registrationFees ?? 0)),
    };
  };

  const { calculateInformationalShare, informationalByTenant, resolveInformationalAmount, resolveTenantEB } = useRentElectricityCalculations({
    allEBReadings, month, year, roomById, getOccupants, tenantsByRoomId, tenantsByFlatId,
  });

  /* ── DATA LOADING ──
     full  : rooms + rents + tenants + damages + EB readings (first load / manual refresh)
     light : rents + tenants + damages only (after Generate / Payment) */
  const reload = async (mode: "full" | "light" = "full") => {
    if (loadingRef.current) {
      // Never drop a refresh requested while another one is running.
      if (queuedRef.current !== "full") queuedRef.current = mode;
      return;
    }
    loadingRef.current = true;
    try {
      if (mode === "light") {
        const [rentList, tenantList, pendingDamages] = await Promise.all([
          fetchAllPages<Rent>(getRents, BIG_PAGE),
          fetchAllPages<Tenant>(getTenants, BIG_PAGE),
          getPendingDamageSummary().catch(() => ({} as Record<number, number>)),
        ]);
        setRents(rentList);
        setTenants(tenantList);
        setPendingDamageMap(
          new Map(Object.entries(pendingDamages).map(([k, v]) => [Number(k), Number(v)]))
        );
        const cache = getValidCache();
        if (cache) {
          cache.rents = rentList;
          cache.tenants = tenantList;
          cache.pendingDamages = pendingDamages;
          cache.ts = Date.now();
        }
        return;
      }

      const [roomList, rentList, tenantList, pendingDamages, rawReadings] = await Promise.all([
        fetchAllPages<Room>(getRooms, BIG_PAGE),
        fetchAllPages<Rent>(getRents, BIG_PAGE),
        fetchAllPages<Tenant>(getTenants, BIG_PAGE),
        getPendingDamageSummary().catch(() => ({} as Record<number, number>)),
        fetchAllPages<EBReading>(getEBReadings, BIG_PAGE).catch(() => [] as EBReading[]),
      ]);

      const filteredRooms =
        role === "ADMIN"
          ? roomList
          : roomList.filter((room) => String(room.unitId) === String(branchId));

      setRooms(filteredRooms);
      setRents(rentList);
      setTenants(tenantList);
      setPendingDamageMap(
        new Map(Object.entries(pendingDamages).map(([k, v]) => [Number(k), Number(v)]))
      );
      setAllEBReadings(rawReadings);

      // Stale-while-revalidate: keep the EB rows already on screen and only
      // mark the keys as "needs refetch". They are swapped in when fresh.
      fetchedEBKeys.current = new Set();

      const key = currentCacheKey();
      pageCache = {
        key,
        ts: Date.now(),
        rooms: filteredRooms,
        rents: rentList,
        tenants: tenantList,
        pendingDamages,
        readings: rawReadings,
        ebBills: pageCache?.key === key ? pageCache.ebBills : new Map(),
      };
    } catch {
      toast.error("Failed to load data");
    } finally {
      loadingRef.current = false;
      setLoaded(true);
      const queued = queuedRef.current;
      if (queued !== "none") {
        queuedRef.current = "none";
        reload(queued);
      }
    }
  };

  useEffect(() => {
    // Fresh cache (just navigated away and back) → nothing to refetch.
    const cache = getValidCache();
    if (cache && Date.now() - cache.ts < CACHE_FRESH_MS) return;
    reload("full");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Coming back to this tab (e.g. after saving an EB reading on the EB page)
  // re-pulls readings/rents so EB charges always follow the latest reading.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const cache = getValidCache();
      if (cache && Date.now() - cache.ts < CACHE_FRESH_MS) return;
      reload("full");
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Business Model (Rent Due + Billing Mode) per branch. Cached values are used
  // immediately, then refreshed in the background.
  useEffect(() => {
    if (rooms.length === 0) return;
    let cancelled = false;
    const branchIds = [...new Set(rooms.map((r) => String(r.unitId)))];
    Promise.all(
      branchIds.map(async (id): Promise<[string, RentDueConfig]> => {
        try {
          return [id, (await getRentDueConfig(id)) ?? NO_DUE_CONFIG];
        } catch {
          return [id, dueConfigCache.get(id) ?? NO_DUE_CONFIG];
        }
      })
    ).then((entries) => {
      entries.forEach(([id, cfg]) => dueConfigCache.set(id, cfg));
      if (!cancelled) setDueConfigByBranch(new Map(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [rooms]);

  // EB bills for the selected month AND the previous month (the previous
  // month is needed to carry an unbilled share into the selected month).
  useRentEBBills({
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
    carryUnbilledEB: CARRY_UNBILLED_EB,
  });

  const { getRentStatus, computePreviousPending, getAvailableCredit, previousMonthsLabel } = useRentRecordCalculations({
    rentsByTenant, resolveRoom, normalizeStatus, month, year,
  });

  const filteredBills = useMemo(() => {
    const q = deferredSearch.toLowerCase();
    return ebBills.filter((bill) => {
      if (role !== "ADMIN" && branchId) {
        const room =
          getRoomObj(bill.roomNumber) ??
          (() => {
            const bAny = bill as any;
            if (!bAny.tenantId) return undefined;
            const tenant = tenantMap.get(Number(bAny.tenantId));
            return tenant ? getRoomById(tenant.roomId) : undefined;
          })();
        if (!room || String(room.unitId) !== String(branchId)) return false;
      }
      const bAny = bill as any;
      return `${bAny.tenantName ?? ""} ${bill.roomNumber} ${bill.flatNumber}`
        .toLowerCase()
        .includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ebBills, role, branchId, roomByNumber, roomById, tenantMap, deferredSearch]);

  const rowData = useRentRowData({
    filteredBills,
    ebBills,
    rooms,
    roomById,
    roomByNumber,
    tenants,
    tenantMap,
    tenantsByRoomId,
    tenantsByFlatId,
    rentsByTenant,
    selectedBranch,
    selectedRoom,
    month,
    year,
    nextMonth,
    nextYear,
    isFuturePeriod,
    isCurrentPeriod,
    rents,
    deferredSearch,
    tenantNameMap,
    tenantRentMap,
    tenantPendingMap,
    pendingDamageMap,
    dueConfigByBranch,
    allEBReadings,
    calculateInformationalShare,
    informationalByTenant,
    resolveInformationalAmount,
    resolveRoom,
    getRoomById,
    getRoomObj,
    getRentStatus,
    normalizeStatus,
    checkedInAfterMonth,
    BILL_EB_BEFORE_CHECKIN,
    isDailyTenant,
    computeDailyAdvance,
    tenantPhoneMap,
    resolveTenantName,
    NO_DUE_RESULT,
    resolveTenantRent,
    resolveTenantEB,
    resolveTenantDue,
    getCheckInFees,
    splitCheckInPending,
    getAvailableCredit,
    computePreviousPending,
    previousMonthsLabel,
    monthHasReading,
    getOccupants,
    isCheckInMonth,
    role,
    branchId,
  });

  const roomOptions = useMemo(() => {
    const scoped =
      selectedBranch === "all"
        ? rooms
        : rooms.filter((r) => String(r.unitId) === selectedBranch);
    return scoped
      .map((r) => ({ id: r.id, label: r.roomNumber }))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [rooms, selectedBranch]);

  const branchOptions = useMemo(() => {
    const unique = new Map();
    rooms.forEach((r) => {
      if (!unique.has(r.unitId)) {
        unique.set(r.unitId, {
          id:   r.unitId,
          name: r.unitName || `Branch ${r.unitId}`,
        });
      }
    });
    return Array.from(unique.values());
  }, [rooms]);

  /* DUE column is shown only when a branch in view uses FIXED_DUE.
     (If an old generated record still carries a due amount, the column is kept
     so TOTAL always adds up.) */
  const showDueColumn = useMemo(() => {
    if (rowData.length === 0) {
      const ids =
        selectedBranch !== "all"
          ? [selectedBranch]
          : Array.from(dueConfigByBranch.keys());
      return ids.some((id) => isFixedDue(dueConfigByBranch.get(id)));
    }
    return rowData.some(
      (r) =>
        isFixedDue(dueConfigByBranch.get(String(r.unitId))) ||
        (r.dueAmount ?? 0) > 0
    );
  }, [rowData, dueConfigByBranch, selectedBranch]);

  /* ── Row status (single source of truth for the table) ── */
  const getRowStatus = (row: RentRow): { sStatus: string; statusClass: string; displayStatus: string } => {
    if (row.isDaily && !row.rentRecord) {
      const owesEB = (row.ebBalance ?? 0) < 0;
      return {
        sStatus: owesEB ? "EB_DUE" : "SETTLED",
        statusClass: owesEB ? "overdue" : "paid",
        displayStatus: owesEB ? "EB Due" : "Settled",
      };
    }

    const sStatus = row.rentRecord?.paymentStatus
      ? normalizeStatus(row.rentRecord.paymentStatus)
      : "UNGENERATED";
    let statusClass = "ungenerated";
    let displayStatus = sStatus;

    const isOverdueMock = (sStatus === "PENDING" || sStatus === "PARTIAL") && (row.pending > 0);
    if (sStatus === "PAID" && ((row.tenantPending ?? 0) > 0 || row.previousPending > 0)) { statusClass = "overdue"; displayStatus = "Previous Due"; }
    else if (sStatus === "PAID") { statusClass = "paid"; displayStatus = "Paid"; }
    else if (isOverdueMock) { statusClass = "overdue"; displayStatus = "Overdue"; }
    else if (sStatus === "PENDING" || sStatus === "PARTIAL") { statusClass = "pending"; displayStatus = sStatus === "PARTIAL" ? "Partial" : "Pending"; }
    else if (row.pending > 0) { statusClass = "ungenerated"; displayStatus = "Not Generated"; }
    else { statusClass = "not-due"; displayStatus = "Not Due"; }

    return { sStatus, statusClass, displayStatus };
  };

  /* ── EXCEL REPORT (room-wise, one row per bed) ──
     Columns: R.no | S.no | Name | Phone | Join Date | Previous Reading |
              Current Reading | Monthly Rent | EB Amount | Damage |
              Pending Amt | Previous Due | Amount | Paid Amount | Balance
     • R.no is written only on the FIRST row of each room.
     • Every room gets `totalBeds` rows; vacant beds are blank rows (Balance 0).
     • The records match the Rent table (same rows as the page). Set
       INCLUDE_ACTIVE_WITHOUT_ROW = true to also add Active tenants that have no
       row in the table (normally not needed: the page now lists every Active tenant).
     • Amount / Paid follow the table (row.total / row.paid), so they include
       advance + registration in the check-in month, and daily tenants are
       exported as daily rent + advance EB.
     • Pending Amt = the tenant's old pending that is added into TOTAL on the
       page (tenantPending + pendingPaid). The "in rent" check-in pending is NOT
       included because it is already inside Rent / Advance / Registration.
     • Previous Reading = the room's (or flat's) LATEST current reading
       (e.g. 4603); Current Reading is left EMPTY, ready for the next reading.
     • Previous Due = unpaid balance of the tenant's OLDER months (same number as
       the PREVIOUS DUE column on the page).
     • Balance = Amount + Previous Due - Paid (negative => overpaid). */
  const handleDownloadReport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportRentReportToExcel({
        month,
        year,
        isFuturePeriod,
        rowData,
        tenants,
        rooms,
        allEBReadings,
        ebBills,
        selectedBranch,
        selectedRoom,
        deferredSearch,
        branchOptions,
        roomById,
        tenantMap,
        tenantRentMap,
        tenantPendingMap,
        pendingDamageMap,
        getRoomObj,
        getRoomById,
        getOccupants,
        isDailyTenant,
        resolveTenantRent,
        computePreviousPending,
      });
    } finally {
      setExporting(false);
    }
  };

  const { handleGenerate, handleGenerateAll } = useRentGeneration({
    month,
    year,
    isFuturePeriod,
    billEBBeforeCheckin: BILL_EB_BEFORE_CHECKIN,
    ebBills,
    tenantMap,
    rentsByTenant,
    informationalByTenant,
    getRoomObj,
    getRoomById,
    getRentStatus,
    getCyclePreview,
    isDailyTenant,
    computeDailyAdvance,
    resolveTenantRent,
    resolveTenantEB,
    resolveInformationalAmount,
    reload,
  });
  const handlePayment = async (
    rent: Rent,
    mode: PaymentMode,
    amount: number,
    txnId: string,
    bill: RentRow
  ) => {
    try {
      const paid = Math.round(amount);   // whole rupees only
      await api.put(`/rents/${rent.id}/combined-payment`, {
        paymentMode: mode,
        amount: paid,
        transactionId: txnId,
      });

      // Anything above what the row owed is kept as credit for the next month.
      const extra = Math.max(0, paid - Math.max(0, Math.round(bill?.pending ?? 0)));
      toast.success(
        extra > 0
          ? `Payment recorded — ₹${new Intl.NumberFormat("en-IN").format(extra)} extra will be adjusted in next month's rent`
          : "Payment recorded"
      );
      await reload("light");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Payment failed");
    }
  };

  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;
  const paginatedRows = rowData.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const totalPages = Math.max(1, Math.ceil(rowData.length / pageSize));

  useEffect(() => {
    setCurrentPage(0);
  }, [selectedBranch, selectedRoom, month, year, deferredSearch]);

  useEffect(() => {
    if (currentPage > totalPages - 1) setCurrentPage(totalPages - 1);
  }, [currentPage, totalPages]);

  // True while nothing can be shown yet (first load, or EB bills still arriving).
  const isLoadingData = !loaded || (ebLoading && rowData.length === 0);

  return (
    <div className="min-h-full w-full min-w-0 bg-[#fcfcfc] text-slate-900 font-sans pb-10">
      <style>{RENT_PAGE_CSS}</style>

      <div className="rt-wrap">
        <div className="rt-header">
          <div>
            <h1 className="rt-title">Rent Management</h1>
            <p className="rt-subtitle">Home <ChevronRight size={12} className="inline opacity-50" aria-hidden="true" /> Rent</p>
          </div>
        </div>

        <div className="rt-layout">
          <div>
            <RentCollectionPanel
              month={month}
              year={year}
              exporting={exporting}
              hasAccess={hasAccess}
              isLoadingData={isLoadingData}
              isRefreshing={loadingRef.current || ebLoading}
              rowCount={rowData.length}
              onDownloadReport={handleDownloadReport}
              onGenerateAll={handleGenerateAll}
              filters={{
                selectedBranch,
                onBranchChange: (value) => { setSelectedBranch(value); setSelectedRoom("all"); },
                branchDisabled: !hasAccess || (role !== "ADMIN" && role !== "SUPER_ADMIN"),
                branchOptions,
                selectedRoom,
                onRoomChange: setSelectedRoom,
                roomOptions,
                month,
                onMonthChange: setMonth,
                year,
                onYearChange: setYear,
                currentYear,
                currentMonth,
                yearOptions,
                search,
                onSearchChange: setSearch,
                onResetFilters: () => {
                  setSelectedBranch(role !== "ADMIN" && branchId ? String(branchId) : "all");
                  setSelectedRoom("all");
                  setSearch("");
                  setMonth(new Date().getMonth() + 1);
                  setYear(new Date().getFullYear());
                },
              }}
              table={{
                month,
                year,
                showDueColumn,
                isLoadingData,
                paginatedRows,
                getRowStatus,
                getRoomObj,
                getRoomById,
                getCyclePreview,
                resolveTenantRentBreakdown,
                onGenerate: handleGenerate,
                onPayment: handlePayment,
              }}
              pagination={{
                currentPage,
                pageSize,
                totalItems: rowData.length,
                totalPages,
                visibleCount: paginatedRows.length,
                onPageChange: setCurrentPage,
              }}
            />
          </div>
        </div>      </div>
    </div>
  );
};

export default RentPage;