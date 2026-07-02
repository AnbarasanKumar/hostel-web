import { useEffect, useMemo, useState, useRef, useCallback, useReducer } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, PaginationChangedEvent } from "ag-grid-community";
import {
  fetchRooms, fetchBeds, addTenant, updateTenant, deleteTenant,
  getBranches, importTenantsExcel, getUserRole, getBranchId,
  checkFraud, markAbsconded,
} from "@/lib/store";
import { Room, Bed, Tenant, IdProofType, Branch, FraudCheckResponse } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription, DialogClose,
} from "@/components/ui/dialog";
import {
  Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  UserPlus, Eye, Search, Pencil, Trash2, FileText,
  AlertTriangle, ShieldX, Phone,
} from "lucide-react";
import api from "@/lib/api";

/* ── Constants ──────────────────────────────────────────────────── */
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const PAGE_SIZE     = 10;

const getApiOrigin = (): string => {
  const base = api.defaults.baseURL ?? "";
  try { return new URL(base).origin; } catch { return ""; }
};

/* ── Generic paginated fetcher ──────────────────────────────────── */
async function fetchAllPages<T>(
  fetchFn: (page: number, size: number) => Promise<any>,
  pageSize = 10
): Promise<T[]> {
  const first = await fetchFn(0, pageSize);
  const content: T[] = first?.content ?? (Array.isArray(first) ? first : []);
  const total: number = first?.totalElements ?? content.length;
  if (total <= pageSize) return content;
  const rest = await Promise.all(
    Array.from({ length: Math.ceil(total / pageSize) - 1 }, (_, i) =>
      fetchFn(i + 1, pageSize).then((r: any) => r?.content ?? (Array.isArray(r) ? r : []))
    )
  );
  return [...content, ...rest.flat()];
}

const fetchTenantsPage = async (
  page: number, size: number, unitId?: string
): Promise<{ content: Tenant[]; totalElements: number }> => {
  const params: Record<string, any> = { page, size };
  if (unitId && unitId !== "all") params.unitId = unitId;
  const res = await api.get("/tenants", { params });
  return {
    content:       res.data?.data?.content ?? [],
    totalElements: res.data?.data?.totalElements ?? 0,
  };
};

/* ══════════════════════════════════════════════════════════════════
   BRANCH RESOLUTION HELPERS

   The root cause of "Branch 2" / "-" showing instead of "UNIT 2":
   The /units API returns { unit_name: "UNIT 2" } (snake_case) but
   the Branch TypeScript type declares unitName (camelCase).
   Jackson's default is camelCase but it depends on your config.

   Solution: normalize at fetch time AND try all field variants here.
   ══════════════════════════════════════════════════════════════════ */

/**
 * Fetch and normalize all branches so unitName is always populated
 * regardless of whether the backend sends unit_name or unitName.
 */
const fetchAndNormalizeBranches = async (): Promise<Branch[]> => {
  try {
    const res = await api.get("/units", { params: { page: 0, size: 200 } });
    const raw = res.data?.data;

    let rawList: any[] = [];
    if (Array.isArray(raw))              rawList = raw;
    else if (Array.isArray(raw?.content)) rawList = raw.content;
    else if (Array.isArray(res.data?.content)) rawList = res.data.content;
    else if (Array.isArray(res.data))    rawList = res.data;

    // Normalize: ensure unitName is always set from whatever field the API uses
    return rawList.map((b: any) => {
      const resolvedName =
        b?.unitName   ??  // Jackson camelCase (most common)
        b?.unit_name  ??  // Jackson snake_case (if NamingStrategy configured)
        b?.name       ??  // generic
        b?.branchName ??
        "";
      return { ...b, unitName: resolvedName, unit_name: resolvedName } as Branch;
    });
  } catch {
    return [];
  }
};

/** Safely get numeric ID from any branch object shape */
const getBranchRawId = (b: any): number =>
  Number(b?.id ?? b?.branchId ?? b?.unitId ?? NaN);

/** Safely get display name from a normalized branch object */
const getBranchDisplayName = (b: any): string =>
  b?.unitName ?? b?.unit_name ?? b?.name ?? b?.branchName ?? "";

/**
 * Get unitId from a room object.
 * Tries scalar fields first, then nested relation object.
 */
const getRoomUnitId = (r: any): number => {
  const direct = r?.unitId ?? r?.unit_id ?? r?.branchId ?? r?.branch_id;
  if (direct != null && !isNaN(Number(direct))) return Number(direct);
  const nested = r?.unit?.id ?? r?.branch?.id;
  if (nested != null && !isNaN(Number(nested))) return Number(nested);
  return NaN;
};

/**
 * Get branch display name DIRECTLY from a room's nested unit object.
 * This works even when the branches array lookup fails.
 */
const getRoomUnitName = (r: any): string =>
  r?.unit?.unitName  ??
  r?.unit?.unit_name ??
  r?.unit?.name      ??
  r?.branch?.unitName ??
  r?.branch?.name    ??
  "";

