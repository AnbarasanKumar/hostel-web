import RoomsTable from "@/components/rooms/RoomsTable";
import EditRoomDialog from "@/components/rooms/EditRoomDialog";
import AddRoomDialog from "@/components/rooms/AddRoomDialog";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import {
  createRoom,
  editRoom,
  removeRoom,
  getBranches,
  getUserRole,
  getBranchId,
  getFlats,
  createFlat,
} from "@/lib/store";
import { showBedLimitToast, isBedLimitError } from "@/lib/limitError";
import { usePropertyType } from "@/lib/propertyType";
import { Room, HostelType, Branch, Flat } from "@/lib/types";
import { toast } from "sonner";
import {
  Plus,
  Search, RefreshCw,
  ChevronDown, Check,
  Building2,
} from "lucide-react";
import { extractApiError, getPageNumbers, unwrapEntity } from "@/lib/pageUtils";
import {
  BedCountPicker,
  blankRoomEntry,
  buildRoomNumber,
  EMPTY_FLAT_ASSIGNMENT,
  Field,
  FlatAssignmentField,
  FlatAssignmentValue,
  idsMatch,
  pillButtonStyle,
  RoomEntryRow,
  RoomEntryValue,
} from "@/components/rooms/RoomFormFields";
import RoomsPageStyles from "@/components/rooms/RoomsPageStyles";
/* ================= GENERIC HELPER â€” fetch every page of any paginated store fn ================= */
/* PAGE SIZE: every request now uses the page size the caller asks for (10 by
   default). The old 200-row floor was removed.
   To keep a large list from firing dozens of requests at once, the remaining
   pages are fetched with limited concurrency (FETCH_ALL_CONCURRENCY at a time). */
const FETCH_ALL_CONCURRENCY = 5;

async function fetchAllPages<T>(
  fetchFn: (page: number, size: number) => Promise<any>,
  pageSize = 10
): Promise<T[]> {
  const first = await fetchFn(0, pageSize);
  const firstContent: T[] = first?.content ?? first ?? [];
  const total: number     = first?.totalElements ?? firstContent.length;
  if (total <= pageSize) return firstContent;

  const totalPages = Math.ceil(total / pageSize);
  const rest: T[][] = new Array(totalPages - 1);
  let next = 1;

  const worker = async () => {
    while (true) {
      const p = next++;
      if (p >= totalPages) return;
      const r = await fetchFn(p, pageSize);
      rest[p - 1] = r?.content ?? r ?? [];
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(FETCH_ALL_CONCURRENCY, totalPages - 1) }, worker)
  );
  return [...firstContent, ...rest.flat()];
}

