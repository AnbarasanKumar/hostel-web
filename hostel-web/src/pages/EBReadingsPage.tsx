import { useEBReadingBillRows } from "@/components/eb/useEBReadingBillRows";
import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import {
  getRooms,
  getEBReadings,
  addEBReading,
  deleteEBReading,
  sendEBBillWhatsApp,
  getUserRole,
  getTenants,
  getBranchId,
  getBranches,
  getFlats,
  getRents,
  deleteEBReadingsByFlat,
  deleteEBReadingsByRoom,
  getAllRooms,
  getAllEBReadings,
  getAllTenants,
  getAllBranches,
  getAllFlats,
  getAllRents,
  getTenantTransferHistory,
} from "@/lib/store";
import { Room, EBReading, Tenant, Branch, Flat, Rent } from "@/lib/types";
import { toast } from "sonner";
import { usePropertyType } from "@/lib/propertyType";
import {
  BillUnit,
  bumpPastVacancy,
  isInformationalReading,
  isMonthlyTenant,
  naturalCompare,
  runPool,
  SearchableOption,
  UNITS_PER_PAGE,
} from "@/components/eb/ebHelpers";


import EBReadingAddDialog from "@/components/eb/EBReadingAddDialog";
import EBReadingsTable from "@/components/eb/EBReadingsTable";
import EBReadingFilters from "@/components/eb/EBReadingFilters";
import EBReadingsActions from "@/components/eb/EBReadingsActions";
import EBReadingDialogs from "@/components/eb/EBReadingDialogs";
import { useEBReadingFileActions } from "@/components/eb/useEBReadingFileActions";
import { useEBReadingDisplayRows } from "@/components/eb/useEBReadingDisplayRows";
import "@/components/eb/eb-readings.css";