/* ── Form state ─────────────────────────────────────────────────── */
type FormState = {
  name: string; phone: string; email: string;
  idProofType: IdProofType | ""; idProofNumber: string;
  roomId: number | ""; bedId: number | "";
  advance: string; monthlyRent: string;
  currentReading: string; acJoinReading: string;
  checkInDate: string; idProofDoc: File | null;
};

const EMPTY_FORM: FormState = {
  name: "", phone: "", email: "", idProofType: "", idProofNumber: "",
  roomId: "", bedId: "", advance: "", monthlyRent: "",
  currentReading: "", acJoinReading: "", checkInDate: "", idProofDoc: null,
};

type FormAction =
  | { type: "set"; field: keyof FormState; value: any }
  | { type: "reset" }
  | { type: "load"; payload: Partial<FormState> };

const formReducer = (state: FormState, action: FormAction): FormState => {
  if (action.type === "reset") return { ...EMPTY_FORM };
  if (action.type === "load")  return { ...EMPTY_FORM, ...action.payload };
  return { ...state, [action.field]: action.value };
};

/* ── IdProofUploadField ─────────────────────────────────────────── */
const IdProofUploadField = ({
  idProofDoc, existing, onChange,
}: { idProofDoc: File | null; existing?: string | null; onChange: (f: File | null) => void }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">
        ID Proof Document (PDF or Image, max 10 MB)
      </label>
      <input
        ref={ref} type="file" accept=".pdf,.jpg,.jpeg,.png"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          if (!file) { onChange(null); return; }
          if (!["image/jpeg","image/jpg","image/png","application/pdf"].includes(file.type)) {
            toast.error("Only JPG, JPEG, PNG images and PDF files are allowed");
            e.target.value = ""; onChange(null); return;
          }
          if (file.size > MAX_FILE_SIZE) {
            toast.error("File too large. Maximum allowed size is 10 MB.");
            e.target.value = ""; onChange(null); return;
          }
          onChange(file);
        }}
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      />
      {idProofDoc && (
        <p className="text-xs text-green-600 flex items-center gap-1">
          <FileText className="h-3 w-3" />
          {idProofDoc.name}
          <span className="text-muted-foreground">({(idProofDoc.size / 1024).toFixed(1)} KB)</span>
        </p>
      )}
      {!idProofDoc && existing && (
        <a href={`${getApiOrigin()}${existing}`} target="_blank" rel="noopener noreferrer"
          className="text-xs text-blue-600 underline flex items-center gap-1">
          <FileText className="h-3 w-3" /> View current document
        </a>
      )}
    </div>
  );
};

/* ── WhatsApp fraud-alert message builder ───────────────────────── */
const buildFraudWhatsAppMsg = (
  r: FraudCheckResponse["records"][number],
  tenantName: string,
  tenantPhone: string
) =>
  encodeURIComponent(
    `🚨 *Fraud / Defaulter Alert — Hostel HMS*\n\n` +
    `We are checking in a tenant who has a defaulter history at *${r.branchName}*.\n\n` +
    `*Tenant Details:*\n• Name  : ${tenantName || "—"}\n• Phone : ${tenantPhone || "—"}\n\n` +
    `*Previous Stay at ${r.branchName}:*\n` +
    `• Status         : ${r.status}\n• Matched on     : ${r.matchedOn}\n` +
    `• Pending amount : ₹${r.pendingAmount.toFixed(2)}\n` +
    `• Stay period    : ${r.checkInDate} → ${r.checkOutDate ?? "not checked out"}\n` +
    (r.reason ? `• Reason         : ${r.reason}\n` : "") +
    `\nPlease confirm the details and advise. Thank you.`
  );

