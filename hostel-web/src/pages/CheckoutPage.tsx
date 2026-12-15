import { useEffect, useState, useRef, useMemo } from "react";
import {
  getAllRooms,
  getAllBranches,
  getAllActiveTenants,
  getAllTenantsByRoom,
  getAllEBReadings,
  invalidateListCache,
  getCheckoutSummary,
  checkoutTenant,
  getUserRole,
  updateBedStatus,
  getBranchId,
  getBusinessModel,
} from "@/lib/store";
import { Room, Tenant, Rent, EBReading, Branch, DEFAULT_EB_RATE, MONTHS } from "@/lib/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  BusinessModelLite,
  EB_MODE_SHORT,
  EbMode,
  getTodayISO,
  occupancyDaysInMonth,
  parseLocalDate,
  splitPending,
} from "@/components/checkout/checkoutHelpers";
import PendingRentDialog from "@/components/checkout/PendingRentDialog";
import CheckoutTenantSelector from "@/components/checkout/CheckoutTenantSelector";
import CheckoutConfirmAction from "@/components/checkout/CheckoutConfirmAction";
import CheckoutEBReadingCard from "@/components/checkout/CheckoutEBReadingCard";
import CheckoutSettlementSummary from "@/components/checkout/CheckoutSettlementSummary";
import CheckoutTenantInfo from "@/components/checkout/CheckoutTenantInfo";
import { createCheckoutEBCalculations } from "@/components/checkout/checkoutEBCalculations";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-sm font-semibold leading-none tracking-tight">{children}</h2>
);
const CheckoutPage = () => {
  const [rooms, setRooms]                         = useState<Room[]>([]);
  // Active tenants only (what the left-hand list shows).
  const [tenants, setTenants]                     = useState<Tenant[]>([]);
  // Tenants (ALL statuses) of the selected tenant's room / flat ONLY.
  // Loaded on selection, not on page load.
  const [allTenants, setAllTenants]               = useState<Tenant[]>([]);
  const [branches, setBranches]                   = useState<Branch[]>([]);
  const [selectedTenantId, setSelectedTenantId]   = useState<string>("");
  // Defaults to today; the user can edit it from the "Check-Out Date" card.
  const [checkOutDate, setCheckOutDate]           = useState<string>(getTodayISO());
  const [search, setSearch]                       = useState<string>("");
  const [confirmOpen, setConfirmOpen]             = useState<boolean>(false);
  const [pendingRentDialogOpen, setPendingRentDialogOpen] = useState(false);
  const [finalPrev, setFinalPrev]                 = useState<string>("");
  const [finalCurr, setFinalCurr]                 = useState<string>("");
  const [tenantEBDue, setTenantEBDue]             = useState<number>(0);
  const [extraDays, setExtraDays]                 = useState<string>("");
  // true once the user has typed their own value; until then the field
  // follows the days used in the check-out month automatically.
  const [extraDaysEdited, setExtraDaysEdited]   = useState<boolean>(false);
  const [selectedBranch, setSelectedBranch]       = useState(
    getUserRole() === "ADMIN" ? "all" : String(getBranchId() ?? "all")
  );
  // AC sub-meter readings (only used when the tenant's room is an AC room
  // AND the hostel's property type is not ROOM).
  const [acPrev, setAcPrev]                       = useState<string>("");
  const [acCurr, setAcCurr]                       = useState<string>("");
  const [useManualRent, setUseManualRent]         = useState(false);
  const [rentPerDay, setRentPerDay]               = useState<string>("");
  const [ebRate, setEbRate]                       = useState<string>(String(DEFAULT_EB_RATE || 13));
  // Per-checkout override of the hostel's Approximate (Room / Flat) EB Rate.
  // null = use the rate from the business model.
  const [approxRateOverride, setApproxRateOverride] = useState<string | null>(null);
  // Per-checkout override of the hostel's Fixed (Room / Flat) EB Amount.
  // null = use the amount from the business model.
  const [fixedOverride, setFixedOverride]         = useState<string | null>(null);
  const [maintenanceCharge, setMaintenanceCharge] = useState<number>(1000);
  const [overrideNoticePeriod, setOverrideNoticePeriod] = useState<boolean>(false);
  const [meterScope, setMeterScope]               = useState<"room" | "flat">("flat");

  // The hostel's Business Model (EB mode selector). null = not configured or
  // not loadable -> Extract mode.
  const [businessModel, setBusinessModel]         = useState<BusinessModelLite | null>(null);
  // Why the business model could not be applied (shown to the user instead of
  // silently falling back to Extract).
  const [businessModelNote, setBusinessModelNote] = useState<string | null>(null);

  // Every EB reading fetched for the currently-selected tenant's checkout
  // flow. Kept around so calculateProportionalEBShare can look up each
  // roommate's own last billed reading.
  const [ebReadingsAll, setEbReadingsAll]         = useState<EBReading[]>([]);
  const [summary, setSummary] = useState<{
    pendingRents: Rent[];
    totalRentDue: number;
    advancePaid: number;
  } | null>(null);

  const role     = getUserRole();
  const branchId = getBranchId();
  const isAdmin  = role === "ADMIN";

  // PERFORMANCE: rooms / active tenants / branches come from short-lived,
  // de-duplicated caches in the store, so a remount (React StrictMode) or
  // re-opening the page does not refetch everything. `force` bypasses the
  // cache after a write (checkout).
  const reload = async (force = false) => {
    try {
      if (force) invalidateListCache();

      const [roomList, activeTenants, allBranches] = await Promise.all([
        getAllRooms(),
        getAllActiveTenants(),
        getAllBranches(),
      ]);

      const filteredRooms =
        role === "ADMIN"
          ? roomList
          : roomList.filter(
              (room) => String(room.unitId) === String(branchId)
            );

      const filteredTenants =
        role === "ADMIN"
          ? activeTenants
          : activeTenants.filter((tenant) =>
              filteredRooms.some(
                (room) => String(room.id) === String(tenant.roomId)
              )
            );

      const filteredBranches =
        role === "ADMIN"
          ? allBranches
          : allBranches.filter((b) => String(b.id) === String(branchId));

      setRooms(filteredRooms);
      setTenants(filteredTenants);
      setBranches(filteredBranches);
    } catch (err) {
      console.error("Reload error:", err);
      toast.error("Failed to load rooms or tenants");
    }
  };

  const didLoad = useRef(false);
  // Stale-click guard: only the latest tenant selection may write state.
  const selectSeq = useRef(0);

  useEffect(() => {
    if (didLoad.current) return;
    didLoad.current = true;
    reload();
  }, []);

  const branchOptions = useMemo(
    () =>
      branches.map((b) => ({
        id: b.id,
        name: b.unitName || `Branch ${b.id}`,
      })),
    [branches]
  );

  const ownBranchName = useMemo(() => {
    if (isAdmin) return null;
    return (
      branchOptions.find((b) => String(b.id) === String(branchId))?.name ??
      (branchId ? `Branch ${branchId}` : "â€”")
    );
  }, [isAdmin, branchOptions, branchId]);

  // The Business Model is configured per HOSTEL, not per branch/unit, so the
  // lookup key must be the hostel id. Resolution order:
  //   1. the room's branch (unit) -> its hostelId
  //   2. the tenant's own hostelId
  //   3. the logged-in user's hostelId (saved in session at login)
  const resolveHostelId = (room: Room | undefined, tenant: Tenant): number | null => {
    const fromBranch = branches.find(
      (b) => Number(b.id) === Number(room?.unitId)
    )?.hostelId;

    const raw =
      fromBranch ?? tenant.hostelId ?? sessionStorage.getItem("hostelId");
    if (raw == null || raw === "") return null;

    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // AC PREVIOUS READING for a room.
  //
  // Same rule the EB Readings page uses for its AC "Previous" box
  // (getRoomStartingACReading):
  //   1. the AC current reading of the room's latest GENUINE EB entry
  //      (isCheckout !== true, highest id), then
  //   2. never lower than the AC floor for this room (see below), then
  //   3. with no readings at all, fall back to the earliest AC join
  //      reading among the room's MONTHLY tenants, then the tenant's own.
  // AC readings are per ROOM even inside a shared-meter flat.
  //
  // A CHECKOUT row only counts for this room's AC meter when a tenant of
  // THIS room provably owns it (tenantId belongs to a tenant of this room).
  // Genuine EB-page rows always count. The room's own tenants'
  // acCheckoutReading values are an additional, trustworthy floor. This
  // protects against sibling rows a flat checkout writes onto every room.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const computeAcPrevious = (
    roomId: number,
    selected: Tenant,
    readings: EBReading[],
    everyTenant: Tenant[]
  ): number => {
    const roomRows = readings.filter(
      (r) => r.roomId != null && Number(r.roomId) === Number(roomId)
    );

    const roomMonthly = everyTenant.filter(
      (t) => Number(t.roomId) === Number(roomId) && t.tenantStay !== "DAILY"
    );
    const roomTenantIds = new Set(roomMonthly.map((t) => Number(t.id)));

    const rowCountsForAc = (r: any) => {
      if (r.isCheckout !== true) return true;
      if (r.tenantId == null) return false;
      return roomTenantIds.has(Number(r.tenantId));
    };

    const rowAcFloor = roomRows
      .filter(rowCountsForAc)
      .reduce((m, r) => Math.max(m, Number(r.acCurrentReading ?? 0)), 0);

    // This room's own tenants' AC checkout readings.
    const tenantAcFloor = roomMonthly.reduce((m, t) => {
      const co = Number((t as any).acCheckoutReading);
      const join = Number((t as any).acJoinReading);
      if (!Number.isFinite(co) || co <= 0) return m;
      if (Number.isFinite(join) && join > 0 && co <= join) return m;
      return Math.max(m, co);
    }, 0);

    const acFloor = Math.max(rowAcFloor, tenantAcFloor);

    const genuine = roomRows.filter((r: any) => r.isCheckout !== true);
    if (genuine.length > 0) {
      const latest = genuine.reduce((a, b) =>
        Number(b.id ?? 0) > Number(a.id ?? 0) ? b : a
      );
      return Math.max(Number(latest.acCurrentReading ?? 0), acFloor);
    }

    const joins = roomMonthly
      .map((t) => Number((t as any).acJoinReading))
      .filter((v) => Number.isFinite(v) && v > 0);

    const joinFloor =
      joins.length > 0
        ? Math.min(...joins)
        : Number((selected as any).acJoinReading ?? 0) || 0;

    return Math.max(joinFloor, acFloor);
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // MAIN-METER PREVIOUS READING for a checkout.
  //
  // Rules (the same billing window the backend uses: one window per month):
  //   1. A genuine EB-page entry exists (isCheckout === false)
  //        -> highest such reading, floored by the highest active join.
  //   2. Otherwise, if the meter already has a row in the CHECK-OUT MONTH
  //        -> lowest previousReading of THAT month (same-month checkouts
  //           still share their segments), never above the join reading.
  //   3. Otherwise (no row in this month) earlier months are already
  //      billed -> carry forward the highest reading of the EARLIER
  //      months, never lower than the tenant's own join reading.
  //   4. No readings at all -> earliest MONTHLY join reading.
  // DAILY tenants' informational rows never move the meter.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const computeFinalPrevious = (
    selected: Tenant,
    room: Room | undefined,
    readings: EBReading[],
    dateISO: string
  ): number => {
    const d = parseLocalDate(dateISO) ?? new Date();
    const m = d.getMonth() + 1;
    const y = d.getFullYear();
    const joinReading = Number(selected.joinReading ?? 0);
    const isFlat = room?.flatId != null;

    const roomIdsInFlat = new Set(
      isFlat
        ? rooms
            .filter((r) => Number(r.flatId) === Number(room!.flatId))
            .map((r) => Number(r.id))
        : []
    );

    const dailyIds = new Set(
      allTenants.filter((t) => t.tenantStay === "DAILY").map((t) => Number(t.id))
    );

    const pool = isFlat
      ? allTenants.filter((t) => roomIdsInFlat.has(Number(t.roomId)))
      : allTenants.filter((t) => Number(t.roomId) === Number(selected.roomId));

    const validJoins = pool
      .filter((t) => t.tenantStay !== "DAILY")
      .map((t) => Number(t.joinReading))
      .filter((v) => Number.isFinite(v) && v > 0);

    const meterRows = readings.filter((r: any) => {
      if (r.tenantId != null && dailyIds.has(Number(r.tenantId))) return false;
      return isFlat
        ? Number(r.flatId) === Number(room!.flatId)
        : Number(r.roomId) === Number(selected.roomId);
    });

    // 1. genuine EB-page entries
    const bulk = meterRows.filter((r: any) => r.isCheckout === false);
    if (bulk.length > 0) {
      const highestBulk = Math.max(...bulk.map((r) => Number(r.currentReading ?? 0)));
      const activeJoins = pool
        .filter((t) => String(t.status).toLowerCase() === "active")
        .map((t) => Number(t.joinReading ?? 0));
      const highestActiveJoin = activeJoins.length > 0 ? Math.max(...activeJoins) : 0;
      return Math.max(highestBulk, highestActiveJoin);
    }

    // 2. rows already in the check-out month -> same billing window
    const monthRows = meterRows.filter(
      (r) => Number(r.month) === m && Number(r.year) === y
    );
    if (monthRows.length > 0) {
      const lowestPrev = Math.min(...monthRows.map((r) => Number(r.previousReading ?? 0)));
      return isFlat
        ? Math.min(lowestPrev, joinReading)
        : Math.min(
            lowestPrev,
            ...(validJoins.length > 0 ? validJoins : [joinReading]),
            joinReading
          );
    }

    // 3. earlier months are already billed -> carry the meter forward
    const earlierRows = meterRows.filter(
      (r) =>
        Number(r.year) < y || (Number(r.year) === y && Number(r.month) < m)
    );
    if (earlierRows.length > 0) {
      const carry = Math.max(...earlierRows.map((r) => Number(r.currentReading ?? 0)));
      return Math.max(carry, joinReading);
    }

    // 4. nothing saved yet -> earliest monthly join reading
    return validJoins.length > 0
      ? Math.min(...validJoins, joinReading)
      : joinReading;
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Select a tenant.
  //
  // PERFORMANCE:
  //   â€¢ the business model, the room/flat tenants, the EB readings and the
  //     pending rents are fetched IN PARALLEL (they used to be sequential);
  //   â€¢ only the tenants of this room (or this flat) are loaded, not every
  //     tenant in the system;
  //   â€¢ selectSeq guards against a slow response for an earlier click
  //     overwriting the state of a later click.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleSelectTenant = async (tenantId: string) => {
    const seq = ++selectSeq.current;
    const isStale = () => seq !== selectSeq.current;

    try {
      setSelectedTenantId(tenantId);
      setSummary({ pendingRents: [], totalRentDue: 0, advancePaid: 0 });
      setTenantEBDue(0);
      setAcPrev("");
      setAcCurr("");
      setFinalPrev("");
      setFinalCurr("");
      setExtraDays("");
      setExtraDaysEdited(false);
      setOverrideNoticePeriod(false);
      setMeterScope("flat");
      setCheckOutDate(getTodayISO());
      setBusinessModel(null);
      setBusinessModelNote(null);
      setApproxRateOverride(null);
      setFixedOverride(null);
      setAllTenants([]);

      const numericTenantId = Number(tenantId);
      const selected = tenants.find((t) => Number(t.id) === numericTenantId);
      if (!selected) return;

      setMaintenanceCharge(selected.tenantStay === "DAILY" ? 0 : 1000);

      const room = rooms.find((r) => Number(r.id) === Number(selected.roomId));

      // Whose tenants do the EB splits need? The whole flat if the room
      // belongs to a flat, otherwise just this room.
      const roomIdsToLoad: number[] =
        room?.flatId != null
          ? rooms
              .filter((r) => Number(r.flatId) === Number(room.flatId))
              .map((r) => Number(r.id))
          : [Number(selected.roomId)];

      // Load the hostel's Business Model so this page follows the same
      // Extract / Approximate / Fixed mode the backend bills with.
      const loadBusinessModel = async (): Promise<BusinessModelLite | null> => {
        const hostelIdForModel = resolveHostelId(room, selected);
        if (hostelIdForModel == null) {
          if (!isStale()) {
            setBusinessModel(null);
            setBusinessModelNote("Hostel could not be determined â€” using Extract mode.");
          }
          return null;
        }
        try {
          const bm = ((await getBusinessModel(hostelIdForModel)) as BusinessModelLite) ?? null;
          if (!isStale()) setBusinessModel(bm);
          return bm;
        } catch (bmErr: any) {
          const status = bmErr?.response?.status;
          console.warn("Business model not available, using Extract mode:", bmErr);
          if (isStale()) return null;
          setBusinessModel(null);
          if (status === 404) {
            // No model configured for this hostel yet -> plain Extract, no warning.
            setBusinessModelNote(null);
          } else if (status === 403) {
            setBusinessModelNote(
              "No access to this hostel's business model â€” using Extract mode."
            );
          } else {
            setBusinessModelNote(
              `Business model could not be loaded (${status ?? "network error"}) â€” using Extract mode.`
            );
          }
          return null;
        }
      };

      // Everything the page needs, fetched IN PARALLEL.
      const [loadedBm, scopeTenantLists, allReadings, checkout] = await Promise.all([
        loadBusinessModel(),
        Promise.all(roomIdsToLoad.map((id) => getAllTenantsByRoom(id))),
        getAllEBReadings(),
        getCheckoutSummary(numericTenantId, selected.advance ?? 0),
      ]);

      if (isStale()) return; // the user already clicked another tenant

      // De-duplicate, and make sure the selected tenant is present.
      const byId = new Map<number, Tenant>();
      scopeTenantLists.flat().forEach((t) => byId.set(Number(t.id), t));
      if (!byId.has(numericTenantId)) byId.set(numericTenantId, selected);
      const scopeTenants = Array.from(byId.values());

      setAllTenants(scopeTenants);
      setEbReadingsAll(allReadings);

      // ROOM property: an AC room behaves exactly like a non-AC room, so no AC
      // previous reading is prepared. FLAT property: unchanged.
      const isRoomProperty =
        String(loadedBm?.propertyType ?? "").toUpperCase() === "ROOM";
      const isAcRoom = room?.hostelType === "AC" && !isRoomProperty;

      if (isAcRoom) {
        // AC units stay per-room even inside a shared-meter flat.
        setAcPrev(
          String(
            computeAcPrevious(Number(selected.roomId), selected, allReadings, scopeTenants)
          )
        );
      }

      // The main-meter "Previous" reading is derived by the effect below
      // (computeFinalPrevious) so it also follows the Check-Out Date.

      const roomOwnReadings = allReadings.filter(
        (r) => Number(r.roomId) === Number(selected.roomId)
      );
      const flatReadings = room?.flatId
        ? allReadings.filter((r) => Number(r.flatId) === Number(room.flatId))
        : [];

      const usingFlatLevelReadings = !!room?.flatId;
      const relevantReadings = usingFlatLevelReadings
        ? (flatReadings.length > 0 ? flatReadings : roomOwnReadings)
        : roomOwnReadings;

      if (relevantReadings.length > 0) {
        setMeterScope(usingFlatLevelReadings ? "flat" : "room");
      }

      const rents       = checkout?.pendingRents ?? [];
      const unpaidRents = rents.filter((r) => r.paymentStatus !== "PAID");

      const totalRentDue = unpaidRents.reduce(
        (sum, r) => sum + splitPending(r).rentPending,
        0
      );
      const totalEBDue = unpaidRents.reduce(
        (sum, r) => sum + splitPending(r).ebPending,
        0
      );

      setSummary({
        pendingRents: unpaidRents,
        totalRentDue,
        advancePaid: checkout?.advancePaid ?? selected.advance ?? 0,
      });

      setTenantEBDue(totalEBDue);
    } catch (error) {
      if (isStale()) return;
      console.error("Checkout fetch error:", error);
      toast.error("Failed to fetch checkout data");
      const selected = tenants.find((t) => Number(t.id) === Number(tenantId));
      setSummary({
        pendingRents: [],
        totalRentDue: 0,
        advancePaid: selected?.advance ?? 0,
      });
    }
  };



  const selectedTenant = tenants.find(
    (t) => Number(t.id) === Number(selectedTenantId)
  );


  const selectedRoom = selectedTenant
    ? rooms.find((r) => Number(r.id) === Number(selectedTenant.roomId))
    : null;

  // Main-meter "Previous" reading: recomputed whenever the tenant, the
  // readings or the Check-Out Date (month) change.
  useEffect(() => {
    if (!selectedTenant) return;
    setFinalPrev(
      String(
        computeFinalPrevious(
          selectedTenant,
          selectedRoom ?? undefined,
          ebReadingsAll,
          checkOutDate
        )
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTenantId, checkOutDate, ebReadingsAll, rooms, allTenants]);

  const registrationFees = Number(selectedTenant?.registrationFees ?? 0);

  // The Pending Amount entered on the tenant at check-in (Add / Edit Tenant).
  // It is still owed by the tenant, so it is added to the amount payable.
  const tenantPendingAmount = Number(selectedTenant?.pendingAmount ?? 0);

  const isDailyStay = selectedTenant?.tenantStay === "DAILY";

  const advanceEbCollected = isDailyStay
    ? Number(selectedTenant?.ebAmount ?? 0)
    : 0;

  const dailyStayTotal = isDailyStay
    ? Number(selectedTenant?.totalAmount ?? 0)
    : 0;


  const flatTenants = selectedRoom?.flatId
    ? allTenants.filter((t) => {
        const tenantRoom = rooms.find(
          (r) => Number(r.id) === Number(t.roomId)
        );
        return (
          tenantRoom &&
          Number(tenantRoom.flatId) === Number(selectedRoom.flatId)
        );
      })
    : [];

  const roomOnlyTenants = allTenants.filter(
    (t) => Number(t.roomId) === Number(selectedTenant?.roomId)
  );

  const roomTenants =
    meterScope === "room"
      ? roomOnlyTenants
      : flatTenants.length > 0
        ? flatTenants
        : roomOnlyTenants;

  // Property Type from the hostel's Business Model (ROOM / FLAT / "" = unknown).
  // Declared before isAcRoom because the AC decision depends on it.
  const propertyType = String(businessModel?.propertyType ?? "").toUpperCase();

  // The room's real type, used only for display ("AC" / "Non-AC").
  const roomIsAcType = selectedRoom?.hostelType === "AC";

  // ROOM property: an AC room behaves exactly like a non-AC room â€” no AC
  // Previous / AC Current reading, no separate AC share.
  // FLAT property (or unknown): unchanged.
  const isAcRoom = roomIsAcType && propertyType !== "ROOM";

  // AC sub-meter figures shown under the main reading for AC rooms.
  const hasAcReading =
    isAcRoom && acCurr !== "" && Number(acCurr) >= Number(acPrev || 0);
  const acUnits = hasAcReading ? Number(acCurr) - Number(acPrev || 0) : 0;
  const acInvalid =
    isAcRoom && acCurr !== "" && Number(acCurr) < Number(acPrev || 0);

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Which EB calculation applies to this tenant?
  //   â€¢ a room that belongs to a flat  -> flat settings (Flat EB)
  //   â€¢ a standalone room              -> room settings (Room EB)
  // Property Type gating: a ROOM hostel never uses its flat settings and a
  // FLAT hostel never uses its room settings, even if a stray value is stored.
  //
  // Per scope the mode is one of:
  //   EXACTLY     -> EXTRACT (meter-segment split)
  //   APPROXIMATE -> units x rate/unit, split by occupancy days
  //   FIXED       -> fixed â‚¹ amount, split by occupancy days
  // Legacy: a flat APPROXIMATE row that has only a fixed amount (no rate) is FIXED.
  //
  // DAILY-stay tenants never take part in the monthly EB cycle, so they
  // always keep the existing Extract settlement (advance EB netting).
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const roomSettingsActive = propertyType !== "FLAT";
  const flatSettingsActive = propertyType !== "ROOM";

  const roomRateBase  = Number(businessModel?.roomApproximateEbRate ?? 0);
  const roomFixedBase = Number(businessModel?.roomFixedEbAmount ?? 0);
  const flatRateBase  = Number(businessModel?.flatApproximateEbRate ?? 0);
  const flatLegacyAmount = Number(businessModel?.flatApproximateEbAmount ?? 0);
  const flatFixedBase =
    Number(businessModel?.flatFixedEbAmount ?? 0) > 0
      ? Number(businessModel?.flatFixedEbAmount)
      : flatLegacyAmount;

  const ebMode: EbMode = (() => {
    if (!selectedTenant || !selectedRoom || isDailyStay || !businessModel) {
      return "EXTRACT";
    }

    if (selectedRoom.flatId != null) {
      if (!flatSettingsActive) return "EXTRACT";
      const mode = String(businessModel.flatEbMode ?? "").toUpperCase();
      if (mode === "FIXED") {
        return flatFixedBase > 0 ? "FIXED_FLAT" : "EXTRACT";
      }
      if (mode === "APPROXIMATE") {
        if (flatRateBase > 0) return "APPROX_FLAT";
        // legacy: amount-only "approximate" flat == fixed flat
        if (flatLegacyAmount > 0) return "FIXED_FLAT";
      }
      return "EXTRACT";
    }

    if (!roomSettingsActive) return "EXTRACT";
    const mode = String(businessModel.roomEbMode ?? "").toUpperCase();
    if (mode === "FIXED") {
      return roomFixedBase > 0 ? "FIXED_ROOM" : "EXTRACT";
    }
    if (mode === "APPROXIMATE" && roomRateBase > 0) return "APPROX_ROOM";
    return "EXTRACT";
  })();

  const isApproximate = ebMode !== "EXTRACT";
  const isFixedMode   = ebMode === "FIXED_ROOM" || ebMode === "FIXED_FLAT";
  const isRateApprox  = ebMode === "APPROX_ROOM" || ebMode === "APPROX_FLAT";
  // Flat modes split across the whole flat; room modes across the room only.
  const isFlatScope   = ebMode === "APPROX_FLAT" || ebMode === "FIXED_FLAT";
  // Mirrors the backend: only Approximate FLAT mode (a) makes every mid-month
  // join a slice boundary and (b) charges the tenant's AC share on top.
  const isApproxFlat  = ebMode === "APPROX_FLAT";

  // The hostel's configured values for the active mode.
  const approxBaseRate = ebMode === "APPROX_FLAT" ? flatRateBase : roomRateBase;
  const fixedBase      = ebMode === "FIXED_FLAT" ? flatFixedBase : roomFixedBase;

  // The Fixed EB amount actually used: the edited value for this check-out if
  // the user typed one, otherwise the hostel's configured Fixed amount.
  const fixedApplied =
    fixedOverride != null
      ? Math.max(Number(fixedOverride) || 0, 0)
      : fixedBase;

  const tenantLastBilledReading = useMemo(() => {
    const map = new Map<number, number>();
    const meterFlatId = selectedRoom?.flatId ?? null;
    const meterRoomId = selectedRoom?.id ?? null;
    if (meterFlatId == null && meterRoomId == null) return map;

    ebReadingsAll.forEach((r: any) => {
      if (r.tenantId == null) return;
      const sameMeter = meterFlatId != null
        ? Number(r.flatId) === Number(meterFlatId)
        : Number(r.roomId) === Number(meterRoomId);
      if (!sameMeter) return;

      const val = Number(r.currentReading ?? 0);
      const key = Number(r.tenantId);
      const prevMax = map.get(key);
      if (prevMax == null || val > prevMax) map.set(key, val);
    });
    return map;
  }, [ebReadingsAll, selectedRoom]);

  // Parse as LOCAL midnight (a bare "YYYY-MM-DD" string would be parsed as
  // UTC and could land on the previous day in some timezones).
  const dateForCalc  = checkOutDate
    ? new Date(`${checkOutDate}T00:00:00`)
    : new Date();
  const daysInMonth  = new Date(
    dateForCalc.getFullYear(),
    dateForCalc.getMonth() + 1,
    0
  ).getDate();

  // Month of the chosen Check-Out Date (e.g. "October") and how many days the
  // tenant has used in it (e.g. check-out 23 Oct, already there on the 1st
  // -> 23 days). Drives the "<Month> Rent Days" field below.
  const usedMonthLabel = MONTHS[dateForCalc.getMonth()] ?? "Month";
  const usedDaysInMonth = selectedTenant
    ? occupancyDaysInMonth(
        parseLocalDate(selectedTenant.checkInDate as any),
        parseLocalDate(checkOutDate) ?? dateForCalc,
        new Date(dateForCalc.getFullYear(), dateForCalc.getMonth(), 1),
        new Date(dateForCalc.getFullYear(), dateForCalc.getMonth() + 1, 0)
      )
    : 0;

  // Keep the field equal to the days used this month until the user edits it.
  useEffect(() => {
    if (!selectedTenant || extraDaysEdited) return;
    setExtraDays(usedDaysInMonth > 0 ? String(usedDaysInMonth) : "");
  }, [selectedTenant?.id, usedDaysInMonth, extraDaysEdited]);

  const effectiveMonthlyRent = useMemo(() => {
    const tenantRent = Number(selectedTenant?.monthlyRent ?? 0);
    if (tenantRent > 0) return tenantRent;

    // The Room entity stores the default rent as `rentPerBed` (there is no
    // `monthlyRent` on a room). Same fallback the Rent page and the backend use.
    const roomRent = Number(
      selectedRoom?.rentPerBed ?? (selectedRoom as any)?.monthlyRent ?? 0
    );
    if (roomRent > 0) return roomRent;

    const roommatePool = roomTenants.length > 0 ? roomTenants : flatTenants;
    const roommateRent = roommatePool
      .map((t) => Number(t.monthlyRent ?? 0))
      .find((r) => r > 0);

    return roommateRent ?? 0;
  }, [selectedTenant, selectedRoom, roomTenants, flatTenants]);

  // A DAILY tenant already has an explicit per-day rate on their record,
  // so "Auto Calculate" for extra days uses that directly.
  const autoRentPerDay = isDailyStay
    ? Number(selectedTenant?.amountPerDay ?? 0)
    : effectiveMonthlyRent / daysInMonth;

  const extraRent =
    selectedTenant && extraDays
      ? useManualRent
        ? Number(extraDays) * Number(rentPerDay || 0)
        : Math.round(autoRentPerDay * Number(extraDays))
      : 0;

  const hasFinalReading =
    !!finalCurr && Number(finalCurr) >= Number(finalPrev || 0);

  const finalEBUnits = hasFinalReading
    ? Number(finalCurr) - Number(finalPrev)
    : 0;

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // APPROXIMATE (rate) units â€” same meter window the backend bills with.
  //
  // Backend: units for a checked-out tenant = (their checkout reading) minus
  // the MONTH'S window start, where window start = the lowest previousReading
  // among the month's billable readings for that room / flat (and, on the
  // very first billing cycle, lowered to the lowest monthly-tenant join
  // reading). Using finalPrev here instead would disagree with the backend
  // whenever a reading was already saved earlier in the same month.
  //
  // Falls back to finalPrev when the month has no saved reading yet.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const approxWindowStart = (() => {
    const fallback = Number(finalPrev) || 0;
    if (!isRateApprox || !selectedRoom || !hasFinalReading) return fallback;

    const m = dateForCalc.getMonth() + 1;
    const y = dateForCalc.getFullYear();
    const flatIdForScope = selectedRoom.flatId ?? null;

    const roomIdsInScope = new Set<number>(
      flatIdForScope != null
        ? rooms
            .filter((r) => Number(r.flatId) === Number(flatIdForScope))
            .map((r) => Number(r.id))
        : [Number(selectedRoom.id)]
    );

    // DAILY tenants' informational rows never take part in billing windows.
    const dailyIds = new Set(
      allTenants.filter((t) => t.tenantStay === "DAILY").map((t) => Number(t.id))
    );

    const inScope = (r: EBReading): boolean =>
      flatIdForScope != null
        ? Number(r.flatId) === Number(flatIdForScope) ||
          (r.roomId != null && roomIdsInScope.has(Number(r.roomId)))
        : r.roomId != null && Number(r.roomId) === Number(selectedRoom.id);

    const billable = ebReadingsAll.filter(
      (r) => inScope(r) && !(r.tenantId != null && dailyIds.has(Number(r.tenantId)))
    );

    const thisMonth = billable.filter(
      (r) => Number(r.month) === m && Number(r.year) === y
    );
    if (thisMonth.length === 0) return fallback;

    let start = Math.min(...thisMonth.map((r) => Number(r.previousReading ?? 0)));

    // First billing cycle: no billable reading in any earlier month.
    const firstCycle = !billable.some(
      (r) =>
        Number(r.year) < y || (Number(r.year) === y && Number(r.month) < m)
    );
    if (firstCycle) {
      const end = Number(finalCurr);
      const pool = (flatIdForScope != null ? flatTenants : roomOnlyTenants).filter(
        (t) => t.tenantStay !== "DAILY"
      );
      const joins = pool
        .map((t) => Number(t.joinReading))
        .filter((v) => Number.isFinite(v) && v < end);
      if (joins.length > 0) start = Math.min(start, ...joins);
    }

    return start;
  })();

  const approxUnits =
    hasFinalReading && isRateApprox
      ? Math.max(Number(finalCurr) - approxWindowStart, 0)
      : 0;

  // Units shown as "Total Units": the month window for Approximate modes,
  // the plain Previous -> Current delta otherwise.
  const displayUnits = isRateApprox ? approxUnits : finalEBUnits;

  // In Approximate mode the hostel's Approximate EB Rate (Room or Flat)
  // replaces the manually typed rate (this is also the rate sent to the backend).
  // In Fixed mode there is no per-unit rate, so the typed/default rate is only
  // passed along for the record.
  const overrideRateNum = approxRateOverride != null ? Number(approxRateOverride) : NaN;
  const approxRateApplied =
    Number.isFinite(overrideRateNum) && overrideRateNum > 0
      ? overrideRateNum
      : approxBaseRate;
  const appliedEBRate  = isRateApprox
    ? approxRateApplied
    : Number(ebRate || DEFAULT_EB_RATE || 13);
  const totalEBAmount  = displayUnits * appliedEBRate;

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const { calculateProportionalEBShare, calculateAcShare, calculateApproximateShare } =
    createCheckoutEBCalculations({
      tenantLastBilledReading,
      isAcRoom,
      selectedTenant,
      hasAcReading,
      acUnits,
      acPrev,
      acCurr,
      roomOnlyTenants,
      isApproximate,
      isFlatScope,
      flatTenants,
      checkOutDate,
      isFixedMode,
      fixedApplied,
      hasFinalReading,
      approxUnits,
      approxRateApplied,
      isApproxFlat,
      approxWindowStart,
    });

  const approx = calculateApproximateShare();

  const {
    share: extractShare,
    units: extractUnits,
    segments: extractSegments,
  } = calculateProportionalEBShare(
    selectedTenant ? Number(selectedTenant.id) : null,
    Number(finalPrev) || 0,
    Number(finalCurr) || 0,
    appliedEBRate,
    roomTenants
  );

  // AC part (AC rooms only): the tenant's AC units x rate â€” ADDED on top of
  // the normal share (Extract) or the flat's Approximate share (APPROX_FLAT),
  // never deducted from the main-meter units. Approximate Room and both Fixed
  // modes do not charge AC separately (same as the backend).
  // ROOM property: calculateAcShare() returns 0 units, so nothing is added.
  const acApplies = !approx || isApproxFlat;
  const acShare = acApplies ? calculateAcShare() : { units: 0, segments: [] };
  const acShareAmount = acShare.units * appliedEBRate;

  // The tenant's EB share for this checkout, whichever mode applies.
  // Extract        = normal share (full main-meter segments) + AC share.
  // Approx. Flat   = occupancy-slice share of the flat's units + AC share.
  // Other approx   = occupancy-slice share only.
  const finalEBAmount = approx
    ? approx.share + (isApproxFlat ? acShareAmount : 0)
    : extractShare + acShareAmount;
  // Total billed units for this tenant (normal + AC), Extract mode only.
  const finalEBBilledUnits = approx ? 0 : extractUnits + acShare.units;
  // Meter-segment breakdown only makes sense in Extract mode.
  const ebSegments = approx ? [] : extractSegments;
  const acSegments = acApplies ? acShare.segments : [];

  const ebPayableAfterAdvance = isDailyStay
    ? (hasFinalReading ? finalEBAmount - advanceEbCollected : 0)
    : finalEBAmount;

  // The tenant's Pending Amount (entered at check-in) is added on top of
  // everything else that is owed at check-out.
  const calculatedNetPayable = summary
    ? summary.totalRentDue +
      tenantEBDue +
      ebPayableAfterAdvance +
      maintenanceCharge +
      extraRent +
      tenantPendingAmount -
      summary.advancePaid
    : maintenanceCharge + tenantPendingAmount;

  const handleConfirmCheckout = async () => {
    if (!selectedTenant) {
      toast.error("Select tenant");
      return;
    }
    if (!checkOutDate) {
      toast.error("Check-Out Date is required");
      return;
    }
    if (
      selectedTenant.checkInDate &&
      checkOutDate < String(selectedTenant.checkInDate).slice(0, 10)
    ) {
      toast.error("Check-Out Date cannot be before the Check-in Date");
      return;
    }
    // ROOM property: isAcRoom is false, so AC readings are neither required
    // nor sent (acCurrentReading goes to the backend as null).
    if (isAcRoom && acCurr === "") {
      toast.error("AC Current Reading is required for AC room");
      return;
    }
    if (isAcRoom && Number(acCurr) < Number(acPrev || 0)) {
      toast.error("AC Current Reading cannot be less than AC Previous Reading");
      return;
    }
    if (!finalCurr) {
      toast.error("Final EB Current Reading is required");
      return;
    }

    try {
      if (!selectedTenant.id) throw new Error("Selected tenant has no valid ID");

      const ebAmountCharged = finalEBAmount;

      await checkoutTenant(
        selectedTenant.id,
        finalCurr ? Number(finalCurr) : null,
        isAcRoom && acCurr !== "" ? Number(acCurr) : null,
        overrideNoticePeriod,
        appliedEBRate,
        ebAmountCharged,
        checkOutDate
      );

      if (selectedTenant.bedId) {
        await updateBedStatus(Number(selectedTenant.bedId), false);
      }

      toast.success(`${selectedTenant.name} checked out successfully`);

      // Invalidate any in-flight selection so it cannot repopulate state.
      selectSeq.current++;

      setSelectedTenantId("");
      setCheckOutDate(getTodayISO());
      setFinalPrev("");
      setFinalCurr("");
      setAcPrev("");
      setAcCurr("");
      setSummary(null);
      setConfirmOpen(false);
      setExtraDays("");
      setExtraDaysEdited(false);
      setRentPerDay("");
      setUseManualRent(false);
      setOverrideNoticePeriod(false);
      setBusinessModel(null);
      setBusinessModelNote(null);
      setApproxRateOverride(null);
      setFixedOverride(null);
      setAllTenants([]);
      setEbReadingsAll([]);

      // Force refresh: the checkout changed tenants, beds and EB rows.
      await reload(true);
    } catch (err: any) {
      console.error("Checkout error:", err);
      toast.error(err.message ?? "Checkout failed");
    }
  };

  const filteredTenants = tenants
    .filter(
      (t) =>
        (t.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (t.phone ?? "").includes(search)
    )
    .filter((t) => {
      if (selectedBranch === "all") return true;
      const room = rooms.find((r) => String(r.id) === String(t.roomId));
      return room && String(room.unitId) === selectedBranch;
    });

  const ebModeLabel =
    ebMode === "APPROX_ROOM"
      ? `Approximate Room Â· â‚¹${approxRateApplied}/unit, split by occupancy days`
      : ebMode === "APPROX_FLAT"
        ? `Approximate Flat Â· â‚¹${approxRateApplied}/unit, split by occupancy days${isAcRoom ? " + AC share" : ""}`
        : ebMode === "FIXED_ROOM"
          ? `Fixed Room Â· â‚¹${fixedApplied.toLocaleString()}, split by occupancy days`
          : ebMode === "FIXED_FLAT"
            ? `Fixed Flat Â· â‚¹${fixedApplied.toLocaleString()}, split by occupancy days`
            : "Extract Â· exact meter units, split by meter segments";

  // Label / helper text / current value of the editable EB input, by mode.
  const ebInputLabel =
    ebMode === "FIXED_FLAT"
      ? "Fixed Flat EB Amount (â‚¹)"
      : ebMode === "FIXED_ROOM"
        ? "Fixed Room EB Amount (â‚¹)"
        : "EB Rate Per Unit";

  const ebInputValue = isFixedMode
    ? (fixedOverride ?? String(fixedBase))
    : isRateApprox
      ? (approxRateOverride ?? String(approxBaseRate))
      : ebRate;

  const ebInputHint =
    ebMode === "APPROX_ROOM"
      ? `Defaults to the hostel's Approximate Room EB Rate (â‚¹${approxBaseRate}/unit). You can change it for this check-out.`
      : ebMode === "APPROX_FLAT"
        ? `Defaults to the hostel's Approximate Flat EB Rate (â‚¹${approxBaseRate}/unit). You can change it for this check-out.`
        : ebMode === "FIXED_ROOM"
          ? `Defaults to the hostel's Fixed Room EB Amount (â‚¹${fixedBase.toLocaleString()}). You can change it for this check-out.`
          : ebMode === "FIXED_FLAT"
            ? `Defaults to the hostel's Fixed Flat EB Amount (â‚¹${fixedBase.toLocaleString()}). You can change it for this check-out.`
            : "Default Rate: â‚¹13 per unit";

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Tenant Check-Out</h1>
        {/* text-muted-foreground failed contrast (Lighthouse); slate-600 passes AA. */}
        <p className="text-sm text-slate-600 mt-1">
          Controlled checkout with settlement summary
        </p>
      </div>

      <PendingRentDialog
        open={pendingRentDialogOpen}
        onClose={() => setPendingRentDialogOpen(false)}
        tenant={selectedTenant ?? null}
        room={selectedRoom ?? null}
        pendingRents={summary?.pendingRents ?? []}
        advancePaid={summary?.advancePaid ?? 0}
        maintenanceCharge={maintenanceCharge}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <CheckoutTenantSelector
            isAdmin={isAdmin}
            selectedBranch={selectedBranch}
            onBranchChange={setSelectedBranch}
            branchOptions={branchOptions}
            ownBranchName={ownBranchName ?? "-"}
            search={search}
            onSearchChange={setSearch}
            tenants={filteredTenants}
            rooms={rooms}
            selectedTenantId={selectedTenantId}
            onSelectTenant={handleSelectTenant}
          />
        </div>
        <div className="lg:col-span-2">
          {!selectedTenant ? (
            <Card>
              <CardContent className="py-16 text-center text-slate-600">
                Select a tenant to proceed with checkout
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <CheckoutTenantInfo
                {...{
                  selectedTenant, selectedRoom, isDailyStay, advanceEbCollected,
                  dailyStayTotal, effectiveMonthlyRent, tenantPendingAmount,
                  roomIsAcType, businessModelNote, ebModeLabel,
                }}
              />



              <CheckoutEBReadingCard
                {...{
                  finalPrev, finalCurr, setFinalCurr, isAcRoom, acPrev, acCurr, setAcCurr,
                  acInvalid, ebInputLabel, isFixedMode, ebInputValue, setFixedOverride,
                  isRateApprox, setApproxRateOverride, setEbRate, ebInputHint,
                  approxRateApplied, approxBaseRate, fixedApplied, fixedBase,
                  businessModelNote, ebModeLabel, hasFinalReading, displayUnits,
                  totalEBAmount, approxWindowStart, finalEBAmount, selectedTenant,
                  ebSegments, acSegments, finalEBBilledUnits, appliedEBRate, approx,
                  isApproxFlat, acShare, acShareAmount, acApplies, hasAcReading,
                  acUnits, isDailyStay, advanceEbCollected, ebPayableAfterAdvance, ebMode,
                }}
              />

              <CheckoutSettlementSummary
                {...{
                  summary, setPendingRentDialogOpen, tenantEBDue, tenantPendingAmount,
                  maintenanceCharge, setMaintenanceCharge, usedMonthLabel, extraDays,
                  setExtraDays, extraDaysEdited, setExtraDaysEdited, dateForCalc,
                  usedDaysInMonth, daysInMonth, useManualRent, setUseManualRent,
                  selectedTenant, rentPerDay, setRentPerDay, autoRentPerDay, extraRent,
                  isApproximate, EB_MODE_SHORT, ebMode, isApproxFlat, isAcRoom,
                  hasAcReading, finalEBAmount, isDailyStay, advanceEbCollected,
                  hasFinalReading, ebPayableAfterAdvance, registrationFees,
                  calculatedNetPayable,
                }}
              />

              <Card>
                <CardHeader className="pb-3">
                  <SectionTitle>Check-Out Date</SectionTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-1.5">
                    <Label htmlFor="checkout-date" className="text-xs">
                      Check-out Date
                    </Label>
                    <Input
                      id="checkout-date"
                      type="date"
                      value={checkOutDate}
                      min={
                        selectedTenant.checkInDate
                          ? String(selectedTenant.checkInDate).slice(0, 10)
                          : undefined
                      }
                      onChange={(e) => setCheckOutDate(e.target.value)}
                    />
                    <p className="text-[11px] text-slate-600">
                      Defaults to today. Change it if the tenant vacated on a different date.
                      {isApproximate && " In Approximate / Fixed mode this date also sets the tenant's occupancy days."}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <CheckoutConfirmAction
                tenant={selectedTenant}
                room={selectedRoom}
                checkoutDate={checkOutDate}
                confirmOpen={confirmOpen}
                onConfirmOpenChange={setConfirmOpen}
                overrideNoticePeriod={overrideNoticePeriod}
                onOverrideNoticePeriodChange={setOverrideNoticePeriod}
                onConfirmCheckout={handleConfirmCheckout}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
