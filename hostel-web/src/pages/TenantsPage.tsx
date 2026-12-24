import TenantPageToolbar from "@/components/tenants/TenantPageToolbar";
import { useEffect, useMemo, useState, useRef, useCallback, useReducer } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  addTenant, updateTenant, deleteTenant,
  importTenantsExcel, checkImportDuplicates, getUserRole, getBranchId,
  checkFraud, markAbsconded, resolveAbsconded,
  getPendingTenants, approveAndAllocateTenant,
  cancelCheckoutNotice, fetchTenantsInNoticePeriod,
  transferTenantRoomBed, getTenantTransferHistory,
  exportTenantsExcel,
} from "@/lib/store";
import {
  Room, Bed, Tenant, Branch, FraudCheckResponse,
  TenantTransferRequest, TenantTransferResponse, TenantStay,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { usePropertyType } from "@/lib/propertyType";
import {
  ApproveFormState,
  computeDailyTotal,
  EMPTY_APPROVE_FORM,
  EMPTY_FORM,
  EMPTY_TRANSFER_FORM,
  fetchAllPages,
  fetchAndNormalizeBranches,
  fetchBedsFresh,
  fetchRoomsFresh,
  fetchTenantsPage,
  FormState,
  formReducer,
  getApiOrigin,
  getBranchDisplayName,
  getBranchRawId,
  getPageNumbers,
  getRoomUnitId,
  getRoomUnitName,
  getTodayISO,
  isBedOccupied,
  isValidPhone,
  limitRef,
  MAX_FILE_SIZE,
  PAGE_SIZE,
  PHONE_LENGTH,
  REF_DATA_CACHE_MS,
  roomFreeBeds,
  TransferFormState,
} from "@/components/tenants/tenantHelpers";
import TenantFilters from "@/components/tenants/TenantFilters";
import TenantOverlayDialogs from "@/components/tenants/TenantOverlayDialogs";
import TenantStatusTables from "@/components/tenants/TenantStatusTables";
import TenantListTable from "@/components/tenants/TenantListTable";
import "@/components/tenants/tenant-page.css";
/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   PAGE COMPONENT
   â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
const TenantsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const role     = getUserRole()?.toUpperCase();
  const branchId = getBranchId();
  const isWarden = role === "WARDEN";

  /* Business Model property type (ROOM / FLAT / null = not configured).
     ROOM property: an AC room behaves exactly like a non-AC room â€” only the
     normal "Current EB Reading" (joinReading) is shown/sent, never an AC join reading.
     FLAT property: unchanged (AC rooms still show / send the AC join reading). */
  const { propertyType } = usePropertyType();
  const showAcReadings = propertyType !== "ROOM";

  const [rooms,    setRooms]    = useState<Room[]>([]);
  const allRoomsRef = useRef<Room[]>([]);

  /* Beds are loaded per room, on demand (see ensureBeds). `beds` holds the beds of
     every room fetched so far; allBedsRef mirrors it for the non-reactive lookups. */
  const [beds,     setBeds]     = useState<Bed[]>([]);
  const allBedsRef = useRef<Bed[]>([]);
  const loadedBedRooms = useRef<Set<number>>(new Set());
  const bedsInFlight   = useRef<Map<number, Promise<void>>>(new Map());
  const [bedsLoadingCount, setBedsLoadingCount] = useState(0);
  const bedsLoading = bedsLoadingCount > 0;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [wardenBranchName, setWardenBranchName] = useState("");

  const refDataFetchedAt = useRef<number>(0);
  /* De-duplicates concurrent non-forced reference-data loads (e.g. the
     initial background load + a dialog opening a moment later). */
  const refInFlight = useRef<Promise<void> | null>(null);

  const formBranches = useMemo(() => {
    if (!isWarden) return branches;
    const own = branches.find((b) => Number(getBranchRawId(b)) === Number(branchId));
    return own ? [own] : [];
  }, [branches, isWarden, branchId]);

  const [tenants,       setTenants]       = useState<Tenant[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page,    setPage]    = useState(0);

  const [search,         setSearch]         = useState("");
  const [selectedBranch, setSelectedBranch] = useState<string>(
    isWarden ? String(branchId ?? "all") : "all"
  );
  const selectedBranchRef = useRef(selectedBranch);
  useEffect(() => { selectedBranchRef.current = selectedBranch; }, [selectedBranch]);

  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const selectedStatusRef = useRef(selectedStatus);
  useEffect(() => { selectedStatusRef.current = selectedStatus; }, [selectedStatus]);

  const [selectedRoom, setSelectedRoom] = useState<string>("all");
  const selectedRoomRef = useRef(selectedRoom);
  useEffect(() => { selectedRoomRef.current = selectedRoom; }, [selectedRoom]);

  /* Sort order: "room" = Room Wise (default), "nameAsc" = Name Aâ€“Z, "nameDesc" = Name Zâ€“A. */
  const [selectedSort, setSelectedSort] = useState<string>("room");
  const selectedSortRef = useRef(selectedSort);
  useEffect(() => { selectedSortRef.current = selectedSort; }, [selectedSort]);

  const [addOpen,    setAddOpen]    = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [viewOpen,   setViewOpen]   = useState(false);
  const [editTenant, setEditTenant] = useState<Tenant | null>(null);
  const [viewTenant, setViewTenant] = useState<Tenant | null>(null);

  const [liveFraud,      setLiveFraud]      = useState<FraudCheckResponse | null>(null);
  const [addResultFraud, setAddResultFraud] = useState<FraudCheckResponse | null>(null);

  const [abscondOpen,   setAbscondOpen]   = useState(false);
  const [abscondTarget, setAbscondTarget] = useState<Tenant | null>(null);
  const [abscondReason, setAbscondReason] = useState("");

  /* Change an ABSCONDED tenant to Active (returned) or Checked Out. */
  const [resolveOpen,   setResolveOpen]   = useState(false);
  const [resolveTarget, setResolveTarget] = useState<Tenant | null>(null);
  const [resolveStatus, setResolveStatus] = useState<"ACTIVE" | "CHECKED_OUT" | "">("");
  const [resolveNote,   setResolveNote]   = useState("");
  const [resolving,     setResolving]     = useState(false);

  const [excelFile, setExcelFile] = useState<File | null>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const autoImportOnSelectRef = useRef(false);

  /* Excel import: when the sheet contains tenants that are already saved
     (matched by phone), ask Yes / No before importing.
       Yes -> existing tenants are updated AND new ones are added.
       No  -> only the new tenants are added; existing ones are left untouched. */
  const [importDupOpen, setImportDupOpen] = useState(false);
  const [importDupFile, setImportDupFile] = useState<File | null>(null);
  const [importDupList, setImportDupList] = useState<string[]>([]);
  const [importChecking, setImportChecking] = useState(false);

  /* True while the tenant-list .xlsx is being generated/downloaded. */
  const [exporting, setExporting] = useState(false);

  const [form, dispatch] = useReducer(
    formReducer,
    EMPTY_FORM,
    (init) => ({ ...init, checkInDate: getTodayISO() })
  );

  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const clearFormError = useCallback((field: keyof FormState) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const [pendingTenants, setPendingTenants] = useState<Tenant[]>([]);
  const [approveOpen,    setApproveOpen]    = useState(false);
  const [approveTarget,  setApproveTarget]  = useState<Tenant | null>(null);
  const [approveForm,    setApproveForm]    = useState<ApproveFormState>(EMPTY_APPROVE_FORM);

  const [transferOpen,       setTransferOpen]       = useState(false);
  const [transferTarget,     setTransferTarget]     = useState<Tenant | null>(null);
  const [transferForm,       setTransferForm]       = useState<TransferFormState>(EMPTY_TRANSFER_FORM);
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferErrors,     setTransferErrors]     = useState<Record<string, string>>({});
  // Search text for the "New Room" dropdown in the Transfer dialog.
  const [transferRoomSearch, setTransferRoomSearch] = useState("");

  const [historyOpen,   setHistoryOpen]   = useState(false);
  const [historyTarget, setHistoryTarget] = useState<Tenant | null>(null);
  const [historyList,   setHistoryList]   = useState<TenantTransferResponse[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadPendingTenants = useCallback(async () => {
    try {
      const list = await getPendingTenants();
      setPendingTenants(Array.isArray(list) ? list : []);
    } catch {
      // non-critical â€” the pending list simply won't refresh this cycle
    }
  }, []);

  const [noticeTenants,       setNoticeTenants]       = useState<Tenant[]>([]);
  const [noticeTotalElements, setNoticeTotalElements] = useState(0);
  const [noticeLoading,       setNoticeLoading]       = useState(false);

  const loadNoticeTenants = useCallback(async () => {
    setNoticeLoading(true);
    try {
      const unitParam = isWarden ? String(branchId ?? "") : selectedBranchRef.current;
      const { content, totalElements } = await fetchTenantsInNoticePeriod(0, 10, unitParam);
      setNoticeTenants(Array.isArray(content) ? content : []);
      setNoticeTotalElements(totalElements ?? 0);
    } catch {
      // non-critical â€” the notice-period list simply won't refresh this cycle
    } finally {
      setNoticeLoading(false);
    }
  }, [isWarden, branchId]);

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

  /* â”€â”€ Live fraud check â”€â”€ */
  const fraudDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!addOpen) return;
    if (!form.phone && !form.idProofNumber) { setLiveFraud(null); return; }
    if (fraudDebounce.current) clearTimeout(fraudDebounce.current);
    fraudDebounce.current = setTimeout(async () => {
      try {
        const result = await checkFraud(form.phone || undefined, form.idProofNumber || undefined);
        setLiveFraud(result.fraud ? result : null);
      } catch { /* non-critical */ }
    }, 600);
    return () => { if (fraudDebounce.current) clearTimeout(fraudDebounce.current); };
  }, [form.phone, form.idProofNumber, addOpen]);

  /* Pre-select branch (and the filtered room) when the Check-In dialog opens.
     The bed is NOT picked here any more â€” the beds of the room are loaded on
     demand, and the effect further below picks the first free one when they arrive. */
  useEffect(() => {
    if (!addOpen) return;
    if (form.branchId) return; // already set â€” don't clobber a manual pick on reopen

    let targetBranchId: number | null = null;
    if (isWarden && branchId != null) {
      targetBranchId = Number(branchId);
    } else if (!isWarden && selectedBranch && selectedBranch !== "all") {
      targetBranchId = Number(selectedBranch);
    }
    if (targetBranchId == null) return;

    dispatch({ type: "set", field: "branchId", value: targetBranchId });

    if (selectedRoom && selectedRoom !== "all") {
      const filteredRoom = allRoomsRef.current.find((r) => Number(r.id) === Number(selectedRoom));
      if (filteredRoom && Number(getRoomUnitId(filteredRoom)) === targetBranchId) {
        dispatch({ type: "set", field: "roomId", value: Number(selectedRoom) });
      }
    }
  }, [addOpen, isWarden, branchId, selectedBranch, selectedRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  /* â”€â”€ Refresh reference data (rooms + branches) â”€â”€
     PERFORMANCE: rooms and branches are fetched in parallel and concurrent
     non-forced calls share one in-flight request. A forced call (after add /
     edit / transfer) always starts a fresh fetch so it never returns stale data.
     Beds are NOT fetched here â€” see ensureBeds. */
  const refreshReferenceData = useCallback((force = false): Promise<void> => {
    if (!force && Date.now() - refDataFetchedAt.current < REF_DATA_CACHE_MS) return Promise.resolve();
    if (!force && refInFlight.current) return refInFlight.current;

    const run = (async () => {
      try {
        const scopeUnitId = isWarden
          ? Number(branchId)
          : (selectedBranchRef.current !== "all" ? Number(selectedBranchRef.current) : undefined);

        const [allRooms, allBranches] = await Promise.all([
          fetchAllPages<Room>((pg, size) => limitRef(() => fetchRoomsFresh(pg, size, force, scopeUnitId))),
          fetchAndNormalizeBranches(),
        ]);

        allRoomsRef.current = allRooms;

        const filteredRooms = isWarden
          ? allRooms.filter((r) => Number(getRoomUnitId(r)) === Number(branchId))
          : allRooms;

        setRooms(filteredRooms);
        setBranches(allBranches);

        if (isWarden) {
          const matchedBranch = allBranches.find(
            (b) => Number(getBranchRawId(b)) === Number(branchId)
          );
          let resolvedName = getBranchDisplayName(matchedBranch);
          if (!resolvedName && filteredRooms.length > 0) {
            resolvedName = getRoomUnitName(filteredRooms[0]);
          }
          setWardenBranchName(resolvedName || `Branch ${branchId}`);
        }

        refDataFetchedAt.current = Date.now();
      } catch { /* non-critical */ }
      finally {
        if (refInFlight.current === run) refInFlight.current = null;
      }
    })();

    if (!force) refInFlight.current = run;
    return run;
  }, [isWarden, branchId]);

  /* â”€â”€ Beds of ONE room, fetched on demand â”€â”€
     GET /beds?roomId=.. returns only that room's beds, so opening a dialog costs
     a request or two instead of ~25. Results are cached per room; `force`
     re-fetches. Concurrent non-forced calls for a room share one request. */
  const ensureBeds = useCallback((roomId: number | "" | null | undefined, force = false): Promise<void> => {
    const id = Number(roomId);
    if (!id || isNaN(id)) return Promise.resolve();
    if (!force && loadedBedRooms.current.has(id)) return Promise.resolve();
    const existing = bedsInFlight.current.get(id);
    if (!force && existing) return existing;

    setBedsLoadingCount((c) => c + 1);
    const run: Promise<void> = (async () => {
      try {
        const list = await fetchAllPages<Bed>((pg, size) =>
          limitRef(() => fetchBedsFresh(pg, size, force, undefined, id))
        );
        allBedsRef.current = [...allBedsRef.current.filter((b) => Number(b.roomId) !== id), ...list];
        setBeds((prev) => [...prev.filter((b) => Number(b.roomId) !== id), ...list]);
        loadedBedRooms.current.add(id);
      } catch { /* non-critical */ }
      finally {
        setBedsLoadingCount((c) => Math.max(c - 1, 0));
        if (bedsInFlight.current.get(id) === run) bedsInFlight.current.delete(id);
      }
    })();
    bedsInFlight.current.set(id, run);
    return run;
  }, []);

  /* After add / edit / transfer / delete: refresh rooms (their free-bed counts)
     and re-fetch the beds of every room already loaded, so nothing is stale. */
  const reloadBeds = useCallback(async () => {
    await refreshReferenceData(true);
    const ids = [...loadedBedRooms.current];
    await Promise.all(ids.map((id) => ensureBeds(id, true)));
  }, [refreshReferenceData, ensureBeds]);

  const loadTenants = useCallback(async (
    branch?: string,
    pg?: number,
    searchTerm?: string,
    status?: string,
    room?: string,
    sort?: string
  ) => {
    setLoading(true);
    try {
      const activeBranch = branch ?? selectedBranchRef.current;
      const activePage   = pg ?? page;
      const activeSearch = searchTerm ?? search;
      const activeStatus = status ?? selectedStatusRef.current;
      const activeRoom   = room ?? selectedRoomRef.current;
      const activeSort   = sort ?? selectedSortRef.current;
      const { content, totalElements: total } =
        await fetchTenantsPage(activePage, PAGE_SIZE, activeBranch, activeSearch, activeStatus, activeRoom, activeSort);
      setTenants(content);
      setTotalElements(total);
    } catch {
      toast.error("Failed to load tenants");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search]);

  const loadTenantsRef = useRef(loadTenants);
  useEffect(() => { loadTenantsRef.current = loadTenants; }, [loadTenants]);

  const loadNoticeTenantsRef = useRef(loadNoticeTenants);
  useEffect(() => { loadNoticeTenantsRef.current = loadNoticeTenants; }, [loadNoticeTenants]);

  /* â”€â”€ Initial load â”€â”€
     PERFORMANCE: the tenants table is the only request needed to paint the page,
     so it goes out first, on its own. Pending approvals, the notice-period list
     and the rooms/branches lookups start as soon as it has answered, so they no
     longer compete with it for the browser's 6 connections and the backend's
     database connections. Beds are not loaded at all until a dialog needs them. */
  const refLoaded = useRef(false);
  useEffect(() => {
    if (refLoaded.current) return;
    refLoaded.current = true;
    loadTenants(isWarden ? String(branchId) : "all", 0).finally(() => {
      loadPendingTenants();
      loadNoticeTenants();
      refreshReferenceData(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Rooms are re-fetched whenever a dialog that picks a room opens, and the
  // per-room bed cache is dropped so occupancy is fresh when the dialog opens.
  useEffect(() => {
    if (addOpen || editOpen || approveOpen || transferOpen) {
      loadedBedRooms.current.clear();
      refreshReferenceData(transferOpen);
    }
  }, [addOpen, editOpen, approveOpen, transferOpen, refreshReferenceData]);

  /* Load the beds of whichever room the open dialog is working with. */
  useEffect(() => {
    if ((addOpen || editOpen) && form.roomId) ensureBeds(form.roomId);
  }, [addOpen, editOpen, form.roomId, ensureBeds]);

  useEffect(() => {
    if (approveOpen && approveForm.roomId) ensureBeds(approveForm.roomId);
  }, [approveOpen, approveForm.roomId, ensureBeds]);

  useEffect(() => {
    if (!transferOpen) return;
    if (transferTarget?.roomId) ensureBeds(transferTarget.roomId); // for "Current Bed"
    if (transferForm.roomId)    ensureBeds(transferForm.roomId);
  }, [transferOpen, transferTarget?.roomId, transferForm.roomId, ensureBeds]);

  /* Check-In dialog: once the beds of the chosen room are in, pick the first free
     one if the user hasn't chosen a bed yet. */
  useEffect(() => {
    if (!addOpen || !form.roomId || form.bedId) return;
    const free = beds.find(
      (b) => Number(b.roomId) === Number(form.roomId) && !isBedOccupied(b)
    );
    if (free) dispatch({ type: "set", field: "bedId", value: free.id });
  }, [addOpen, form.roomId, form.bedId, beds]);

  const prevSelectedBranch = useRef(selectedBranch);
  useEffect(() => {
    if (prevSelectedBranch.current === selectedBranch) return;
    prevSelectedBranch.current = selectedBranch;
    setSelectedRoom("all");
    prevSelectedRoom.current = "all";
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, undefined, "all");
    loadNoticeTenants();
  }, [selectedBranch]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevSelectedStatus = useRef(selectedStatus);
  useEffect(() => {
    if (prevSelectedStatus.current === selectedStatus) return;
    prevSelectedStatus.current = selectedStatus;
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, selectedStatus);
  }, [selectedStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevSelectedRoom = useRef(selectedRoom);
  useEffect(() => {
    if (prevSelectedRoom.current === selectedRoom) return;
    prevSelectedRoom.current = selectedRoom;
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, selectedStatus, selectedRoom);
  }, [selectedRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Sort order changed (Room Wise / Name Aâ€“Z / Name Zâ€“A) â†’ back to page 1 and reload. */
  const prevSelectedSort = useRef(selectedSort);
  useEffect(() => {
    if (prevSelectedSort.current === selectedSort) return;
    prevSelectedSort.current = selectedSort;
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, selectedStatus, selectedRoom, selectedSort);
  }, [selectedSort]); // eslint-disable-line react-hooks/exhaustive-deps

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevSearch = useRef(search);
  useEffect(() => {
    if (prevSearch.current === search) return;
    prevSearch.current = search;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      setPage(0);
      loadTenants(selectedBranchRef.current, 0, search);
    }, 400);
    return () => { if (searchDebounce.current) clearTimeout(searchDebounce.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  /* â”€â”€ INCOMING NAVIGATION STATE â”€â”€ */
  useEffect(() => {
    const navState = location.state as
      { unitId?: number | string; roomId?: number | string; openAddTenant?: boolean } | null;
    if (!navState?.openAddTenant) return;

    if (!isWarden) {
      if (navState.unitId != null) {
        dispatch({ type: "set", field: "branchId", value: Number(navState.unitId) });
      }
      if (navState.roomId != null) {
        dispatch({ type: "set", field: "roomId", value: Number(navState.roomId) });
      }
    }
    setAddOpen(true);

    window.history.replaceState({}, document.title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, isWarden]);

  const roomNo = useCallback((id?: number | null) =>
    allRoomsRef.current.find((r) => Number(r.id) === Number(id))?.roomNumber ?? "-",
  []);

  const bedNo = useCallback((id?: number | null) =>
    allBedsRef.current.find((b) => Number(b.id) === Number(id))?.bedNumber ?? "-",
  []);

  const branchName = useCallback((rId?: number | null): string => {
    if (rId == null) return "-";
    const room = allRoomsRef.current.find((r) => Number(r.id) === Number(rId));
    if (!room) return "-";

    const fromNested = getRoomUnitName(room);
    if (fromNested) return fromNested;

    const unitId = getRoomUnitId(room);
    if (!isNaN(unitId)) {
      const branch = branches.find((b) => Number(getBranchRawId(b)) === unitId);
      const fromBranch = getBranchDisplayName(branch);
      if (fromBranch) return fromBranch;
    }

    return "-";
  }, [branches]);

  const roomFilterOptions = useMemo(() => {
    const scoped = selectedBranch === "all"
      ? rooms
      : rooms.filter((r) => Number(getRoomUnitId(r)) === Number(selectedBranch));
    return [...scoped].sort((a, b) =>
      a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })
    );
  }, [rooms, selectedBranch]);

  /* Does this room still have a free bed? Uses the room's own free count first
     (no beds needed), then falls back to whatever beds are loaded. */
  const roomHasFreeBed = useCallback((room: Room): boolean => {
    const free = roomFreeBeds(room);
    if (free != null) return free > 0;
    const roomBeds = beds.filter((b) => Number(b.roomId) === Number(room.id));
    if (roomBeds.length === 0) return true;
    return roomBeds.some((b) => !isBedOccupied(b));
  }, [beds]);

  /* â”€â”€ Rooms offered in the Transfer dialog's "New Room" dropdown â”€â”€
     â€¢ same branch as the tenant's current room (a transfer moves within a hostel)
     â€¢ only rooms that still have a free bed (the tenant's own room is always kept,
       so they can still move to another bed in it)
     â€¢ sorted 101, 102 â€¦ A1, A2 (natural order)
     â€¢ filtered by the search box typed in the dropdown                     */
  const transferRoomOptions = useMemo(() => {
    if (!transferTarget) return [] as Room[];

    const currentRoom = rooms.find((r) => Number(r.id) === Number(transferTarget.roomId));
    const unitId = currentRoom ? getRoomUnitId(currentRoom) : NaN;

    const inBranch = !isNaN(unitId)
      ? rooms.filter((r) => Number(getRoomUnitId(r)) === unitId)
      : rooms;

    const term = transferRoomSearch.trim().toLowerCase();

    return inBranch
      .filter((r) => Number(r.id) === Number(transferTarget.roomId) || roomHasFreeBed(r))
      .filter((r) => !term || String(r.roomNumber ?? "").toLowerCase().includes(term))
      .sort((a, b) =>
        String(a.roomNumber ?? "").localeCompare(String(b.roomNumber ?? ""), undefined, { numeric: true })
      );
  }, [rooms, roomHasFreeBed, transferTarget, transferRoomSearch]);

  const extractError = (e: any, fallback: string) => {
    const data = e?.response?.data;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      const combined = data.errors
        .map((err: any) => (typeof err === "string" ? err : err?.message || err?.defaultMessage))
        .filter(Boolean)
        .join("; ");
      if (combined) return combined;
    }
    return data?.message || data?.error || e?.message || fallback;
  };

  const buildFormData = () => {
    const fd = new FormData();
    if (form.name)          fd.append("name", form.name);
    if (form.phone)         fd.append("phone", form.phone);
    if (form.email)         fd.append("email", form.email);
    if (form.idProofType)   fd.append("idProofType", form.idProofType);
    if (form.idProofNumber) fd.append("idProofNumber", form.idProofNumber);

    // roomId/bedId are @NotNull on the backend â€” appended unconditionally
    // (rather than "if truthy") so a caller can never silently omit them.
    // The pre-submit checks in handleAdd/handleEdit are what actually stop
    // the user before we get here; this is the last line of defense.
    fd.append("roomId", String(form.roomId));
    fd.append("bedId",  String(form.bedId));

    // form.tenantStay is guaranteed non-blank here: handleAdd/handleEdit
    // both refuse to call buildFormData() until a stay type is chosen.
    fd.append("tenantStay", form.tenantStay || "MONTHLY");

    if (form.tenantStay === "DAILY") {
      // Daily stay has no Advance deposit field in the UI â€” always send 0 so a
      // value left over from a prior Monthly entry never leaks through.
      fd.append("advance", "0");
      fd.append("noOfDays",     form.noOfDays     || "0");
      fd.append("amountPerDay", form.amountPerDay || "0");
      // Advance EB Amount (â‚¹) â€” the only EB figure that feeds totalAmount.
      fd.append("ebAmount",     form.ebAmount     || "0");
      // Current EB Reading (meter) â€” stored on the tenant as joinReading.
      fd.append("joinReading",  form.currentReading || "0");
      // ROOM property: AC room == non-AC room, so no AC join reading is sent.
      if (form.acJoinReading && showAcReadings) fd.append("acJoinReading", form.acJoinReading);
    } else {
      fd.append("advance", form.advance || "0");
      fd.append("monthlyRent",      form.monthlyRent      || "0");
      fd.append("registrationFees", form.registrationFees || "0");
      fd.append("joinReading",      form.currentReading   || "0");
      // ROOM property: AC room == non-AC room, so no AC join reading is sent.
      if (form.acJoinReading && showAcReadings) fd.append("acJoinReading", form.acJoinReading);
    }

    // Pending Amount (â‚¹) applies to both stay types; blank is stored as 0.
    fd.append("pendingAmount", form.pendingAmount.trim() || "0");

    if (form.tenantStay === "MONTHLY" && form.rentBillingMode) {
      fd.append("rentBillingMode", form.rentBillingMode);
    }
    if (form.checkInDate)   fd.append("checkInDate", form.checkInDate);
    if (form.idProofDoc)    fd.append("idProofDocument", form.idProofDoc);
    if (form.tenantPhoto)   fd.append("tenantPhoto", form.tenantPhoto);
    return fd;
  };

  const validateForm = (): Partial<Record<keyof FormState, string>> => {
    const errors: Partial<Record<keyof FormState, string>> = {};

    if (!form.name.trim()) errors.name = "Name is required";

    if (!form.phone) {
      errors.phone = "Phone is required";
    } else if (!isValidPhone(form.phone)) {
      errors.phone = `Phone number must be exactly ${PHONE_LENGTH} digits`;
    }

    if (!form.branchId) errors.branchId = "Branch is required";
    if (!form.roomId)   errors.roomId   = "Room is required";
    if (!form.bedId)    errors.bedId    = "Bed is required";

    if (!form.tenantStay) {
      errors.tenantStay = "Tenant stay type is required";
    } else if (form.tenantStay === "DAILY") {
      // Mirrors the backend: noOfDays @Min(1), amountPerDay @Min(0) â€” "0" is a valid rate but not a valid day count.
      if (form.noOfDays === "" || isNaN(Number(form.noOfDays)) || Number(form.noOfDays) < 1) {
        errors.noOfDays = "Number of days is required (minimum 1)";
      }
      if (form.amountPerDay === "" || isNaN(Number(form.amountPerDay)) || Number(form.amountPerDay) < 0) {
        errors.amountPerDay = "Amount per day is required";
      }
    }

    // Mirrors the backend: pendingAmount is a whole number @Min(0). Blank is allowed (-> 0).
    const pending = form.pendingAmount.trim();
    if (pending !== "") {
      if (isNaN(Number(pending)) || Number(pending) < 0) {
        errors.pendingAmount = "Pending amount cannot be negative";
      } else if (!/^\d{1,9}$/.test(pending)) {
        errors.pendingAmount = "Enter a whole number (no decimals)";
      }
    }

    return errors;
  };

const handleAdd = async () => {
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fill in the highlighted required fields");
      return;
    }
    setFormErrors({});
    try {
      const newTenant: Tenant = await addTenant(buildFormData());
      const fraudCheck = (newTenant as any)?.fraudCheck ?? null;
      if (fraudCheck?.fraud) {
        setAddResultFraud(fraudCheck);
        toast.warning("Tenant added â€” but fraud history was detected. Review the alert.");
      } else {
        const hadInlineLogin = !!form.email;

        setAddOpen(false);
        dispatch({ type: "reset" });
        setLiveFraud(null);
        toast.success(
          hadInlineLogin
            ? "Tenant added and login created â€” credentials emailed"
            : "Tenant added"
        );
      }
      setPage(0);
      await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to add tenant"));
    }
  };

  const handleEdit = async () => {
    if (!editTenant) return;
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fill in the highlighted required fields");
      return;
    }
    setFormErrors({});
    try {
      await updateTenant(editTenant.id, buildFormData());
      toast.success(
        form.email
          ? "Tenant updated and login created â€” credentials emailed"
          : "Tenant updated"
      );
      setEditOpen(false);
      dispatch({ type: "reset" });
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Update failed"));
    }
  };

  const handleDeleteTenant = (tenant: Tenant) => {
    askConfirm(
      `Delete tenant "${tenant.name}"?`,
      async () => {
        try {
          await deleteTenant(tenant.id);
          toast.success("Tenant deleted");
          await Promise.all([loadTenantsRef.current(), reloadBeds(), loadPendingTenants()]);
        } catch (e: any) {
          toast.error(extractError(e, "Delete failed"));
        }
      },
      { description: "This action cannot be undone.", confirmLabel: "Delete", danger: true }
    );
  };

  const handleMarkAbsconded = async () => {
    if (!abscondTarget) return;
    try {
      await markAbsconded(abscondTarget.id, abscondReason);
      toast.success(`${abscondTarget.name} marked as absconded`);
      setAbscondOpen(false); setAbscondTarget(null); setAbscondReason("");
      await Promise.all([loadTenantsRef.current(), reloadBeds(), loadNoticeTenantsRef.current()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to mark absconded"));
    }
  };

  /* Absconded -> Active (tenant returned, previous bed must still be free)
     or Absconded -> Checked Out (stay formally closed). */
  const handleResolveAbsconded = async () => {
    if (!resolveTarget) return;
    if (!resolveStatus) { toast.error("Select Active or Checked Out"); return; }
    setResolving(true);
    try {
      await resolveAbsconded(resolveTarget.id, resolveStatus, resolveNote);
      toast.success(
        `${resolveTarget.name} is now ${resolveStatus === "ACTIVE" ? "Active" : "Checked Out"}`
      );
      setResolveOpen(false);
      setResolveTarget(null);
      setResolveStatus("");
      setResolveNote("");
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to change status"));
    } finally {
      setResolving(false);
    }
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    if (!approveForm.roomId || !approveForm.bedId) {
      toast.error("Select a room and bed"); return;
    }
    try {
      await approveAndAllocateTenant(approveTarget.id, {
        roomId: Number(approveForm.roomId),
        bedId: Number(approveForm.bedId),
        advance: approveForm.advance ? Number(approveForm.advance) : 0,
        registrationFees: approveForm.registrationFees ? Number(approveForm.registrationFees) : 0,
        monthlyRent: approveForm.monthlyRent ? Number(approveForm.monthlyRent) : 0,
        joinReading: approveForm.joinReading ? Number(approveForm.joinReading) : 0,
        // ROOM property: AC room == non-AC room, so no AC join reading is sent.
        acJoinReading: showAcReadings && approveForm.acJoinReading ? Number(approveForm.acJoinReading) : undefined,
      });
      toast.success(`${approveTarget.name} approved and checked in`);
      setApproveOpen(false);
      setApproveTarget(null);
      setApproveForm(EMPTY_APPROVE_FORM);
      setPage(0);
      await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds(), loadPendingTenants()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to approve tenant"));
    }
  };

  const openApproveDialog = (t: Tenant) => {
    setApproveTarget(t);
    setApproveForm({
      ...EMPTY_APPROVE_FORM,
      branchId: isWarden && branchId != null ? Number(branchId) : "",
    });
    setApproveOpen(true);
  };

  /* ROOM property â†’ undefined â†’ the AC Join Reading field is never shown. */
  const approveRoomHostelType = showAcReadings
    ? rooms.find((r) => r.id === Number(approveForm.roomId))?.hostelType
    : undefined;

  /* â”€â”€ Room / Bed Transfer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const openTransferDialog = (t: Tenant) => {
    setTransferTarget(t);
    setTransferForm({ ...EMPTY_TRANSFER_FORM, effectiveDate: getTodayISO() });
    setTransferErrors({});
    setTransferRoomSearch("");
    setTransferOpen(true);
  };

  /* ROOM property â†’ undefined â†’ the AC reading fields are never shown or required. */
  const transferRoomHostelType = showAcReadings
    ? rooms.find((r) => r.id === Number(transferForm.roomId))?.hostelType
    : undefined;

  const validateTransferForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!transferForm.roomId) errs.roomId = "Select a new room";
    if (!transferForm.bedId) errs.bedId = "Select a new bed";
    if (transferForm.newRent === "" || Number(transferForm.newRent) < 0) {
      errs.newRent = "Enter a valid rent amount";
    }
    if (!transferForm.effectiveDate) {
      errs.effectiveDate = "Effective date is required";
    } else if (transferTarget?.checkInDate && transferForm.effectiveDate < transferTarget.checkInDate) {
      errs.effectiveDate = "Effective date cannot be before the tenant's check-in date";
    }
    if (
      transferTarget &&
      transferForm.roomId !== "" &&
      transferForm.bedId !== "" &&
      Number(transferForm.roomId) === Number(transferTarget.roomId) &&
      Number(transferForm.bedId) === Number(transferTarget.bedId)
    ) {
      errs.bedId = "Tenant is already in this room/bed";
    }
    if (
      transferForm.roomId !== "" && transferForm.bedId !== "" &&
      isBedOccupied(beds.find((b) => Number(b.id) === Number(transferForm.bedId)))
    ) {
      errs.bedId = "Selected bed is already occupied";
    }
    if (
      transferRoomHostelType === "AC" &&
      transferForm.newRoomJoinReading !== "" &&
      transferForm.newRoomAcJoinReading === ""
    ) {
      errs.newRoomAcJoinReading = "AC join reading is required for an AC room";
    }
    setTransferErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleTransfer = async () => {
    if (!transferTarget) return;
    if (!validateTransferForm()) return;

    const payload: TenantTransferRequest = {
      newRoomId: Number(transferForm.roomId),
      newBedId: Number(transferForm.bedId),
      newRent: Number(transferForm.newRent),
      effectiveDate: transferForm.effectiveDate,
      reason: transferForm.reason || undefined,
      oldRoomFinalReading: transferForm.oldRoomFinalReading ? Number(transferForm.oldRoomFinalReading) : undefined,
      // ROOM property: AC room == non-AC room, so no AC readings are sent.
      oldRoomAcFinalReading: showAcReadings && transferForm.oldRoomAcFinalReading ? Number(transferForm.oldRoomAcFinalReading) : undefined,
      newRoomJoinReading: transferForm.newRoomJoinReading ? Number(transferForm.newRoomJoinReading) : undefined,
      newRoomAcJoinReading: showAcReadings && transferForm.newRoomAcJoinReading ? Number(transferForm.newRoomAcJoinReading) : undefined,
    };

    setTransferSubmitting(true);
    try {
      await transferTenantRoomBed(transferTarget.id, payload);
      const isFuture = transferForm.effectiveDate > getTodayISO();
      toast.success(
        isFuture
          ? `Transfer scheduled for ${transferForm.effectiveDate}`
          : `${transferTarget.name} transferred successfully`
      );
      setTransferOpen(false);
      setTransferTarget(null);
      setTransferForm(EMPTY_TRANSFER_FORM);
      setTransferRoomSearch("");
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to transfer tenant"));
    } finally {
      setTransferSubmitting(false);
    }
  };

  const openHistoryDialog = async (t: Tenant) => {
    setHistoryTarget(t);
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const list = await getTenantTransferHistory(t.id);
      setHistoryList(list);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to load transfer history"));
      setHistoryList([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  /* Excel import.
     - On success the list is reloaded.
     - On failure the list is ALSO reloaded: the backend saves rows one by one, so
       the rows before/after a failing row may already be stored and must show up.
     - The chosen file is ALWAYS forgotten afterwards (finally), so the next click
       on "Import Excel" opens the file chooser again instead of silently
       re-uploading the old file. */
  const performExcelImport = async (file: File, updateExisting = true) => {
    try {
      await importTenantsExcel(file, updateExisting);
      toast.success(
        updateExisting
          ? "Excel imported successfully (existing tenants updated, new tenants added)"
          : "Excel imported successfully (only new tenants added, existing tenants skipped)"
      );
      setPage(0);
      await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds()]);
      window.dispatchEvent(new Event("beds-updated"));
    } catch (e: any) {
      toast.error(extractError(e, "Excel import failed"), { duration: 8000 });
      setPage(0);
      try {
        await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds()]);
        window.dispatchEvent(new Event("beds-updated"));
      } catch { /* the refresh is best-effort */ }
    } finally {
      setExcelFile(null);
      if (excelInputRef.current) excelInputRef.current.value = "";
    }
  };

  /* Looks for tenants of the sheet that are already saved. None -> import straight
     away; some -> show the Yes / No dialog first. */
  const startExcelImport = async (file: File) => {
    setImportChecking(true);
    try {
      const existing = await checkImportDuplicates(file);
      if (existing.length > 0) {
        setImportDupFile(file);
        setImportDupList(existing);
        setImportDupOpen(true);
        return;
      }
    } catch {
      // If the check itself fails, fall through to a normal import; the backend
      // still validates every row.
    } finally {
      setImportChecking(false);
    }
    await performExcelImport(file, true);
  };

  const cancelExcelImport = () => {
    setImportDupOpen(false);
    setImportDupFile(null);
    setImportDupList([]);
    setExcelFile(null);
    if (excelInputRef.current) excelInputRef.current.value = "";
  };

  const confirmExcelImport = async (updateExisting: boolean) => {
    const file = importDupFile;
    setImportDupOpen(false);
    setImportDupFile(null);
    setImportDupList([]);
    if (file) await performExcelImport(file, updateExisting);
  };

  const handleExcelImport = async () => {
    if (!excelFile) {
      autoImportOnSelectRef.current = true;
      excelInputRef.current?.click();
      return;
    }
    await startExcelImport(excelFile);
  };

  /* Downloads the tenant list as .xlsx using the filters currently selected
     on the page (branch, room, status, search, sort). Clear Filters first to
     export every tenant. */
  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const blob = await exportTenantsExcel({
        unitId: selectedBranch,
        roomId: selectedRoom,
        status: selectedStatus,
        search,
        sortDir: selectedSort,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tenants_${getTodayISO()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Tenant list downloaded");
    } catch {
      toast.error("Failed to export tenants");
    } finally {
      setExporting(false);
    }
  };

  const handleCancelNotice = (t: Tenant) => {
    askConfirm(
      `Cancel checkout notice for "${t.name}"?`,
      async () => {
        try {
          await cancelCheckoutNotice(t.id);
          toast.success("Checkout notice cancelled");
          await Promise.all([loadTenantsRef.current(), loadNoticeTenantsRef.current()]);
        } catch (e: any) {
          toast.error(extractError(e, "Failed to cancel checkout notice"));
        }
      },
      {
        description: "The tenant will need to submit a new notice before they can check out.",
        confirmLabel: "Cancel Notice",
        danger: true,
      }
    );
  };

  const goToCheckout = (t: Tenant) => {
    navigate("/checkout", { state: { tenantId: t.id } });
  };

  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));

  const goToPage = (newPage: number) => {
    setPage(newPage);
    loadTenants(selectedBranch, newPage);
  };

  const currentPage1Based = page + 1;
  const pageNumbers = getPageNumbers(currentPage1Based, totalPages);

  const getInitials = (name?: string) => name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

  const statusLabel = (s?: string) => {
    if (!s) return "-";
    if (s === "Checked_Out") return "Checked Out";
    if (s === "PENDING") return "Pending";
    return s;
  };

  const stayLabel = (s?: TenantStay | string | null) => (s === "DAILY" ? "Daily" : "Monthly");

  /* Text colors are the *-700/800 shades so they clear WCAG AA (4.5:1)
     against their pale backgrounds (Lighthouse "color-contrast"). */
  const COLORS = [
    { color: '#6d28d9', bg: '#f3e8ff' },
    { color: '#1d4ed8', bg: '#eff6ff' },
    { color: '#15803d', bg: '#dcfce7' },
    { color: '#9a3412', bg: '#ffedd5' },
    { color: '#be185d', bg: '#fce7f3' },
    { color: '#475569', bg: '#f1f5f9' },
    { color: '#0f766e', bg: '#ccfbf1' },
  ];

  /* â”€â”€ Render â”€â”€ */
  return (
    <div className="min-h-full bg-[#fcfcfc] text-gray-900 font-sans pb-10">


      <div className="tn-wrap">   

        {/* Main Content Header */}
        <TenantPageToolbar excelInputRef={excelInputRef} autoImportOnSelectRef={autoImportOnSelectRef} maxFileSize={MAX_FILE_SIZE} setExcelFile={setExcelFile} onStartExcelImport={startExcelImport} exporting={exporting} onExport={handleExportExcel} importChecking={importChecking} onImport={handleExcelImport} onCheckIn={() => setAddOpen(true)} />

        <TenantStatusTables
          {...{
            pendingTenants, noticeTenants, noticeTotalElements, noticeLoading,
            getApiOrigin, getInitials, openApproveDialog, roomNo, bedNo,
            branchName, goToCheckout, handleCancelNotice,
          }}
        />

        {/* Filters â€” Search | Branch | Room | Status | Sort | Clear Filters (one line) */}
        <TenantFilters
          search={search}
          onSearchChange={setSearch}
          branches={branches}
          selectedBranch={selectedBranch}
          onBranchChange={setSelectedBranch}
          branchLocked={isWarden}
          rooms={roomFilterOptions}
          selectedRoom={selectedRoom}
          onRoomChange={setSelectedRoom}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          selectedSort={selectedSort}
          onSortChange={setSelectedSort}
          onClear={() => {
            setSearch("");
            setSelectedBranch(isWarden ? String(branchId ?? "all") : "all");
            setSelectedStatus("all");
            setSelectedRoom("all");
            prevSelectedSort.current = "room";
            setSelectedSort("room");
            setPage(0);
            loadTenants(isWarden ? String(branchId ?? "all") : "all", 0, "", "all", "all", "room");
          }}
        />

        <TenantListTable
          {...{
            loading, tenants, COLORS, roomNo, bedNo, allRooms: allRoomsRef.current,
            getApiOrigin, getInitials, statusLabel, setViewTenant, setViewOpen,
            setEditTenant, dispatch, getRoomUnitId, setEditOpen, handleDeleteTenant,
            setAbscondTarget, setAbscondOpen, setResolveTarget, setResolveStatus,
            setResolveNote, setResolveOpen, openTransferDialog, openHistoryDialog,
            totalElements, page, pageNumbers, currentPage1Based, totalPages, goToPage,
          }}
        />



      </div>

      <TenantOverlayDialogs {...{ addOpen, setAddOpen, editOpen, setEditOpen, dispatch, setLiveFraud, setAddResultFraud, addResultFraud, form, liveFraud, rooms, beds, formBranches, isWarden, formErrors, setFormErrors, clearFormError, bedsLoading, showAcReadings, handleAdd, editTenant, handleEdit, viewOpen, setViewOpen, viewTenant, allRooms: allRoomsRef.current, branchName, roomNo, bedNo, statusLabel, stayLabel, abscondOpen, setAbscondOpen, abscondTarget, setAbscondTarget, abscondReason, setAbscondReason, handleMarkAbsconded, resolveOpen, setResolveOpen, resolveTarget, setResolveTarget, resolveStatus, setResolveStatus, resolveNote, setResolveNote, resolving, handleResolveAbsconded, approveOpen, setApproveOpen, approveTarget, setApproveTarget, approveForm, setApproveForm, EMPTY_APPROVE_FORM, roomHasFreeBed, approveRoomHostelType, handleApprove, transferOpen, setTransferOpen, transferTarget, setTransferTarget, transferForm, setTransferForm, EMPTY_TRANSFER_FORM, transferErrors, setTransferErrors, transferRoomSearch, setTransferRoomSearch, transferRoomOptions, transferRoomHostelType, transferSubmitting, handleTransfer, historyOpen, setHistoryOpen, historyTarget, setHistoryTarget, historyList, setHistoryList, historyLoading, importDupOpen, importDupList, cancelExcelImport, confirmExcelImport, confirmState, setConfirmState }} />

    </div>
  );
};

export default TenantsPage;