/* ── FraudCard ──────────────────────────────────────────────────── */
const FraudCard = ({
  fraud, tenantName = "", tenantPhone = "",
}: { fraud: FraudCheckResponse; tenantName?: string; tenantPhone?: string }) => {
  if (!fraud.fraud || fraud.records.length === 0) return null;
  return (
    <div className="rounded-md border border-red-300 bg-red-50 p-3 space-y-2">
      <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
        <AlertTriangle className="h-4 w-4" /> Fraud Alert — Defaulter history found
      </div>
      {fraud.records.map((r, i) => (
        <div key={i} className="text-xs text-red-800 border-t border-red-200 pt-2 space-y-0.5">
          <p><span className="font-medium">Hostel:</span> {r.branchName}</p>
          {r.branchContact && (
            <p className="flex items-center gap-1 flex-wrap">
              <span className="font-medium">Branch Contact:</span>
              <span className="flex items-center gap-2">
                <a href={`tel:${r.branchContact}`}
                  className="inline-flex items-center gap-0.5 text-blue-700 underline hover:text-blue-900">
                  <Phone className="h-3 w-3" />{r.branchContact}
                </a>
                <a href={`https://wa.me/91${r.branchContact.replace(/\D/g,"")}?text=${buildFraudWhatsAppMsg(r, tenantName, tenantPhone)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 rounded bg-green-100 px-1.5 py-0.5 text-green-700 hover:bg-green-200 font-medium">
                  <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  WhatsApp
                </a>
              </span>
            </p>
          )}
          <p><span className="font-medium">Status:</span> {r.status}</p>
          <p><span className="font-medium">Matched on:</span> {r.matchedOn}</p>
          <p><span className="font-medium">Pending amount:</span> ₹{r.pendingAmount.toFixed(2)}</p>
          <p><span className="font-medium">Stay:</span> {r.checkInDate} → {r.checkOutDate ?? "not checked out"}</p>
          {r.reason && <p><span className="font-medium">Reason:</span> {r.reason}</p>}
        </div>
      ))}
    </div>
  );
};

/* ── TenantForm ─────────────────────────────────────────────────── */
const ID_PROOF_TYPE_LIST: IdProofType[] = ["AADHAR","PAN","VOTER_ID","DRIVING_LICENSE","PASSPORT"];

const TenantForm = ({
  form, dispatch, rooms, beds, editTenant, existingDoc, fraudResult,
}: {
  form: FormState; dispatch: React.Dispatch<FormAction>;
  rooms: Room[]; beds: Bed[]; editTenant?: Tenant | null;
  existingDoc?: string | null; fraudResult?: FraudCheckResponse | null;
}) => {
  const [roomSearch, setRoomSearch] = useState("");
  const set = (field: keyof FormState) => (value: any) => dispatch({ type: "set", field, value });
  const isAC = rooms.find((r) => r.id === Number(form.roomId))?.hostelType === "AC";

  const availableBeds = beds.filter((b) => {
    if (b.roomId !== Number(form.roomId)) return false;
    const occupied = b.isOccupied === true || (b.isOccupied as any) === 1 || String(b.isOccupied) === "true";
    return !occupied || b.id === editTenant?.bedId;
  });

  const availableRooms = editTenant
    ? rooms.filter((r) => beds.some((b) => b.roomId === r.id && !b.isOccupied) || r.id === editTenant.roomId)
    : rooms.filter((r) => beds.some((b) => {
        const occ = b.isOccupied === true || (b.isOccupied as any) === 1 || String(b.isOccupied) === "true";
        return b.roomId === r.id && !occ;
      }));

  return (
    <div className="grid gap-3">
      {fraudResult && <FraudCard fraud={fraudResult} tenantName={form.name} tenantPhone={form.phone} />}
      <Input placeholder="Name"  value={form.name}  onChange={(e) => set("name")(e.target.value)} />
      <Input placeholder="Phone" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
      <Input placeholder="Email" value={form.email} onChange={(e) => set("email")(e.target.value)} />

      <Select value={form.idProofType} onValueChange={set("idProofType")}>
        <SelectTrigger><SelectValue placeholder="ID Proof Type" /></SelectTrigger>
        <SelectContent>
          {ID_PROOF_TYPE_LIST.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
        </SelectContent>
      </Select>

      <Input placeholder="ID Proof Number" value={form.idProofNumber}
        onChange={(e) => set("idProofNumber")(e.target.value)} />

      <IdProofUploadField idProofDoc={form.idProofDoc} existing={existingDoc} onChange={set("idProofDoc")} />

      <Select value={form.roomId ? String(form.roomId) : ""}
        onValueChange={(v) => { set("roomId")(Number(v)); setRoomSearch(""); }}>
        <SelectTrigger><SelectValue placeholder="Room" /></SelectTrigger>
        <SelectContent>
          <div className="px-2 py-1.5 sticky top-0 bg-background z-10">
            <Input placeholder="Search room..." value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()} className="h-8 text-sm" autoFocus />
          </div>
          {availableRooms
            .filter((r) => r.roomNumber.toLowerCase().includes(roomSearch.toLowerCase()))
            .map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.roomNumber}</SelectItem>)}
          {availableRooms.filter((r) =>
            r.roomNumber.toLowerCase().includes(roomSearch.toLowerCase())).length === 0 && (
            <div className="px-3 py-2 text-sm text-muted-foreground">No room found</div>
          )}
        </SelectContent>
      </Select>

      <Select value={form.bedId ? String(form.bedId) : ""} onValueChange={(v) => set("bedId")(Number(v))}>
        <SelectTrigger><SelectValue placeholder="Bed" /></SelectTrigger>
        <SelectContent>
          {availableBeds.map((b) => <SelectItem key={b.id} value={String(b.id)}>Bed {b.bedNumber}</SelectItem>)}
        </SelectContent>
      </Select>

      <Input type="number" placeholder="Advance"            value={form.advance}        onChange={(e) => set("advance")(e.target.value)} />
      <Input type="number" placeholder="Rent"               value={form.monthlyRent}    onChange={(e) => set("monthlyRent")(e.target.value)} />
      <Input type="number" placeholder="Current EB Reading" value={form.currentReading} onChange={(e) => set("currentReading")(e.target.value)} />

      {isAC && (
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">AC Current Reading (optional)</label>
          <Input type="number" placeholder="AC Current Reading"
            value={form.acJoinReading} onChange={(e) => set("acJoinReading")(e.target.value)} />
        </div>
      )}
      <Input type="date" value={form.checkInDate} onChange={(e) => set("checkInDate")(e.target.value)} />
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════
   PAGE COMPONENT
   ══════════════════════════════════════════════════════════════════ */
const TenantsPage = () => {
  const role     = getUserRole()?.toUpperCase();
  const branchId = getBranchId();
  const isWarden = role === "WARDEN";

  /*
   * `rooms` = rooms visible to selects/dropdowns (filtered to the
   *           warden's own branch when applicable).
   * `allRoomsRef` = FULL unfiltered room list, used ONLY for name
   *           lookups (branchName/roomNo). This fixes the bug where
   *           a warden's tenant list could include a tenant whose
   *           room lives in a different branch, and the display
   *           helpers would return "-" because that room wasn't in
   *           the filtered `rooms` state.
   */
  const [rooms,    setRooms]    = useState<Room[]>([]);
  const allRoomsRef = useRef<Room[]>([]);

  const [beds,     setBeds]     = useState<Bed[]>([]);
  const allBedsRef = useRef<Bed[]>([]);

  /*
   * branches state holds NORMALIZED branch objects where unitName is
   * guaranteed to be populated (see fetchAndNormalizeBranches above).
   */
  const [branches, setBranches] = useState<Branch[]>([]);
  const [wardenBranchName, setWardenBranchName] = useState("");

  const [tenants,       setTenants]       = useState<Tenant[]>([]);
  const [loading,       setLoading]       = useState(false);
  const [agCurrentPage, setAgCurrentPage] = useState(0);
  const gridRef = useRef<AgGridReact<Tenant>>(null);

  const [search,         setSearch]         = useState("");
  const [selectedBranch, setSelectedBranch] = useState<string>(
    isWarden ? String(branchId ?? "all") : "all"
  );
  const selectedBranchRef = useRef(selectedBranch);
  useEffect(() => { selectedBranchRef.current = selectedBranch; }, [selectedBranch]);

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

  const [excelFile, setExcelFile] = useState<File | null>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  const [form, dispatch] = useReducer(formReducer, EMPTY_FORM);

  /* ── Live fraud check ── */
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

  /* ── Reload beds ──
     Keeps BOTH the full unfiltered list (allBedsRef, for lookups)
     and the filtered `beds` state (for warden selects/availability). */
  const reloadBeds = useCallback(async () => {
    try {
      const fullBeds = await fetchAllPages<Bed>(fetchBeds);
      allBedsRef.current = fullBeds;
      if (isWarden) {
        const allRooms = await fetchAllPages<Room>(fetchRooms);
        allRoomsRef.current = allRooms;
        const roomIds = new Set(
          allRooms.filter((r) => Number(getRoomUnitId(r)) === Number(branchId)).map((r) => r.id)
        );
        setBeds(fullBeds.filter((b) => roomIds.has(b.roomId)));
      } else {
        setBeds(fullBeds);
      }
    } catch { /* non-critical */ }
  }, [isWarden, branchId]);

  /* ── Load tenants ── */
  const loadTenants = useCallback(async (branch?: string) => {
    setLoading(true);
    try {
      const activeBranch = branch ?? selectedBranchRef.current;
      const all: Tenant[] = [];
      let pg = 0;
      while (true) {
        const { content, totalElements } = await fetchTenantsPage(pg, 100, activeBranch);
        all.push(...content);
        if (all.length >= totalElements || content.length === 0) break;
        pg++;
      }
      setTenants(all);
    } catch {
      toast.error("Failed to load tenants");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTenantsRef = useRef(loadTenants);
  useEffect(() => { loadTenantsRef.current = loadTenants; }, [loadTenants]);

  /* ══════════════════════════════════════════════════════════════
     INITIAL LOAD

     KEY CHANGE 1: We now call fetchAndNormalizeBranches() which
     guarantees every branch in the array has unitName populated,
     regardless of whether the API returns unit_name or unitName.

     KEY CHANGE 2: allRoomsRef / allBedsRef always hold the FULL,
     unfiltered list straight from the API. `rooms` / `beds` state
     may be filtered down for wardens (used for selects & bed
     availability), but display/lookup helpers (branchName, roomNo,
     bedNo) always read from the *Ref versions so a tenant whose
     room belongs to a different branch still resolves correctly
     instead of falling back to "-".
     ══════════════════════════════════════════════════════════════ */
  const refLoaded = useRef(false);
  useEffect(() => {
    if (refLoaded.current) return;
    refLoaded.current = true;
    (async () => {
      try {
        const [allRooms, allBeds, allBranches] = await Promise.all([
          fetchAllPages<Room>(fetchRooms),
          fetchAllPages<Bed>(fetchBeds),
          fetchAndNormalizeBranches(),   // ← normalized fetch
        ]);

        // Always keep the FULL unfiltered lists for lookups
        allRoomsRef.current = allRooms;
        allBedsRef.current  = allBeds;

        /* Filter rooms for warden — used for selects/availability only */
        const filteredRooms = isWarden
          ? allRooms.filter((r) => Number(getRoomUnitId(r)) === Number(branchId))
          : allRooms;

        const roomIds = new Set(filteredRooms.map((r) => r.id));
        setRooms(filteredRooms);
        setBeds(isWarden ? allBeds.filter((b) => roomIds.has(b.roomId)) : allBeds);
        setBranches(allBranches);

        /* ── Resolve warden display name ──────────────────────────
           Now that allBranches is normalized, unitName will be
           populated so getBranchDisplayName() will find "UNIT 2".
           ─────────────────────────────────────────────────────── */
        if (isWarden) {
          // Strategy 1: find in normalized branches array
          const matchedBranch = allBranches.find(
            (b) => Number(getBranchRawId(b)) === Number(branchId)
          );
          let resolvedName = getBranchDisplayName(matchedBranch);

          // Strategy 2: pull from nested unit object inside a room
          if (!resolvedName && filteredRooms.length > 0) {
            resolvedName = getRoomUnitName(filteredRooms[0]);
          }

          setWardenBranchName(resolvedName || `Branch ${branchId}`);
        }

        await loadTenants(isWarden ? String(branchId) : "all");
      } catch (err) {
        console.error("[TenantsPage] initial load error:", err);
        toast.error("Failed to load reference data");
      }
    })();
  }, []);

  const branchFilterMounted = useRef(false);
  useEffect(() => {
    if (!branchFilterMounted.current) { branchFilterMounted.current = true; return; }
    loadTenants(selectedBranch);
  }, [selectedBranch]);

  /* ══════════════════════════════════════════════════════════════
     DISPLAY HELPERS

     roomNo(id) / bedNo(id) / branchName(roomId) — resolve display
     values for ANY tenant, regardless of which branch that tenant's
     room belongs to. These ALWAYS read from the unfiltered
     allRoomsRef / allBedsRef, never from the (possibly branch-
     filtered) `rooms` / `beds` state — that was the bug causing
     "-" to show for a warden looking at a tenant from another unit.

     branchName lookup priority:
       1. Nested unit object inside the room  (room.unit.unitName)
       2. Scalar unitId → match in normalized branches[] array
       3. Fallback "-"
     ══════════════════════════════════════════════════════════════ */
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

    // Priority 1: nested unit name embedded in the room object
    const fromNested = getRoomUnitName(room);
    if (fromNested) return fromNested;

    // Priority 2: scalar unitId → look up in normalized branches array
    const unitId = getRoomUnitId(room);
    if (!isNaN(unitId)) {
      const branch = branches.find((b) => Number(getBranchRawId(b)) === unitId);
      const fromBranch = getBranchDisplayName(branch);
      if (fromBranch) return fromBranch;
    }

    return "-";
  }, [branches]);

  const extractError = (e: any, fallback: string) =>
    e?.response?.data?.message || e?.response?.data?.error || e?.message || fallback;

  const restoreAgPage = useCallback((target: number) => {
    setTimeout(() => gridRef.current?.api?.paginationGoToPage(target), 50);
  }, []);

  const refreshGrid = useCallback(() => {
    setTimeout(() => gridRef.current?.api?.refreshCells({ force: true }), 100);
  }, []);

  /* ── FormData builder ── */
  const buildFormData = () => {
    const fd = new FormData();
    if (form.name)          fd.append("name", form.name);
    if (form.phone)         fd.append("phone", form.phone);
    if (form.email)         fd.append("email", form.email);
    if (form.idProofType)   fd.append("idProofType", form.idProofType);
    if (form.idProofNumber) fd.append("idProofNumber", form.idProofNumber);
    if (form.roomId !== "") fd.append("roomId", String(form.roomId));
    if (form.bedId  !== "") fd.append("bedId",  String(form.bedId));
    fd.append("advance",     form.advance     || "0");
    fd.append("monthlyRent", form.monthlyRent || "0");
    fd.append("joinReading", form.currentReading || "0");
    if (form.acJoinReading) fd.append("acJoinReading", form.acJoinReading);
    if (form.checkInDate)   fd.append("checkInDate", form.checkInDate);
    if (form.idProofDoc)    fd.append("idProofDocument", form.idProofDoc);
    return fd;
  };

  /* ── Print ── */
  const handlePrintTenant = (t: Tenant) => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><head><title>Tenant Details</title>
      <style>body{font-family:Arial,sans-serif;padding:20px;color:#333}h2{text-align:center;margin-bottom:20px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px;border:1px solid #ccc}th{background:#f4f4f4}</style></head><body>
      <h2>Tenant Details</h2><table>
      <tr><th>Name</th><td>${t.name}</td></tr><tr><th>Phone</th><td>${t.phone}</td></tr>
      <tr><th>Email</th><td>${t.email||"-"}</td></tr><tr><th>Branch</th><td>${branchName(t.roomId)}</td></tr>
      <tr><th>Room</th><td>${roomNo(t.roomId)}</td></tr><tr><th>Bed</th><td>${bedNo(t.bedId)}</td></tr>
      <tr><th>Status</th><td>${t.status}</td></tr><tr><th>Check-in</th><td>${t.checkInDate}</td></tr>
      <tr><th>Check-out</th><td>${t.checkOutDate||"-"}</td></tr><tr><th>Advance</th><td>${t.advance}</td></tr>
      <tr><th>Rent</th><td>${t.monthlyRent}</td></tr>
      <tr><th>Current EB Reading</th><td>${t.joinReading}</td></tr>
      <tr><th>AC Current EB Reading</th><td>${t.acJoinReading??"-"}</td></tr>
      </table></body></html>`);
    w.document.close(); w.focus(); w.print();
  };

  /* ── ADD TENANT ── */
  const handleAdd = async () => {
    if (!form.name || !form.phone || !form.roomId || !form.bedId) {
      toast.error("Fill required fields"); return;
    }
    const tenantName  = form.name;
    const tenantPhone = form.phone;
    try {
      const newTenant: Tenant = await addTenant(buildFormData());
      const fraudCheck = (newTenant as any)?.fraudCheck ?? null;
      if (fraudCheck?.fraud) {
        setAddResultFraud(fraudCheck);
        toast.warning("Tenant added — but fraud history was detected. Review the alert.");
      } else {
        setAddOpen(false);
        dispatch({ type: "reset" });
        setLiveFraud(null);
        toast.success("Tenant added");
        const msg = encodeURIComponent(
          `Hi ${tenantName},\n\n🏠 Brindhavanam Gents Hostel – Vadapalani\n\n` +
          `📜 Updated Hostel Rules & Regulations\n\n` +
          `1. Hostel Fee Payment\n   Hostel fee must be transferred only to 98848 25258.\n   🔴 Do not transfer to 98402 34475 henceforth.\n\n` +
          `2. Due Date & Late Fee\n   Hostel fee should be paid on or before the 5th of every month.\n   A late fee of ₹100 per week will be charged for delays.\n\n` +
          `3. Vacating Notice\n   Residents must give 15 days' prior notice through WhatsApp (98848 25258) before vacating.\n   Caution deposit (advance) will be returned on the last day.\n\n` +
          `4. Notice Period & Advance Refund Policy\n   If a 15-day notice is not given, rent will be deducted accordingly.\n   Advance amount will not be refunded in case of vacating without the notice period.\n\n` +
          `5. Hostel Timings\n   Entry must be before 11:00 p.m.\n   Prior intimation is mandatory for late entry.\n\n` +
          `6. Food Consumption Policy 🍱\n   Food is strictly not allowed inside rooms. Use terrace/dining area.\n\n` +
          `7. Prohibited Activities\n   Smoking and consumption of alcohol are strictly prohibited.\n\n` +
          `8. Responsibility Clause\n   Management is not responsible for loss of belongings or unlawful activities.\n\n` +
          `9. Maintenance Deduction\n   ₹1000 maintenance charge will be deducted from your advance at the time of vacating.`
        );
        window.open(`https://wa.me/${tenantPhone}?text=${msg}`, "_blank");
      }
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
      refreshGrid();
      restoreAgPage(0);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to add tenant"));
    }
  };

  /* ── EDIT TENANT ── */
  const handleEdit = async () => {
    if (!editTenant) return;
    const savedPage = agCurrentPage;
    try {
      await updateTenant(editTenant.id, buildFormData());
      toast.success("Tenant updated");
      setEditOpen(false);
      dispatch({ type: "reset" });
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
      refreshGrid();
      restoreAgPage(savedPage);
    } catch (e: any) {
      toast.error(extractError(e, "Update failed"));
    }
  };

  /* ── DELETE TENANT ── */
  const handleDeleteTenant = async (tenant: Tenant) => {
    if (!confirm(`Delete tenant "${tenant.name}" ?`)) return;
    const savedPage = agCurrentPage;
    try {
      await deleteTenant(tenant.id);
      toast.success("Tenant deleted");
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
      refreshGrid();
      restoreAgPage(savedPage);
    } catch (e: any) {
      toast.error(extractError(e, "Delete failed"));
    }
  };

  /* ── MARK ABSCONDED ── */
  const handleMarkAbsconded = async () => {
    if (!abscondTarget) return;
    try {
      await markAbsconded(abscondTarget.id, abscondReason);
      toast.success(`${abscondTarget.name} marked as absconded`);
      setAbscondOpen(false); setAbscondTarget(null); setAbscondReason("");
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
      refreshGrid();
    } catch (e: any) {
      toast.error(extractError(e, "Failed to mark absconded"));
    }
  };

  /* ── EXCEL IMPORT ── */
  const handleExcelImport = async () => {
    if (!excelFile) { toast.error("Please select an Excel file first"); return; }
    try {
      await importTenantsExcel(excelFile);
      toast.success("Excel imported successfully");
      setExcelFile(null);
      if (excelInputRef.current) excelInputRef.current.value = "";
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
      refreshGrid(); restoreAgPage(0);
      window.dispatchEvent(new Event("beds-updated"));
    } catch (e: any) {
      toast.error(extractError(e, "Excel import failed"), { duration: 8000 });
    }
  };

  /* ── Filtered rows ── */
  const filteredTenants = useMemo(
    () => search ? tenants.filter((t) => t.name.toLowerCase().includes(search.toLowerCase())) : tenants,
    [tenants, search]
  );

  /* ── AG Grid columns ── */
  const columnDefs: ColDef[] = useMemo(() => [
    { headerName: "Name",  field: "name",  flex: 1, cellClass: "text-left" },
    { headerName: "Phone", field: "phone", flex: 1, cellClass: "text-left" },
    {
      headerName: "Branch",
      valueGetter: (p) => branchName(p.data?.roomId),
      flex: 1, cellClass: "text-center",
    },
    {
      headerName: "Room",
      valueGetter: (p) => roomNo(p.data?.roomId),
      flex: 1, cellClass: "text-center",
    },
    {
      headerName: "Type",
      valueGetter: (p) => {
        const room = allRoomsRef.current.find((r) => r.id === p.data?.roomId);
        return room?.hostelType === "AC" ? "AC" : "Non-AC";
      },
      cellRenderer: (p: any) => <Badge variant={p.value === "AC" ? "default" : "secondary"}>{p.value}</Badge>,
    },
    {
      headerName: "Status", field: "status", flex: 1, cellClass: "text-center",
      cellRenderer: (p: any) => (
        <Badge variant={p.value === "Absconded" ? "destructive" : "default"}>
          {p.value === "Absconded" && <ShieldX className="h-3 w-3 mr-1 inline" />}
          {p.value}
        </Badge>
      ),
    },
    {
      headerName: "Action", flex: 1, minWidth: 260,
      cellRenderer: (p: any) => (
        <div className="flex justify-center gap-1">
          <Button size="icon" variant="ghost" onClick={() => { setViewTenant(p.data); setViewOpen(true); }}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={() => {
            const t = p.data;
            setEditTenant(t);
            dispatch({ type: "load", payload: {
              name: t.name, phone: t.phone, email: t.email || "",
              idProofType: t.idProofType, idProofNumber: t.idProofNumber || "",
              roomId: t.roomId, bedId: t.bedId,
              advance: String(t.advance), monthlyRent: String(t.monthlyRent),
              currentReading: String(t.joinReading), acJoinReading: String(t.acJoinReading ?? ""),
              checkInDate: t.checkInDate, idProofDoc: null,
            }});
            setEditOpen(true);
          }}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={() => handleDeleteTenant(p.data)}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
          <Button size="icon" variant="ghost" onClick={() => handlePrintTenant(p.data)}>
            <span className="h-4 w-4">🖨️</span>
          </Button>
          {p.data.status === "Active" && (
            <Button size="icon" variant="ghost"
              title="Mark as absconded (vacated without notice)"
              onClick={() => { setAbscondTarget(p.data); setAbscondOpen(true); }}>
              <ShieldX className="h-4 w-4 text-orange-500" />
            </Button>
          )}
        </div>
      ),
      cellClass: "text-center",
    },
  ], [branches, branchName, roomNo, bedNo]);

  const defaultColDef: ColDef = { sortable: true, filter: true, resizable: true, minWidth: 120 };

  /* ── Render ── */
  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Tenants</h1>
        <div className="flex gap-2 items-center">
          <Input ref={excelInputRef} type="file" accept=".xlsx,.xls" className="w-44"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > MAX_FILE_SIZE) { toast.error("File size must be below 10 MB"); e.target.value = ""; return; }
              setExcelFile(file);
            }} />
          <Button variant="outline" size="sm" onClick={handleExcelImport}>Import Excel</Button>

          <Dialog open={addOpen} onOpenChange={(open) => {
            setAddOpen(open);
            if (!open) { dispatch({ type: "reset" }); setLiveFraud(null); setAddResultFraud(null); }
          }}>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" /> Check-In
            </Button>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Tenant</DialogTitle>
                <DialogDescription>Enter tenant details and assign an available room and bed.</DialogDescription>
              </DialogHeader>
              {addResultFraud && (
                <FraudCard fraud={addResultFraud} tenantName={form.name} tenantPhone={form.phone} />
              )}
              {!addResultFraud && (
                <TenantForm form={form} dispatch={dispatch} rooms={rooms} beds={beds} fraudResult={liveFraud} />
              )}
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" onClick={() => { setAddResultFraud(null); setLiveFraud(null); }}>
                    {addResultFraud ? "Close" : "Cancel"}
                  </Button>
                </DialogClose>
                {!addResultFraud && <Button onClick={handleAdd}>Check-In</Button>}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Branch filter / warden label */}
      <div className="w-60">
        {!isWarden ? (
          <Select value={selectedBranch} onValueChange={setSelectedBranch}>
            <SelectTrigger><SelectValue placeholder="Select Branch" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {branches.map((b) => (
                <SelectItem key={getBranchRawId(b)} value={String(getBranchRawId(b))}>
                  {getBranchDisplayName(b)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          /* ── Warden label: now shows "UNIT 2" instead of "Branch 2" ── */
          <div className="flex items-center gap-2 px-3 py-2 rounded-md border bg-muted text-sm font-medium text-muted-foreground">
            <span className="text-foreground font-semibold">
              {wardenBranchName || `Branch ${branchId}`}
            </span>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search tenants..." value={search}
          onChange={(e) => setSearch(e.target.value)} />
      </div>

      {/* Grid */}
      <div className="ag-theme-alpine" style={{ height: 513 }}>
        <AgGridReact<Tenant>
          ref={gridRef} rowData={filteredTenants} columnDefs={columnDefs} defaultColDef={defaultColDef}
          pagination paginationPageSize={PAGE_SIZE} paginationPageSizeSelector={[10,20,50,100]}
          onPaginationChanged={(e: PaginationChangedEvent) => setAgCurrentPage(e.api.paginationGetCurrentPage())}
          overlayLoadingTemplate='<span class="ag-overlay-loading-center">Loading…</span>'
          loading={loading}
        />
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) dispatch({ type: "reset" }); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Tenant</DialogTitle>
            <DialogDescription>Update tenant information and save your changes.</DialogDescription>
          </DialogHeader>
          <TenantForm form={form} dispatch={dispatch} rooms={rooms} beds={beds}
            editTenant={editTenant} existingDoc={editTenant?.idProofDocument} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEdit}>Update Tenant</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog — Branch now shows UNIT 2 / UNIT 3 etc. */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tenant Details</DialogTitle>
            <DialogDescription>View complete information about this tenant.</DialogDescription>
          </DialogHeader>
          {viewTenant && (
            <div className="grid gap-2 text-sm">
              {([
                ["Name",           viewTenant.name],
                ["Phone",          viewTenant.phone],
                ["Email",          viewTenant.email || "-"],
                ["Identity Proof", viewTenant.idProofType],
                ["ID Number",      viewTenant.idProofNumber],
                ["Branch",         branchName(viewTenant.roomId)],
                ["Room",           roomNo(viewTenant.roomId)],
                ["Bed",            bedNo(viewTenant.bedId)],
                ["Status",         viewTenant.status],
                ["Check-in",       viewTenant.checkInDate],
                ["Check-out",      viewTenant.checkOutDate ?? "-"],
              ] as [string, string][]).map(([label, val]) => (
                <p key={label}><span className="font-medium">{label}:</span> {val}</p>
              ))}
              {viewTenant.idProofDocument ? (
                <p className="flex items-center gap-1">
                  <span className="font-medium">ID Document:</span>{" "}
                  <a href={`${getApiOrigin()}${viewTenant.idProofDocument}`}
                    target="_blank" rel="noopener noreferrer"
                    className="text-blue-600 underline flex items-center gap-1">
                    <FileText className="h-3 w-3" /> View / Download
                  </a>
                </p>
              ) : (
                <p className="text-muted-foreground text-xs">No ID document uploaded</p>
              )}
              {viewTenant.status === "Absconded" && (
                <div className="mt-1 rounded-md border border-orange-300 bg-orange-50 p-3 text-xs text-orange-800 space-y-1">
                  <p className="font-semibold flex items-center gap-1">
                    <ShieldX className="h-3 w-3" /> This tenant is marked Absconded
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Mark Absconded Dialog */}
      <Dialog open={abscondOpen} onOpenChange={(open) => {
        setAbscondOpen(open);
        if (!open) { setAbscondTarget(null); setAbscondReason(""); }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-600">
              <ShieldX className="h-5 w-5" /> Mark as Absconded
            </DialogTitle>
            <DialogDescription>
              Use this when a tenant has vacated the bed without giving notice.
              The bed will be freed and a fraud flag will be set on this tenant
              so other branches are warned on re-check-in.
            </DialogDescription>
          </DialogHeader>
          {abscondTarget && (
            <div className="space-y-3">
              <p className="text-sm font-medium">
                Tenant: <span className="text-foreground">{abscondTarget.name}</span>
                {" "}· Room {roomNo(abscondTarget.roomId)}
                {" "}· Bed {bedNo(abscondTarget.bedId)}
              </p>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Reason (optional — defaults to "left without notice")
                </label>
                <Input
                  placeholder="e.g. Bed found empty on 15 Jun, tenant unreachable"
                  value={abscondReason}
                  onChange={(e) => setAbscondReason(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAbscondOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleMarkAbsconded}>
              Confirm — Mark Absconded
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default TenantsPage;