const EBReadingsPage = () => {
  const role     = getUserRole()?.toUpperCase();
  const branchId = getBranchId(); // number | null

  const { propertyType, loading: propertyTypeLoading } = usePropertyType();
  const isFlatMode = propertyType === "FLAT";
  const isRoomMode = propertyType === "ROOM";

  const isAdmin   = role === "ADMIN" || role === "WARDEN";
  const hasAccess = isAdmin;
  const canPickBranch = role === "ADMIN" || role === "SUPER_ADMIN";

  const defaultBranch =
    role === "ADMIN" || role === "SUPER_ADMIN"
      ? "all"
      : branchId != null ? String(branchId) : "all";

  const [selectedBranch, setSelectedBranch] = useState<string>(defaultBranch);
  const [selectedFlatId, setSelectedFlatId] = useState<string>("all");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("all");

  const [rooms,        setRooms]        = useState<Room[]>([]);
  const [readings,     setReadings]     = useState<EBReading[]>([]);
  const [tenants,      setTenants]      = useState<Tenant[]>([]);
  const [allReadings,  setAllReadings]  = useState<EBReading[]>([]);
  const [branches,     setBranches]     = useState<Branch[]>([]);
  const [flats,        setFlats]        = useState<Flat[]>([]);
  const [allRents,     setAllRents]     = useState<Rent[]>([]);
  const [tenantRows,   setTenantRows]   = useState<any[]>([]);
  const [tenantBills,  setTenantBills]  = useState<any[]>([]);

  const [billsLoading, setBillsLoading] = useState(false);
  // PERF: caches hold PROMISES, so two callers asking for the same bill share ONE request.
  const billCacheRef = useRef<Map<string, Promise<any[]>>>(new Map());

  // ROOM TRANSFERS: completed transfer history per tenant (loaded lazily for
  // the tenants of the current page) so a transferred tenant's old-room and
  // new-room rows can be flagged and totalled.
  const [transferMap, setTransferMap] = useState<Record<number, any[]>>({});
  const transferCacheRef = useRef<Map<number, Promise<any[]>>>(new Map());

  const [currentPage, setCurrentPage] = useState(0);

  const rowsCacheRef = useRef<Map<string, Promise<any[]>>>(new Map());
  const cacheGenRef = useRef(0);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [addOpen,    setAddOpen]    = useState(false);
  const [billOpen,   setBillOpen]   = useState(false);
  const [isSaving,   setIsSaving]   = useState(false);

  const [manualRate,      setManualRate]      = useState<number | "">(13);
  const [manualMode,      setManualMode]      = useState(false);
  const [roomManualRates, setRoomManualRates] = useState<Record<string, number>>({});

  const [formFlatId,      setFormFlatId]      = useState("all");
  const [formRoomId,      setFormRoomId]      = useState("");
  const [formPrevReading, setFormPrevReading] = useState("");
  const [formCurrReading, setFormCurrReading] = useState("");
  const [formAcPrev,      setFormAcPrev]      = useState("");
  const [formAcCurr,      setFormAcCurr]      = useState("");
  const [billRoom,        setBillRoom]        = useState("");
  const [formBranchId, setFormBranchId] = useState("");

  const [flatSharedPrev, setFlatSharedPrev] = useState("");
  const [flatSharedCurr, setFlatSharedCurr] = useState("");

  const [flatAcRows, setFlatAcRows] = useState<
    { roomId: number; roomNumber: string; acPreviousReading: string; acCurrentReading: string }[]
  >([]);

  const now = new Date();
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [selYear,  setSelYear]  = useState(now.getFullYear());
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description?: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const askConfirm = (
    title: string,
    onConfirm: () => void,
    options?: { description?: string; confirmLabel?: string; danger?: boolean }
  ) => {
    setConfirmState({ title, onConfirm, ...options });
  };

  const monthYearOptions = useMemo(() => {
    const opts: { month: number; year: number; label: string; value: string }[] = [];
    const base = new Date();
    for (let i = 0; i < 24; i++) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      const month = d.getMonth() + 1;
      const year = d.getFullYear();
      opts.push({
        month,
        year,
        label: d.toLocaleString("en-US", { month: "long", year: "numeric" }),
        value: `${year}-${month}`,
      });
    }
    return opts;
  }, []);

  const monthlyTenants = useMemo(
    () => tenants.filter(isMonthlyTenant),
    [tenants]
  );

  const tenantById = useMemo(() => {
    const map = new Map<number, any>();
    tenants.forEach(t => map.set(Number(t.id), t));
    return map;
  }, [tenants]);

  const calculateInformationalShare = useCallback(
    (
      targetTenantId: number,
      prevReading: number,
      currReading: number,
      rate: number,
      occupants: Tenant[],
      meterFlatId: number | null,
      meterRoomId: number | null
    ): { units: number; amount: number } => {
      if (!(currReading > prevReading) || occupants.length === 0) {
        return { units: 0, amount: 0 };
      }

      const localLastBilled = new Map<number, number>();
      allReadings.forEach((r: any) => {
        if (r.tenantId == null) return;
        const sameMeter = meterFlatId != null
          ? Number(r.flatId) === Number(meterFlatId)
          : Number(r.roomId) === Number(meterRoomId);
        if (!sameMeter) return;

        const val = Number(r.currentReading ?? 0);
        const key = Number(r.tenantId);
        const prevMax = localLastBilled.get(key);
        if (prevMax == null || val > prevMax) localLastBilled.set(key, val);
      });

      const isPresentInSegment = (t: Tenant, segStart: number, segEnd: number): boolean => {
        const join = Number(t.joinReading);
        if (!Number.isFinite(join) || join > segStart) return false;

        if (Number(t.id) === targetTenantId) {
          return currReading >= segEnd;
        }

        const lastBilled = localLastBilled.get(Number(t.id));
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
    [allReadings]
  );

  const getRateForRoom = (roomId: string | number) => {
    const roomRate = roomManualRates[String(roomId)];
    if (manualMode && roomRate !== undefined) return roomRate;
    if (typeof manualRate === "number") return manualRate;
    return 13;
  };

  const isRoomAc = useCallback(
    (roomId: string | number) => {
      if (isRoomMode) return false;
      const room = rooms.find(r => String(r.id) === String(roomId));
      return room?.hostelType === "AC";
    },
    [rooms, isRoomMode]
  );

  const handleFlatAcRowChange = (roomId: number, value: string) => {
    setFlatAcRows(prev =>
      prev.map(row => (row.roomId === roomId ? { ...row, acCurrentReading: value } : row))
    );
  };

  const getRoomStartingACReading = useCallback(
    (roomId: string | number) => {
      const rid = String(roomId);

      const roomRows = allReadings.filter(
        r => r.roomId != null && String(r.roomId) === rid
      );

      const roomTenants = monthlyTenants.filter(t => String(t.roomId) === rid);
      const roomTenantIds = new Set(roomTenants.map(t => Number(t.id)));

      const rowCountsForAc = (r: any) => {
        if (r.isCheckout !== true) return true;
        if (r.tenantId == null) return false;
        return roomTenantIds.has(Number(r.tenantId));
      };

      const rowAcFloor = roomRows
        .filter(rowCountsForAc)
        .reduce((m, r) => Math.max(m, Number(r.acCurrentReading ?? 0)), 0);

      const tenantAcFloor = roomTenants.reduce((m, t) => {
        const co = Number((t as any).acCheckoutReading);
        const join = Number((t as any).acJoinReading);
        if (!Number.isFinite(co) || co <= 0) return m;
        if (Number.isFinite(join) && join > 0 && co <= join) return m;
        return Math.max(m, co);
      }, 0);

      const acFloor = Math.max(rowAcFloor, tenantAcFloor);

      const genuineRoomReadings = roomRows.filter(r => r.isCheckout !== true);
      if (genuineRoomReadings.length > 0) {
        const latest = genuineRoomReadings.reduce((a, b) =>
          Number(b.id ?? 0) > Number(a.id ?? 0) ? b : a
        );
        return Math.max(Number(latest.acCurrentReading ?? 0), acFloor);
      }

      const joins = roomTenants
        .map(t => Number((t as any).acJoinReading))
        .filter(v => Number.isFinite(v) && v > 0);
      const joinFloor = joins.length > 0 ? Math.min(...joins) : 0;

      return Math.max(joinFloor, acFloor);
    },
    [allReadings, monthlyTenants]
  );

  const getRoomStartingReading = useCallback(
    (roomId: string | number) => {
      const room = rooms.find(r => String(r.id) === String(roomId));

      const genuineReadings = allReadings.filter(r => {
        if (r.isCheckout === true) return false;
        const matchesRoom = String(r.roomId) === String(roomId);
        const matchesFlat =
          room?.flatId != null && r.flatId != null && String(r.flatId) === String(room.flatId);
        return matchesRoom || matchesFlat;
      });

      const anyReadingsForMeter = allReadings.filter(r => {
        const matchesRoom = String(r.roomId) === String(roomId);
        const matchesFlat =
          room?.flatId != null && r.flatId != null && String(r.flatId) === String(room.flatId);
        return matchesRoom || matchesFlat;
      });
      const checkoutFloor = anyReadingsForMeter.length > 0
        ? Math.max(...anyReadingsForMeter.map(r => Number(r.currentReading ?? 0)))
        : 0;

      const roomTenants = monthlyTenants.filter(t => String(t.roomId) === String(roomId));
      const flatTenants = room?.flatId != null
        ? monthlyTenants.filter(t => {
            const tRoom = rooms.find(r => Number(r.id) === Number(t.roomId));
            return tRoom?.flatId != null && String(tRoom.flatId) === String(room.flatId);
          })
        : [];
      const baselineTenants = flatTenants.length > 0 ? flatTenants : roomTenants;

      if (genuineReadings.length > 0) {
        const latest = genuineReadings.reduce((a, b) =>
          Number(b.id ?? 0) > Number(a.id ?? 0) ? b : a
        );
        const base = Math.max(Number(latest.currentReading ?? 0), checkoutFloor);
        return bumpPastVacancy(base, baselineTenants);
      }

      const joinFloor = baselineTenants.length > 0
        ? Math.min(...baselineTenants.map(t => Number(t.joinReading ?? 0)))
        : 0;

      return Math.max(joinFloor, checkoutFloor);
    },
    [allReadings, monthlyTenants, rooms]
  );

  const getFlatStartingReading = useCallback(
    (flatId: string | number) => {
      const genuineFlatReadings = allReadings.filter(
        r => r.isCheckout !== true && r.flatId != null && String(r.flatId) === String(flatId)
      );

      const anyFlatReadings = allReadings.filter(
        r => r.flatId != null && String(r.flatId) === String(flatId)
      );
      const checkoutFloor = anyFlatReadings.length > 0
        ? Math.max(...anyFlatReadings.map(r => Number(r.currentReading ?? 0)))
        : 0;

      const roomIdsInFlat = new Set(
        rooms.filter(r => String(r.flatId) === String(flatId)).map(r => r.id)
      );
      const flatAllTenants = monthlyTenants.filter(t => roomIdsInFlat.has(t.roomId));

      if (genuineFlatReadings.length > 0) {
        const latest = genuineFlatReadings.reduce((a, b) =>
          Number(b.id ?? 0) > Number(a.id ?? 0) ? b : a
        );
        const base = Math.max(Number(latest.currentReading ?? 0), checkoutFloor);
        return bumpPastVacancy(base, flatAllTenants);
      }

      const joinFloor = flatAllTenants.length > 0
        ? Math.min(...flatAllTenants.map(t => Number(t.joinReading ?? 0)))
        : 0;

      return Math.max(joinFloor, checkoutFloor);
    },
    [allReadings, rooms, monthlyTenants]
  );

  const filteredRooms = useMemo(() => {
    if (selectedBranch === "all") return rooms;
    return rooms.filter(r => Number(r.unitId) === Number(selectedBranch));
  }, [rooms, selectedBranch]);

  const filterFlats = useMemo(() => {
    if (selectedBranch === "all") return flats;
    const flatIdsInBranch = new Set(
      filteredRooms
        .map(r => r.flatId)
        .filter((id): id is number => id != null)
        .map(Number)
    );
    return flats.filter(f => flatIdsInBranch.has(Number(f.id)));
  }, [flats, filteredRooms, selectedBranch]);

  const filterRooms = useMemo(() => {
    if (selectedFlatId === "all") return filteredRooms;
    return filteredRooms.filter(r => String(r.flatId) === String(selectedFlatId));
  }, [filteredRooms, selectedFlatId]);

  const dialogRooms = useMemo(() => {
    if (!formBranchId) return rooms;
    return rooms.filter(r => Number(r.unitId) === Number(formBranchId));
  }, [rooms, formBranchId]);

  const dialogStandaloneRooms = useMemo(
    () => dialogRooms.filter(r => !r.flatId),
    [dialogRooms]
  );

  const dialogFlatFilteredRooms = useMemo(() => {
    if (!formFlatId || formFlatId === "all") return dialogStandaloneRooms;
    return dialogRooms.filter(r => String(r.flatId) === String(formFlatId));
  }, [dialogRooms, dialogStandaloneRooms, formFlatId]);

  const dialogFlats = useMemo(() => {
    if (!formBranchId) return flats;
    const flatIdsInBranch = new Set(
      dialogRooms.map(r => r.flatId).filter((id): id is number => id != null)
    );
    return flats.filter(f => flatIdsInBranch.has(Number(f.id)));
  }, [flats, formBranchId, dialogRooms]);

  const dialogFlatOptions = useMemo<SearchableOption[]>(
    () =>
      [...dialogFlats]
        .sort((a, b) => naturalCompare(a.flatNumber, b.flatNumber))
        .map(f => ({ value: String(f.id), label: String(f.flatNumber) })),
    [dialogFlats]
  );

  const dialogRoomOptions = useMemo<SearchableOption[]>(
    () =>
      [...dialogFlatFilteredRooms]
        .sort((a, b) => naturalCompare(a.roomNumber, b.roomNumber))
        .map(r => ({
          value: String(r.id),
          label: String(r.roomNumber),
          hint: !isRoomMode && r.hostelType === "AC" ? "AC" : undefined,
        })),
    [dialogFlatFilteredRooms, isRoomMode]
  );

  const roomMap = useMemo(() => {
    const map: Record<string, string> = {};
    rooms.forEach(r => (map[String(r.id)] = r.roomNumber));
    return map;
  }, [rooms]);

  const roomsInFormFlat = useMemo(() => {
    if (!formFlatId || formFlatId === "all") return [];
    return dialogRooms
      .filter(r => String(r.flatId) === String(formFlatId))
      .sort((a, b) => naturalCompare(a.roomNumber, b.roomNumber));
  }, [dialogRooms, formFlatId]);

  const filteredReadings = useMemo(() => {
    let data = readings.filter(r => r.month === selMonth && r.year === selYear);
    if (selectedBranch !== "all") {
      const branchRooms   = rooms.filter(r => Number(r.unitId) === Number(selectedBranch));
      const branchRoomIds = new Set(branchRooms.map(r => r.id));
      const branchFlatIds = new Set(branchRooms.map(r => r.flatId).filter(Boolean));
      data = data.filter(r =>
        (r.roomId != null && branchRoomIds.has(r.roomId)) ||
        (r.flatId != null && branchFlatIds.has(r.flatId))
      );
    }
    if (selectedFlatId !== "all") {
      const flatRoomIds = new Set(
        rooms.filter(r => String(r.flatId) === String(selectedFlatId)).map(r => r.id)
      );
      data = data.filter(r =>
        (r.flatId != null && String(r.flatId) === String(selectedFlatId)) ||
        (r.roomId != null && flatRoomIds.has(r.roomId))
      );
    }
    return data;
  }, [readings, rooms, selectedBranch, selectedFlatId, selMonth, selYear]);

  /* ─── BILL UNITS (one per standalone room / flat / DAILY checkout record) ── */
  const billUnits = useMemo<BillUnit[]>(() => {
    const roomById = new Map<number, Room>();
    rooms.forEach(rm => roomById.set(Number(rm.id), rm));
    const flatById = new Map<number, Flat>();
    flats.forEach(f => flatById.set(Number(f.id), f));

    const isInfo = (r: any) =>
      isInformationalReading(
        r,
        r.tenantId != null ? tenantById.get(Number(r.tenantId)) : undefined
      );

    const selectedRoom =
      selectedRoomId !== "all" ? roomById.get(Number(selectedRoomId)) : undefined;

    const units: BillUnit[] = [];
    const billing = filteredReadings.filter(r => !isInfo(r));

    for (const r of filteredReadings.filter(isInfo)) {
      if (selectedRoomId !== "all" && String(r.roomId) !== String(selectedRoomId)) continue;
      const room = r.roomId != null ? roomById.get(Number(r.roomId)) : undefined;
      units.push({ key: `i:${r.id}`, kind: "info", sortKey: room?.roomNumber ?? "", r });
    }

    const flatBest = new Map<number, EBReading>();
    for (const r of billing) {
      if (r.flatId == null) continue;
      const ex = flatBest.get(r.flatId);
      if (!ex || Number(r.currentReading ?? 0) > Number(ex.currentReading ?? 0)) {
        flatBest.set(r.flatId, r);
      }
    }
    flatBest.forEach((r, flatId) => {
      if (selectedRoom && String(selectedRoom.flatId) !== String(flatId)) return;
      units.push({
        key: `f:${flatId}`,
        kind: "flat",
        sortKey: String(flatById.get(flatId)?.flatNumber ?? ""),
        r,
      });
    });

    const roomFirst = new Map<number, EBReading>();
    for (const r of billing) {
      if (r.roomId == null) continue;
      const room = roomById.get(Number(r.roomId));
      if (!room || room.flatId) continue;
      if (!roomFirst.has(r.roomId)) roomFirst.set(r.roomId, r);
    }
    roomFirst.forEach((r, roomId) => {
      if (selectedRoom && Number(selectedRoom.id) !== Number(roomId)) return;
      units.push({
        key: `r:${roomId}`,
        kind: "room",
        sortKey: String(roomById.get(roomId)?.roomNumber ?? ""),
        r,
      });
    });

    return units.sort(
      (a, b) => naturalCompare(a.sortKey, b.sortKey) || naturalCompare(a.key, b.key)
    );
  }, [filteredReadings, rooms, flats, tenantById, selectedRoomId]);

  const totalPages = Math.max(1, Math.ceil(billUnits.length / UNITS_PER_PAGE));

  const pageUnits = useMemo(
    () => billUnits.slice(currentPage * UNITS_PER_PAGE, (currentPage + 1) * UNITS_PER_PAGE),
    [billUnits, currentPage]
  );

  /* ─── RELOAD (cached list helpers; page size stays 10 via fetchAllPages) ── */
  const reload = async () => {
    billCacheRef.current.clear();
    rowsCacheRef.current.clear();
    transferCacheRef.current.clear();
    setTransferMap({});
    cacheGenRef.current += 1;

    const [
      roomsResult,
      readingsResult,
      tenantsResult,
      branchesResult,
      flatsResult,
      rentsResult,
    ] = await Promise.allSettled([
      getAllRooms(),
      getAllEBReadings(),
      getAllTenants(),
      getAllBranches(),
      getAllFlats(),
      getAllRents(),
    ]);

    const roomList: Room[] =
      roomsResult.status === "fulfilled" ? roomsResult.value : [];
    const readingList: EBReading[] =
      readingsResult.status === "fulfilled" ? readingsResult.value : [];
    const tenantList: Tenant[] =
      tenantsResult.status === "fulfilled" ? tenantsResult.value : [];
    const branchList: Branch[] =
      branchesResult.status === "fulfilled" ? branchesResult.value : [];
    const flatList: Flat[] =
      flatsResult.status === "fulfilled" ? flatsResult.value : [];
    const rentList: Rent[] =
      rentsResult.status === "fulfilled" ? rentsResult.value : [];

    if (roomsResult.status === "rejected") {
      console.error("Failed to load rooms:", roomsResult.reason);
      toast.error("Failed to load rooms");
    }
    if (readingsResult.status === "rejected") {
      console.error("Failed to load EB readings:", readingsResult.reason);
      toast.error("Failed to load EB readings");
    }
    if (tenantsResult.status === "rejected") {
      console.error("Failed to load tenants:", tenantsResult.reason);
      toast.error("Failed to load tenants");
    }
    if (branchesResult.status === "rejected") {
      console.error("Failed to load branches:", branchesResult.reason);
    }
    if (flatsResult.status === "rejected") {
      console.error("Failed to load flats:", flatsResult.reason);
      toast.error(
        "Couldn't load flats (permission or server error) — flat-based readings may be hidden until this is fixed."
      );
    }

    let filteredRoomsData = roomList;
    let filteredTenants   = tenantList;
    let filteredReadingData = readingList;

    if (role === "WARDEN" && branchId != null) {
      filteredRoomsData = roomList.filter(r => Number(r.unitId) === Number(branchId));
      const roomIds = new Set(filteredRoomsData.map(r => r.id));
      const flatIds = new Set(
        filteredRoomsData.map(r => r.flatId).filter((id): id is number => id != null)
      );
      filteredTenants = tenantList.filter(t => roomIds.has(Number(t.roomId)));
      filteredReadingData = readingList.filter(r =>
        (r.roomId != null && roomIds.has(r.roomId)) ||
        (r.flatId != null && flatIds.has(r.flatId))
      );
    }

    setRooms(filteredRoomsData);
    setReadings(filteredReadingData);
    setTenants(filteredTenants);
    setAllReadings(readingList);
    setBranches(branchList);
    setFlats(flatList);
    setAllRents(rentList);
  };

  const didLoad = useRef(false);
  useEffect(() => {
    if (didLoad.current) return;
    didLoad.current = true;
    reload();
  }, []);

  useEffect(() => {
    if (!formFlatId || formFlatId === "all") {
      setFlatSharedPrev("");
      setFlatSharedCurr("");
      setFlatAcRows([]);
      return;
    }

    setFlatSharedPrev(String(getFlatStartingReading(formFlatId)));
    setFlatSharedCurr("");

    const acRoomsInFlat = roomsInFormFlat.filter(r => r.hostelType === "AC");
    setFlatAcRows(prev =>
      acRoomsInFlat.map(room => {
        const existing = prev.find(p => p.roomId === room.id);
        return {
          roomId: room.id,
          roomNumber: room.roomNumber,
          acPreviousReading: String(getRoomStartingACReading(room.id)),
          acCurrentReading: existing ? existing.acCurrentReading : "",
        };
      })
    );
  }, [formFlatId, roomsInFormFlat, allReadings, getFlatStartingReading, getRoomStartingACReading]);

  useEffect(() => {
    if (!formRoomId) return;
    setFormPrevReading(String(getRoomStartingReading(formRoomId)));
    setFormAcPrev(String(getRoomStartingACReading(formRoomId)));
  }, [formRoomId, allReadings, getRoomStartingReading, getRoomStartingACReading]);

  /* ─── BUILD TENANT BILL ROWS (CURRENT PAGE ONLY) ───────────
     Only the rooms/flats on the current page are fetched (parallel,
     BILL_CONCURRENCY at a time). Promises are cached so duplicate callers
     share one request; the NEXT page is warmed quietly in the background.

     Each month shows ONLY the bill its own meter window produces. The backend
     already floors the window to the previous month's close and shares
     transfer-out segments, so nothing is carried from or deferred to
     another month here. */
  useEBReadingBillRows({
    pageUnits, billUnits, currentPage, roomMap, rooms, monthlyTenants, tenantById, tenants,
    calculateInformationalShare, allReadings, selMonth, selYear, cacheGenRef, billCacheRef,
    rowsCacheRef, setTenantRows, setBillsLoading,
  });

  /* ─── ROOM TRANSFER HISTORY (tenants of the CURRENT PAGE only) ───────
     Loaded lazily and cached per tenant. Used only to flag the old-room /
     new-room rows of a transferred tenant; billing itself comes from the
     backend. A failed lookup just means no flag is shown. */
  useEffect(() => {
    let cancelled = false;

    const ids = Array.from(
      new Set(
        tenantRows
          .filter(r => r.tenantId != null && !r.informational)
          .map(r => Number(r.tenantId))
      )
    );
    if (ids.length === 0) return;

    const load = (id: number): Promise<any[]> => {
      let p = transferCacheRef.current.get(id);
      if (!p) {
        p = getTenantTransferHistory(id)
          .then(list =>
            (list ?? []).filter(
              (tr: any) => String(tr.status ?? "COMPLETED").toUpperCase() === "COMPLETED"
            )
          )
          .catch(() => []);
        transferCacheRef.current.set(id, p);
      }
      return p;
    };

    runPool(ids, 4, async id => {
      const list = await load(id);
      if (cancelled) return;
      setTransferMap(prev => (prev[id] ? prev : { ...prev, [id]: list }));
    });

    return () => { cancelled = true; };
  }, [tenantRows]);

  /* ─── ADD READING ───────────────────────────────────────── */
  const { handleFileUpload, handleDownloadExcel } = useEBReadingFileActions({
    filteredRooms,
    exportRooms: filterRooms,
    isRoomMode,
    formFlatId,
    selectedRoomId,
    month: selMonth,
    year: selYear,
    getRateForRoom,
    defaultRate: manualRate,
    onUploadComplete: () => { setUploadOpen(false); reload(); },
  });

  const handleAdd = async () => {
    if (isSaving) return;

    if (canPickBranch && !formBranchId) {
      toast.error("Select a branch first");
      return;
    }

    setIsSaving(true);
    try {
      const branchIdNum = formBranchId ? Number(formBranchId) : undefined;

      if (isFlatMode && (!formFlatId || formFlatId === "all")) {
        toast.error("Select a flat first");
        return;
      }

      if (formFlatId && formFlatId !== "all") {
        if (roomsInFormFlat.length === 0) {
          toast.error("No rooms found in this flat");
          return;
        }
        if (flatSharedCurr === "") {
          toast.error("Enter the current reading for the flat's shared meter");
          return;
        }

        const prev = Number(flatSharedPrev);
        const curr = Number(flatSharedCurr);
        if (curr < prev) {
          toast.error("Current reading cannot be less than previous");
          return;
        }

        const rate = typeof manualRate === "number" ? manualRate : 13;

        let anyAcError = false;
        for (const room of roomsInFormFlat) {
          const isAc = room.hostelType === "AC";
          const acRow = flatAcRows.find(r => r.roomId === room.id);
          const acPrev = isAc ? Number(acRow?.acPreviousReading ?? 0) : 0;
          const acCurr = isAc && acRow?.acCurrentReading ? Number(acRow.acCurrentReading) : acPrev;

          if (isAc && acCurr < acPrev) {
            toast.error(`Invalid AC reading for Room ${room.roomNumber}`);
            anyAcError = true;
            continue;
          }

          await addEBReading({
            flatId: Number(formFlatId),
            roomId: Number(room.id),
            branchId: branchIdNum,
            month: selMonth, year: selYear,
            previousReading: prev, currentReading: curr,
            acPreviousReading: acPrev, acCurrentReading: acCurr,
            ebRate: rate, isCheckout: false,
          } as any);
        }
        if (!anyAcError) toast.success("Flat readings saved");
      } else {
        if (!formRoomId || !formCurrReading) { toast.error("Fill room data"); return; }
        if (!formPrevReading) { toast.error("Previous reading is missing"); return; }
        const prev   = Number(formPrevReading);
        const curr   = Number(formCurrReading);
        const acPrev = isRoomAc(formRoomId) ? Number(formAcPrev) : 0;
        const acCurr = isRoomAc(formRoomId) ? Number(formAcCurr) : 0;
        if (curr < prev) { toast.error("Current reading cannot be less than previous"); return; }
        await addEBReading({
          roomId: Number(formRoomId),
          branchId: branchIdNum,
          month: selMonth, year: selYear,
          previousReading: prev, currentReading: curr,
          acPreviousReading: acPrev, acCurrentReading: acCurr,
          ebRate: getRateForRoom(formRoomId), isCheckout: false,
        } as any);
        toast.success("Room reading saved");
      }
      setAddOpen(false);
      resetAddDialog();
      reload();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save readings");
    } finally {
      setIsSaving(false);
    }
  };

  /* ─── EXCEL UPLOAD ──────────────────────────────────────── */
  const handleDelete = async (id: string, flatId?: number, roomId?: number) => {
    try {
      if (flatId) {
        await deleteEBReadingsByFlat(flatId, selMonth, selYear);
        toast.success("Flat readings deleted for selected month");
      } else if (roomId) {
        await deleteEBReadingsByRoom(roomId, selMonth, selYear);
        toast.success("Room readings deleted for selected month");
      } else {
        await deleteEBReading(id);
        toast.success("Reading deleted");
      }
      reload();
    } catch {
      toast.error("Failed to delete readings");
    }
  };

  const handleDeleteReadingClick = (row: any) => {
    if (row.informational) {
      askConfirm(
        "Remove this checkout record?",
        () => handleDelete(String(row.id)),
        {
          description:
            "This only removes the record of the daily tenant's checkout. No bill is affected.",
          confirmLabel: "Remove",
          danger: true,
        }
      );
      return;
    }

    const monthLabel = new Date(selYear, selMonth - 1, 1).toLocaleString("en-US", {
      month: "long",
      year: "numeric",
    });

    askConfirm(
      "Delete this EB reading?",
      () => {
        handleDelete(
          String(row.id),
          row.flatId ? Number(row.flatId) : undefined,
          row.roomId ? Number(row.roomId) : undefined
        );
      },
      {
        description: `This deletes the ${row.flatId ? "flat" : "room"}'s readings for ${monthLabel} only. This action cannot be undone.`,
        confirmLabel: "Delete",
        danger: true,
      }
    );
  };

  /* ─── WHATSAPP ──────────────────────────────────────────── */
  const handleSendWhatsApp = async (roomId: string) => {
    try {
      const roomNumber = roomMap[roomId];
      if (!roomNumber) { toast.error("Room not found"); return; }
      try {
        await sendEBBillWhatsApp(roomNumber);
        toast.success("WhatsApp sent successfully");
      } catch (backendError: any) {
        const msg = backendError?.response?.data?.error || backendError.message || "";
        toast.error(msg.includes("Channel not found")
          ? "Failed to send WhatsApp. Ensure the recipient has joined the Twilio sandbox."
          : "Failed to send WhatsApp: " + msg);
      }
    } catch {
      toast.error("Unexpected error while sending WhatsApp");
    }
  };

  /* ─── DOWNLOAD EXCEL ────────────────────────────────────── */
  const { filteredTenantRows, tenantTotals, getTransferNote } = useEBReadingDisplayRows({
    tenantRows,
    selectedBranch,
    selectedFlatId,
    rooms,
    selectedRoomId,
    roomMap,
    tenantById,
    transferMap,
  });

  const selectedRoomObj = useMemo(
    () => rooms.find(r => String(r.id) === String(formRoomId)),
    [rooms, formRoomId]
  );

  const resetAddDialog = () => {
    setFormFlatId("all"); setFormRoomId("");
    setFormBranchId("");
    setFormPrevReading(""); setFormCurrReading("");
    setFormAcPrev(""); setFormAcCurr("");
    setFlatSharedPrev(""); setFlatSharedCurr(""); setFlatAcRows([]);
    setManualMode(false);
    setManualRate(13); setRoomManualRates({});
  };

  const openAddDialog = () => {
    setFormBranchId(
      role === "WARDEN" && branchId != null
        ? String(branchId)
        : selectedBranch !== "all" ? selectedBranch : ""
    );
    if (selectedFlatId !== "all") setFormFlatId(selectedFlatId);
    setAddOpen(true);
  };

  const handleBranchFilterChange = (val: string) => {
    setSelectedBranch(val);
    setSelectedFlatId("all");
    setSelectedRoomId("all");
  };

  const handleFlatFilterChange = (val: string) => {
    setSelectedFlatId(val);
    setSelectedRoomId("all");
  };

  useEffect(() => {
    setCurrentPage(0);
  }, [selectedBranch, selectedFlatId, selectedRoomId, selMonth, selYear]);

  useEffect(() => {
    if (currentPage > totalPages - 1) setCurrentPage(totalPages - 1);
  }, [currentPage, totalPages]);

  const pageStart = billUnits.length === 0 ? 0 : currentPage * UNITS_PER_PAGE + 1;
  const pageEnd   = Math.min((currentPage + 1) * UNITS_PER_PAGE, billUnits.length);
  const unitLabel = isFlatMode ? "flats" : "rooms";
  const rangeFrom = pageUnits[0]?.sortKey;
  const rangeTo   = pageUnits[pageUnits.length - 1]?.sortKey;

  const getPageNumbers = (current: number, total: number): (number | "...")[] => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | "...")[] = [1];
    if (current > 3) pages.push("...");
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current < total - 2) pages.push("...");
    pages.push(total);
    return pages;
  };

  const pageNumbers = useMemo(
    () => getPageNumbers(currentPage + 1, totalPages),
    [currentPage, totalPages]
  );

  /* ══════════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════════ */
  if (propertyTypeLoading) {
    return (
      <div role="status" className="flex items-center justify-center py-24 text-sm text-slate-500">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-full w-full min-w-0 bg-[#fcfcfc] text-gray-900 font-sans pb-10">

      <div className="eb-wrap">
        <div className="eb-layout">
          <div>
            <div className="eb-panel">
              <div className="eb-panel-header">
                <h1 className="eb-panel-title">EB Readings List</h1>
                <EBReadingsActions
                  hasAccess={hasAccess}
                  isFlatMode={isFlatMode}
                  onExport={handleDownloadExcel}
                  onAdd={openAddDialog}
                  onUpload={() => setUploadOpen(true)}
                />
              </div>

              {/* Filters: Branch → Flat → Room → Month */}
              <EBReadingFilters
                hasAccess={hasAccess}
                canPickBranch={canPickBranch}
                branches={branches}
                selectedBranch={selectedBranch}
                onBranchChange={handleBranchFilterChange}
                isRoomMode={isRoomMode}
                flats={filterFlats}
                selectedFlatId={selectedFlatId}
                onFlatChange={handleFlatFilterChange}
                selectedRoomId={selectedRoomId}
                onRoomChange={setSelectedRoomId}
                rooms={filterRooms}
                selectedMonth={selMonth}
                selectedYear={selYear}
                monthYearOptions={monthYearOptions}
                onMonthYearChange={(month, year) => { setSelMonth(month); setSelYear(year); }}
                onClear={() => {
                  setSelectedBranch(defaultBranch);
                  setSelectedFlatId("all");
                  setSelectedRoomId("all");
                  setSelMonth(now.getMonth() + 1);
                  setSelYear(now.getFullYear());
                }}
              />

              <EBReadingsTable
                rows={filteredTenantRows}
                roomMap={roomMap}
                tenantTotals={tenantTotals}
                getTransferNote={getTransferNote}
                hasAccess={hasAccess}
                billsLoading={billsLoading}
                onSendBill={handleSendWhatsApp}
                onDeleteReading={handleDeleteReadingClick}
                unitLabel={unitLabel}
                pageStart={pageStart}
                pageEnd={pageEnd}
                totalUnits={billUnits.length}
                rangeFrom={rangeFrom}
                rangeTo={rangeTo}
                currentPage={currentPage}
                totalPages={totalPages}
                pageNumbers={pageNumbers}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        </div>

        {hasAccess && (
          <EBReadingAddDialog
            open={addOpen}
            onOpenChange={(open) => { setAddOpen(open); if (!open) resetAddDialog(); }}
            onSave={handleAdd}
            saving={isSaving}
            isFlatMode={isFlatMode}
            isRoomMode={isRoomMode}
            canPickBranch={canPickBranch}
            branches={branches}
            branchId={formBranchId}
            onBranchChange={(value) => { setFormBranchId(value); setFormFlatId("all"); setFormRoomId(""); }}
            flatId={formFlatId}
            onFlatChange={setFormFlatId}
            flatOptions={dialogFlatOptions}
            flatCount={dialogFlats.length}
            roomId={formRoomId}
            onRoomChange={setFormRoomId}
            roomOptions={dialogRoomOptions}
            standaloneRoomCount={dialogStandaloneRooms.length}
            roomsInFlat={roomsInFormFlat}
            sharedPrevious={flatSharedPrev}
            sharedCurrent={flatSharedCurr}
            onSharedCurrentChange={setFlatSharedCurr}
            flatAcRows={flatAcRows}
            onFlatAcRowChange={handleFlatAcRowChange}
            previousReading={formPrevReading}
            currentReading={formCurrReading}
            onCurrentReadingChange={setFormCurrReading}
            acPreviousReading={formAcPrev}
            acCurrentReading={formAcCurr}
            onAcCurrentReadingChange={setFormAcCurr}
            selectedRoom={selectedRoomObj}
            manualMode={manualMode}
            onManualModeChange={setManualMode}
            roomManualRates={roomManualRates}
            onRoomManualRatesChange={setRoomManualRates}
            manualRate={manualRate}
            onManualRateChange={setManualRate}
          />
        )}
      </div>

      <EBReadingDialogs
        billOpen={billOpen}
        onBillOpenChange={setBillOpen}
        billRoom={billRoom}
        tenantBills={tenantBills}
        uploadOpen={uploadOpen}
        onUploadOpenChange={setUploadOpen}
        isFlatMode={isFlatMode}
        isRoomMode={isRoomMode}
        onFileUpload={handleFileUpload}
        confirmState={confirmState}
        onConfirmClose={() => setConfirmState(null)}
      />

    </div>
  );
};

export default EBReadingsPage;