/* ================= COMPONENT ================= */
const RoomsPage = () => {

  const location = useLocation();
  const navigate = useNavigate();

  // Business Model property type for this hostel (ROOM / FLAT / null = not configured).
  const { propertyType, loading: propertyTypeLoading } = usePropertyType();
  const isFlatMode = propertyType === "FLAT";
  const isRoomMode = propertyType === "ROOM";
  const lockedAssignMode: "direct" | "flat" | null = isFlatMode ? "flat" : isRoomMode ? "direct" : null;

  /* ================= STATE ================= */
  const [branches,   setBranches]   = useState<Branch[]>([]);
  const [flats,      setFlats]      = useState<Flat[]>([]);
  const [rooms,      setRooms]      = useState<Room[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [page,       setPage]       = useState(0);
  const [pageSize]   = useState(10);
  const [loading,    setLoading]    = useState(false);

  // Raw input the user types into the search box (updates instantly for a
  // responsive field) vs. the debounced value that's actually sent to the
  // API. Search now runs server-side across ALL rooms/pages, not just the
  // 10 rows already loaded on the current page.
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [addOpen,        setAddOpen]        = useState(false);
  const [editOpen,       setEditOpen]       = useState(false);
  const [editRoomData,   setEditRoomData]   = useState<Room | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string>("all");

  // "idle" | "loading" | "done" | "error" â€” surfaced in the UI so a
  // failed branch fetch doesn't just silently show an empty dropdown.
  const [supporting, setSupporting] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [branchesLoading, setBranchesLoading] = useState(false);

  const [roomNumber,  setRoomNumber]  = useState("");
  const [hostelType,  setHostelType]  = useState<HostelType | "">("");
  const [totalBeds,   setTotalBeds]   = useState("");
  const [rentPerBed,  setRentPerBed]  = useState("");
  const [unitId,      setUnitId]      = useState("");

  const [flatAssignState, setFlatAssign] = useState<FlatAssignmentValue>(EMPTY_FLAT_ASSIGNMENT);
  const [editFlatAssignState, setEditFlatAssign] = useState<FlatAssignmentValue>(EMPTY_FLAT_ASSIGNMENT);

  // The configured property type decides the mode: Room-based => always a direct
  // room, Flat-based => always inside a flat. Not configured => user's own choice.
  const flatAssign = useMemo<FlatAssignmentValue>(
    () => (lockedAssignMode ? { ...flatAssignState, mode: lockedAssignMode } : flatAssignState),
    [flatAssignState, lockedAssignMode]
  );
  const editFlatAssign = useMemo<FlatAssignmentValue>(
    () => (lockedAssignMode ? { ...editFlatAssignState, mode: lockedAssignMode } : editFlatAssignState),
    [editFlatAssignState, lockedAssignMode]
  );

  const [flatRoomEntries, setFlatRoomEntries] = useState<RoomEntryValue[]>([blankRoomEntry()]);

  const addRoomEntry = () => setFlatRoomEntries(prev => [...prev, blankRoomEntry()]);
  const removeRoomEntry = (key: string) =>
    setFlatRoomEntries(prev => (prev.length > 1 ? prev.filter(e => e.key !== key) : prev));
  const updateRoomEntry = (key: string, patch: Partial<RoomEntryValue>) =>
    setFlatRoomEntries(prev => prev.map(e => (e.key === key ? { ...e, ...patch } : e)));

  const [branchSearchTerm, setBranchSearchTerm] = useState("");

  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false);
  const branchDropdownRef = useRef<HTMLDivElement | null>(null);

  const [wardenBranchName, setWardenBranchName] = useState("");

  const role     = getUserRole()?.toUpperCase();
  const isWarden = role === "WARDEN";
  const isAdmin  = !isWarden;

  const effectiveUnitId = isWarden ? String(getBranchId() ?? "") : unitId;

  /* ================= RESET FORM ================= */
  const resetAddForm = () => {
    setRoomNumber(""); setHostelType(""); setTotalBeds("");
    setRentPerBed(""); setUnitId(""); setFlatAssign(EMPTY_FLAT_ASSIGNMENT);
    setFlatRoomEntries([blankRoomEntry()]);
  };

  const loadBranches = useCallback(async () => {
    setBranchesLoading(true);
    try {
      // Page size 10 (no more size=200 request).
      const branchesData = (await fetchAllPages<Branch>(getBranches, 10)).filter(
        (b): b is Branch => !!b && b.id != null
      );
      setBranches(branchesData);

      if (isWarden) {
        const bid = getBranchId();
        if (!bid) {
          toast.error("Warden not mapped to a branch");
        } else {
          const branch = branchesData.find((b) => idsMatch(b.id, bid));
          setWardenBranchName(branch?.unitName || `Branch ${bid}`);
          setSelectedBranch(String(bid));
        }
      }
      return branchesData;
    } catch (err) {
      console.error(err);
      toast.error("Failed loading branches");
      return [];
    } finally {
      setBranchesLoading(false);
    }
  }, [isWarden]);

  /* ================= LOAD SUPPORTING DATA (branches + flats, once) ================= */
  const loadSupportingData = useCallback(async () => {
    if (supporting !== "idle") return;
    setSupporting("loading");
    try {
      const [, flatsResult] = await Promise.allSettled([
        loadBranches(),
        fetchAllPages<Flat>(getFlats, 10),
      ]);

      const flatsData: Flat[] = flatsResult.status === "fulfilled" ? flatsResult.value : [];
      setFlats(flatsData.filter(Boolean));

      if (flatsResult.status === "rejected") {
        console.error(flatsResult.reason);
        toast.error("Failed loading flats");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed loading supporting data");
    } finally {
      setSupporting("done");
    }
  }, [loadBranches, supporting]);

  useEffect(() => { loadSupportingData(); }, [loadSupportingData]);

  // Branches are already loaded once above, so only reload when the dialog is
  // opened and the list is still empty (e.g. the first load failed).
  useEffect(() => {
    if (addOpen && isAdmin && branches.length === 0 && !branchesLoading) {
      loadBranches();
    }
  }, [addOpen, isAdmin, branches.length, branchesLoading, loadBranches]);

  useEffect(() => {
    if (addOpen && isAdmin && selectedBranch !== "all" && !unitId) {
      setUnitId(selectedBranch);
    }
  }, [addOpen, isAdmin, selectedBranch, unitId]);

  /* â”€â”€ Close the branch dropdown on outside click â”€â”€ */
  useEffect(() => {
    if (!branchDropdownOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (branchDropdownRef.current && !branchDropdownRef.current.contains(e.target as Node)) {
        setBranchDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [branchDropdownOpen]);

  /* ================= INCOMING NAVIGATION STATE ================= */
  useEffect(() => {
    if (supporting !== "done") return;
    const navState = location.state as { unitId?: number | string; openAddRoom?: boolean } | null;
    if (!navState) return;

    if (navState.unitId != null && !isWarden) {
      setSelectedBranch(String(navState.unitId));
      setUnitId(String(navState.unitId));
      setPage(0);
    }
    if (navState.openAddRoom && isAdmin) {
      setAddOpen(true);
    }

    window.history.replaceState({}, document.title);
  }, [supporting, location.state, isWarden, isAdmin]);

  /* ================= DEBOUNCE SEARCH INPUT ================= */
  // Wait 400ms after the user stops typing before hitting the API, and
  // jump back to page 0 since the result set (and its page count) changes.
  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 400);
    return () => clearTimeout(handle);
  }, [searchInput]);

  /* ================= LOAD ROOMS (real API, page-based, server-side search) ================= */
  const loadRooms = useCallback(async () => {
    if (supporting !== "done") return;
    setLoading(true);
    try {
      const queryParams: Record<string, any> = { page, size: pageSize };
      if (selectedBranch !== "all") {
        queryParams.unitId = selectedBranch;
      }
      if (debouncedSearch) {
        queryParams.search = debouncedSearch;
      }

      const res = await api.get(`/rooms`, { params: queryParams });
      const content: Room[]       = res.data?.data?.content      ?? res.data?.content      ?? [];
      const totalElements: number = res.data?.data?.totalElements ?? res.data?.totalElements ?? 0;

      const enriched = content.filter(Boolean).map((room: Room) => {
        const occ   = room.occupiedBeds ?? 0;
        const avail = (room.totalBeds   || 0) - occ;

        const resolvedUnitName =
          room.unitName ||
          branches.find((b) => idsMatch(b.id, room.unitId))?.unitName ||
          "-";

        return {
          ...room,
          unitName:  resolvedUnitName,
          flatName:  room.flatName ?? "N/A",
          occupied:  occ,
          available: avail,
          status:    avail > 0 ? (occ > 0 ? "Partially Occupied" : "Available") : "Occupied",
        };
      });

      setRooms(enriched);
      setTotalCount(totalElements);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load rooms");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, selectedBranch, debouncedSearch, supporting, branches]);

  useEffect(() => { loadRooms(); }, [loadRooms]);

  /* ================= HELPERS ================= */
  const flatsByBranch = useMemo(() => {
    if (!effectiveUnitId) return [];
    return flats.filter(f => f && String(f.branchId) === effectiveUnitId);
  }, [flats, effectiveUnitId]);

  const addFlatLabel = flatAssign.flatId
    ? (flatsByBranch.find(f => String(f.id) === flatAssign.flatId)?.flatNumber ?? "")
    : flatAssign.newFlatNumber.trim();

  const flatsByEditBranch = useMemo(() => {
    if (!editRoomData?.unitId) return [];
    return flats.filter(f => f && String(f.branchId) === String(editRoomData.unitId));
  }, [flats, editRoomData?.unitId]);

  const getRoomTypeName = (beds: number, type: string) => {
    const prefix = beds === 1 ? 'Single' : beds === 2 ? 'Double' : beds === 3 ? 'Triple' : beds === 4 ? 'Quad' : `${beds} Bed`;
    const suffix = type === 'AC' ? 'AC' : type === 'NON_AC' ? 'Non-AC' : type;
    return `${prefix} ${suffix}`;
  };

  // Darker text colours (Tailwind 700/800 shades) so every badge meets the
  // 4.5:1 WCAG AA contrast ratio against its pale background.
  const getRoomTypeColor = (typeStr: string) => {
    if (typeStr.includes('Single')) return { color: '#1d4ed8', bg: '#eff6ff' };
    if (typeStr.includes('Double')) return { color: '#15803d', bg: '#dcfce7' };
    if (typeStr.includes('Triple')) return { color: '#6d28d9', bg: '#f3e8ff' };
    if (typeStr.includes('Quad'))   return { color: '#9a3412', bg: '#ffedd5' };
    return { color: '#475569', bg: '#f1f5f9' };
  };

  const resolveFlatId = async (
    assign: FlatAssignmentValue,
    branchId: number
  ): Promise<number | null> => {
    if (assign.mode === "direct") return null;
    if (assign.flatId) return Number(assign.flatId);

    const flatNumber = assign.newFlatNumber.trim();
    const rawResponse = await createFlat({ flatNumber, branchId });

    let newFlat = unwrapEntity<Flat>(rawResponse);

    if (!newFlat) {
      console.warn("createFlat did not return a usable Flat object, re-fetching flats list:", rawResponse);
      const allFlats = (await fetchAllPages<Flat>(getFlats, 10)).filter(Boolean);
      setFlats(allFlats);
      newFlat = allFlats.find(
        f => f && String(f.branchId) === String(branchId) && f.flatNumber === flatNumber
      );
      if (!newFlat) {
        throw new Error(
          "Flat may not have been created â€” check the Network tab for the /flats request."
        );
      }
    } else {
      setFlats(prev => [...prev, newFlat!]);
    }

    return newFlat.id;
  };

  /* ---- Rename / delete an existing flat (used by the Existing Flat dropdown) ---- */
  const handleRenameFlat = async (flat: Flat, newNumber: string): Promise<boolean> => {
    const flatNumber = newNumber.trim();
    if (!flatNumber) {
      toast.error("Flat number cannot be empty");
      return false;
    }
    if (flatNumber === flat.flatNumber) return true;
    try {
      const res = await api.put(`/flats/${flat.id}`, { flatNumber, branchId: flat.branchId });
      const updated = unwrapEntity<Flat>(res);
      setFlats(prev => prev.map(f => (idsMatch(f.id, flat.id) ? { ...f, ...(updated ?? {}), flatNumber } : f)));
      toast.success(`Flat renamed to ${flatNumber}`);
      loadRooms(); // room rows show the flat name
      return true;
    } catch (e: any) {
      toast.error(extractApiError(e, "Rename failed"));
      return false;
    }
  };

  const handleDeleteFlat = async (flat: Flat): Promise<boolean> => {
    try {
      await api.delete(`/flats/${flat.id}`);
      setFlats(prev => prev.filter(f => !idsMatch(f.id, flat.id)));
      // If the deleted flat was the one picked in either dialog, clear that choice.
      setFlatAssign(prev => (idsMatch(prev.flatId, flat.id) ? { ...prev, flatId: "" } : prev));
      setEditFlatAssign(prev => (idsMatch(prev.flatId, flat.id) ? { ...prev, flatId: "" } : prev));
      toast.success(`Flat ${flat.flatNumber} deleted`);
      loadRooms();
      return true;
    } catch (e: any) {
      toast.error(extractApiError(e, "Delete failed â€” this flat may still have rooms"));
      return false;
    }
  };

  const handleAdd = async () => {
    if (!effectiveUnitId) {
      toast.error("Branch is required");
      return;
    }

    if (flatAssign.mode === "direct") {
      if (!roomNumber || !hostelType) {
        toast.error("Room number and room type are required");
        return;
      }
      const desiredBeds = Number(totalBeds) || 0;
      if (desiredBeds < 1) {
        toast.error("Total beds must be at least 1");
        return;
      }
      try {
        const res = await createRoom({
          roomNumber,
          hostelType: hostelType as HostelType,
          totalBeds:  desiredBeds,
          rentPerBed: Number(rentPerBed) || 0,
          unitId:     Number(effectiveUnitId),
          flatId:     null,
        });

        const newRoom = unwrapEntity<Room>(res);

        toast.success(`Room created with ${desiredBeds} bed${desiredBeds === 1 ? "" : "s"}`);
        setAddOpen(false);
        resetAddForm();

        navigate("/tenants", {
          state: {
            unitId: Number(effectiveUnitId),
            roomId: newRoom?.id,
            openAddTenant: true,
          },
        });
      } catch (e: any) {
        showBedLimitToast(e, navigate, extractApiError(e, "Create failed"));
      }
      return;
    }

    if (!flatAssign.flatId && !flatAssign.newFlatNumber.trim()) {
      toast.error("Select an existing flat or enter a new flat number");
      return;
    }

    // A row counts as "blank" only if the user hasn't touched it at all â€” that's fine
    // to ignore (e.g. an unused extra row from "Add Another Room"). But a row with
    // SOME fields filled and others missing must not be silently dropped, or the
    // user ends up with fewer rooms than they thought they were saving.
    const isEntryBlank = (e: RoomEntryValue) =>
      !e.suffix.trim() && !e.hostelType && e.totalBeds.trim() === "";
    const isEntryComplete = (e: RoomEntryValue) =>
      !!e.suffix.trim() && !!e.hostelType && Number(e.totalBeds) > 0;

    const touchedEntries = flatRoomEntries.filter(e => !isEntryBlank(e));
    if (touchedEntries.length === 0) {
      toast.error("Add at least one room with a name, room type, and bed count");
      return;
    }

    const incomplete = touchedEntries.filter(e => !isEntryComplete(e));
    if (incomplete.length > 0) {
      const details = incomplete.map(e => {
        const label = e.suffix.trim() || `Room ${flatRoomEntries.indexOf(e) + 1}`;
        const missing: string[] = [];
        if (!e.suffix.trim()) missing.push("name");
        if (!e.hostelType) missing.push("room type");
        if (!(Number(e.totalBeds) > 0)) missing.push("bed count");
        return `${label} (missing ${missing.join(", ")})`;
      });
      toast.error(`Complete these rooms before saving: ${details.join("; ")}`);
      return;
    }

    const validEntries = touchedEntries;

    try {
      const resolvedFlatId = await resolveFlatId(flatAssign, Number(effectiveUnitId));
      const flatLabel = flatAssign.flatId
        ? (flatsByBranch.find(f => String(f.id) === flatAssign.flatId)?.flatNumber ?? "")
        : flatAssign.newFlatNumber.trim();

      let created = 0;
      const failedNames: string[] = [];

      for (const entry of validEntries) {
        const desiredBeds = Number(entry.totalBeds) || 0;
        const roomNumberToCreate = buildRoomNumber(flatLabel, entry.suffix);

        try {
          await createRoom({
            roomNumber: roomNumberToCreate,
            hostelType: entry.hostelType as HostelType,
            totalBeds:  desiredBeds,
            rentPerBed: Number(entry.rentPerBed) || 0,
            unitId:     Number(effectiveUnitId),
            flatId:     resolvedFlatId,
          });
          created++;
        } catch (innerErr: any) {
          console.error(`Failed creating room "${roomNumberToCreate}":`, innerErr);
          if (isBedLimitError(innerErr)) {
            // Limit hit mid-batch â€” show the "Add Beds" toast once and stop;
            // every remaining entry in this batch would fail the same way.
            showBedLimitToast(innerErr, navigate, extractApiError(innerErr, "Create failed"));
            break;
          }
          failedNames.push(
            `${roomNumberToCreate} (${extractApiError(innerErr, "unknown error")})`
          );
        }
      }

      if (created > 0) {
        toast.success(`${created} room${created === 1 ? "" : "s"} created under ${flatLabel}`);
      }
      if (failedNames.length > 0) {
        toast.error(`Failed to create: ${failedNames.join(", ")}`);
      }
      if (created > 0) {
        setAddOpen(false);
        resetAddForm();
        loadRooms();
      }
    } catch (e: any) {
      showBedLimitToast(e, navigate, extractApiError(e, "Create failed"));
    }
  };

  const handleEdit = async () => {
    if (!editRoomData) return;
    if (!editRoomData.roomNumber?.trim() || !editRoomData.hostelType) {
      toast.error("Room number and room type are required");
      return;
    }
    const desiredBeds = Number(editRoomData.totalBeds) || 0;
    if (desiredBeds < 1) {
      toast.error("Total beds must be at least 1");
      return;
    }
    if (editFlatAssign.mode === "flat" && !editFlatAssign.flatId && !editFlatAssign.newFlatNumber.trim()) {
      toast.error("Select an existing flat or enter a new flat number");
      return;
    }
    try {
      const resolvedFlatId = await resolveFlatId(editFlatAssign, Number(editRoomData.unitId));
      await editRoom(editRoomData.id, {
        ...editRoomData,
        totalBeds:  desiredBeds,
        rentPerBed: Number(editRoomData.rentPerBed) || 0,
        // Room-based hostel: never touch the room's existing flat link while editing.
        flatId:     isRoomMode ? (editRoomData.flatId ?? null) : resolvedFlatId,
      });
      toast.success("Room updated");
      setEditOpen(false);
      setEditRoomData(null);
      loadRooms();
    } catch (e: any) {
      // Bumping totalBeds on an existing room can also push past the cap.
      showBedLimitToast(e, navigate, extractApiError(e, "Update failed"));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await removeRoom(id);
      toast.success("Room deleted");
      loadRooms();
    } catch (e: any) {
      toast.error(extractApiError(e, "Delete failed"));
    }
  };

  const openEditRoom = (room: Room) => {
    setEditRoomData({ ...room });
    setEditFlatAssign({
      mode: room.flatId ? "flat" : "direct",
      flatId: room.flatId ? String(room.flatId) : "",
      newFlatNumber: "",
    });
    setEditOpen(true);
  };

  // NOTE: `rooms` is now already the search-matched, server-paginated set â€”
  // no client-side re-filtering here. Filtering only the current page's 10
  // rows was the original bug (a room on page 7 wouldn't show up while
  // viewing page 1).

  const visibleBranches = branchSearchTerm.trim()
    ? branches.filter(b => (b.unitName || "").toLowerCase().includes(branchSearchTerm.toLowerCase()))
    : branches;

  // Label shown on the dropdown trigger button.
  const selectedBranchLabel = isWarden
    ? wardenBranchName
    : selectedBranch === "all"
      ? "All Branches"
      : (branches.find(b => String(b.id) === selectedBranch)?.unitName ?? "Select Branch");

  const selectBranchOption = (value: string) => {
    setSelectedBranch(value);
    setPage(0);
    setBranchDropdownOpen(false);
    setBranchSearchTerm("");
  };

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedBranch(isWarden ? String(getBranchId()) : "all");
    setPage(0);
  };

  const totalPages = Math.max(Math.ceil(totalCount / pageSize), 1);
  const currentPage1Based = page + 1;
  const pageNumbers = getPageNumbers(currentPage1Based, totalPages);

  if (propertyTypeLoading) {
    return (
      <div role="status" className="flex items-center justify-center py-24 text-sm text-slate-500">
        Loadingâ€¦
      </div>
    );
  }

  /* ================= UI ================= */
  return (
    <div className="min-h-full bg-[#fcfcfc] text-gray-900 font-sans pb-10">
      <RoomsPageStyles />

      <div className="rm-wrap">

        <div className="rm-layout">

          {/* Main Content Area */}
          <div className="rm-main">
            <div className="rm-main-header">
              <h2 className="rm-page-title">{isFlatMode ? "All Flats" : "All Rooms"}</h2>

              <div className="rm-main-header-right">
            <AddRoomDialog isAdmin={isAdmin} addOpen={addOpen} setAddOpen={setAddOpen} resetAddForm={resetAddForm} isFlatMode={isFlatMode} flatAssign={flatAssign} branches={branches} branchesLoading={branchesLoading} unitId={unitId} setUnitId={setUnitId} setFlatAssign={setFlatAssign} loadBranches={loadBranches} isWarden={isWarden} wardenBranchName={wardenBranchName} isRoomMode={isRoomMode} FlatAssignmentField={FlatAssignmentField} effectiveUnitId={effectiveUnitId} flatsByBranch={flatsByBranch} handleRenameFlat={handleRenameFlat} handleDeleteFlat={handleDeleteFlat} roomNumber={roomNumber} setRoomNumber={setRoomNumber} hostelType={hostelType} setHostelType={setHostelType} totalBeds={totalBeds} setTotalBeds={setTotalBeds} rentPerBed={rentPerBed} setRentPerBed={setRentPerBed} flatRoomEntries={flatRoomEntries} addFlatLabel={addFlatLabel} updateRoomEntry={updateRoomEntry} removeRoomEntry={removeRoomEntry} addRoomEntry={addRoomEntry} handleAdd={handleAdd} />
              </div>
            </div>

            <div className="rm-filters-row">
              <div className="rm-branch-dropdown-wrap" ref={branchDropdownRef}>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={branchDropdownOpen}
                  aria-label={`Branch filter: ${selectedBranchLabel}`}
                  className={`rm-branch-dropdown-trigger ${isWarden ? "disabled" : ""}`}
                  onClick={() => { if (!isWarden) setBranchDropdownOpen(o => !o); }}
                >
                  <span className="rm-branch-dropdown-trigger-left">
                    <Building2 size={16} color="#8b5cf6" aria-hidden="true" />
                    {selectedBranchLabel}
                  </span>
                  {!isWarden && (
                    <ChevronDown size={16} aria-hidden="true" className={`rm-branch-dropdown-chevron ${branchDropdownOpen ? "open" : ""}`} />
                  )}
                </button>

                {branchDropdownOpen && !isWarden && (
                  <div className="rm-branch-dropdown-menu">
                    <div className="rm-branch-dropdown-search">
                      <Search size={13} color="#94a3b8" aria-hidden="true" />
                      <input
                        type="text"
                        aria-label="Search branches"
                        placeholder="Search branches..."
                        value={branchSearchTerm}
                        onChange={(e) => setBranchSearchTerm(e.target.value)}
                        autoFocus
                      />
                    </div>

                    <button
                      type="button"
                      className={`rm-branch-dropdown-item ${selectedBranch === "all" ? "active" : ""}`}
                      aria-current={selectedBranch === "all" ? "true" : undefined}
                      onClick={() => selectBranchOption("all")}
                    >
                      <span className="check-slot">{selectedBranch === "all" && <Check size={14} aria-hidden="true" />}</span>
                      All Branches
                    </button>

                    {visibleBranches.length === 0 ? (
                      <div className="rm-branch-dropdown-empty">No branches found.</div>
                    ) : (
                      visibleBranches.map(branch => (
                        <button
                          type="button"
                          key={branch.id}
                          className={`rm-branch-dropdown-item ${selectedBranch === String(branch.id) ? "active" : ""}`}
                          aria-current={selectedBranch === String(branch.id) ? "true" : undefined}
                          onClick={() => selectBranchOption(String(branch.id))}
                        >
                          <span className="check-slot">{selectedBranch === String(branch.id) && <Check size={14} aria-hidden="true" />}</span>
                          {branch.unitName}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
              <div className="rm-search-main">
                <Search size={16} color="#94a3b8" aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Search rooms or branches"
                  placeholder="Search rooms or branches..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
              <button type="button" className="rm-clear-btn" onClick={clearFilters}>
                <RefreshCw size={14} aria-hidden="true" /> Clear Filters
              </button>
            </div>

            <RoomsTable isFlatMode={isFlatMode} isAdmin={isAdmin} loading={loading} rooms={rooms} getRoomTypeName={getRoomTypeName} getRoomTypeColor={getRoomTypeColor} openEditRoom={openEditRoom} handleDelete={handleDelete} page={page} pageSize={pageSize} totalCount={totalCount} pageNumbers={pageNumbers} currentPage1Based={currentPage1Based} totalPages={totalPages} setPage={setPage} />
          </div>
        </div>

        <EditRoomDialog isAdmin={isAdmin} editOpen={editOpen} setEditOpen={setEditOpen} setEditRoomData={setEditRoomData} editRoomData={editRoomData} setEditFlatAssign={setEditFlatAssign} EMPTY_FLAT_ASSIGNMENT={EMPTY_FLAT_ASSIGNMENT} isFlatMode={isFlatMode} branches={branches} isRoomMode={isRoomMode} flatsByEditBranch={flatsByEditBranch} editFlatAssign={editFlatAssign} handleRenameFlat={handleRenameFlat} handleDeleteFlat={handleDeleteFlat} handleEdit={handleEdit} />
      </div>
    </div>
  );
};

export default RoomsPage;
