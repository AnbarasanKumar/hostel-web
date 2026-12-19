// src/pages/LeadsPage.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ChevronLeft, ChevronRight, ChevronDown, Search, X, Phone, Building2,
  UserCog, ShieldCheck, User, MessageCircle, Clock, MapPin, Info, Check,
} from "lucide-react";
import { fetchLeads, updateLeadStatus, getAllBranches, fetchAllPages } from "@/lib/store";
import type { Lead, LeadStatus, LeadType, LeadUser } from "@/lib/types";
import { LEAD_STATUSES } from "@/lib/types";

/* ───────────────────────── status look ───────────────────────── */

const STATUS_STYLE: Record<LeadStatus, string> = {
  NEW: "bg-blue-50 text-blue-700 ring-blue-200",
  CONTACTED: "bg-amber-50 text-amber-700 ring-amber-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
};

const STATUS_DOT: Record<LeadStatus, string> = {
  NEW: "bg-blue-500",
  CONTACTED: "bg-amber-500",
  CANCELLED: "bg-slate-400",
};

const statusLabel = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/* ───────────────────────── lead type look ───────────────────────── */

const LEAD_TYPE_LABEL: Record<LeadType, string> = {
  WEBSITE_CALL_ENQUIRY: "Call enquiry",
  WEBSITE_WHATSAPP_ENQUIRY: "WhatsApp enquiry",
};

const LEAD_TYPE_STYLE: Record<LeadType, string> = {
  WEBSITE_CALL_ENQUIRY: "bg-sky-50 text-sky-700 ring-sky-200",
  WEBSITE_WHATSAPP_ENQUIRY: "bg-amber-50 text-amber-700 ring-amber-200",
};

const PAGE_SIZES = [10, 20, 50, 100];

// Website name shown at the start of the lead message.
const SITE_NAME = "ZayoStays";

/* ───────────────────────── date helpers ───────────────────────── */

const parseDate = (d?: string | null): Date | null => {
  if (!d) return null;
  const date = new Date(d.length === 10 ? `${d}T00:00:00` : d);
  return Number.isNaN(date.getTime()) ? null : date;
};

const fmtDateTime = (d?: string | null) => {
  const date = parseDate(d);
  return date ? date.toLocaleString("en-IN") : "-";
};

const initials = (name?: string | null) =>
  (name ?? "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

/* ───────────────────────── small pieces ───────────────────────── */

function InfoCard({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="mb-3 flex items-center gap-2.5 border-b border-slate-100 pb-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </header>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-0.5 text-sm text-slate-800">{children}</div>
    </div>
  );
}

function PeopleCard({ title, icon, users }: { title: string; icon: any; users: LeadUser[] }) {
  return (
    <InfoCard icon={icon} title={title}>
      {users.length === 0 ? (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-400">Not assigned yet</p>
      ) : (
        users.map((u) => (
          <div key={u.id} className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
              {initials(u.name)}
            </div>
            <div className="min-w-0 text-sm">
              <div className="font-medium text-slate-900">
                {u.name || "-"} {!u.active && <span className="font-normal text-red-500">(inactive)</span>}
              </div>
              {u.phone && (
                <a href={`tel:${u.phone}`} className="text-blue-600 hover:underline">{u.phone}</a>
              )}
              {u.email && <div className="truncate text-xs text-slate-500">{u.email}</div>}
              {u.branchName && <div className="text-xs text-slate-400">{u.branchName}</div>}
            </div>
          </div>
        ))
      )}
    </InfoCard>
  );
}

function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${STATUS_STYLE[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}

function TypeBadge({ type }: { type: LeadType }) {
  const Icon = type === "WEBSITE_WHATSAPP_ENQUIRY" ? MessageCircle : Phone;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${LEAD_TYPE_STYLE[type]}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {LEAD_TYPE_LABEL[type]}
    </span>
  );
}

function MessageBanner({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 ${className}`}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p>{children}</p>
      </div>
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-40 rounded bg-slate-100" />
          <div className="h-3 w-28 rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

type BranchOption = { id: number; unitName: string; hostelName?: string };

/* Searchable branch dropdown (same look as the Rooms page). */
function BranchFilter({
  branches, value, onChange, showHostel,
}: {
  branches: BranchOption[];
  value: number | "";
  onChange: (id: number | "") => void;
  showHostel: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  // close when clicking outside
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const labelOf = (b: BranchOption) =>
    showHostel && b.hostelName ? `${b.hostelName} - ${b.unitName}` : b.unitName;

  const selected = branches.find((b) => b.id === value);
  const filtered = branches.filter((b) => labelOf(b).toLowerCase().includes(q.trim().toLowerCase()));

  const pick = (id: number | "") => { onChange(id); setOpen(false); setQ(""); };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex max-w-[16rem] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
      >
        <Building2 className="h-4 w-4 shrink-0 text-violet-500" aria-hidden="true" />
        <span className="truncate">{selected ? labelOf(selected) : "All Branches"}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <div className="mb-2 flex items-center rounded-lg border border-slate-200 px-2.5 py-2">
            <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search branches..."
              aria-label="Search branches"
              className="ml-2 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </div>

          <ul role="listbox" className="max-h-64 space-y-0.5 overflow-y-auto">
            <li>
              <button
                type="button"
                role="option"
                aria-selected={value === ""}
                onClick={() => pick("")}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                  value === "" ? "bg-violet-50 font-medium text-violet-700" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {value === "" ? <Check className="h-4 w-4" aria-hidden="true" /> : <span className="w-4" />}
                All Branches
              </button>
            </li>
            {filtered.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={value === b.id}
                  onClick={() => pick(b.id)}
                  className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                    value === b.id ? "bg-violet-50 font-medium text-violet-700" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {value === b.id
                    ? <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    : <span className="w-4 shrink-0" />}
                  {labelOf(b)}
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-3 py-4 text-center text-sm text-slate-400">No branches found</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */

export default function LeadsPage() {
  const role = sessionStorage.getItem("role") ?? "";
  const canEdit = role === "SUPER_ADMIN" || role === "ADMIN" || role === "WARDEN" || role === "CUSTOMER";
  const isCustomer = role === "CUSTOMER";
  const isSuperAdmin = role === "SUPER_ADMIN";

  // Message shown to admin / warden / customer (not to the super admin).
  const contactMessage = (hostelName: string, customerName: string, type: LeadType) => {
    const request = LEAD_TYPE_LABEL[type].toLowerCase(); // "call enquiry" / "whatsapp enquiry"
    return isCustomer ? (
      <>
        <strong>{SITE_NAME}:</strong> You registered a {request} for {hostelName} on the {SITE_NAME} website.
        See the details below.
      </>
    ) : (
      <>
        <strong>{SITE_NAME}:</strong> {customerName} registered a {request} for your hostel {hostelName} on
        the {SITE_NAME} website. See the details below.
      </>
    );
  };

  const [rows, setRows] = useState<Lead[]>([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const [branchId, setBranchId] = useState<number | "">("");
  const [branches, setBranches] = useState<BranchOption[]>([]);

  useEffect(() => {
    if (isCustomer) {
      // Customers can't list branches, so build the options from their own leads.
      fetchAllPages<Lead>((pg, sz) => fetchLeads({ page: pg, size: sz }))
        .then((all) => {
          const map = new Map<number, BranchOption>();
          all.forEach((l) => {
            if (l.branch?.id != null && !map.has(l.branch.id)) {
              map.set(l.branch.id, {
                id: l.branch.id,
                unitName: l.branch.name,
                hostelName: l.hostel.name,
              });
            }
          });
          setBranches(Array.from(map.values()));
        })
        .catch(() => setBranches([]));
    } else {
      getAllBranches().then(setBranches).catch(() => setBranches([]));
    }
  }, [isCustomer]);

  // debounce search typing
  useEffect(() => {
    const t = window.setTimeout(() => { setPage(0); setSearch(searchInput.trim()); }, 400);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchLeads({
        page,
        size,
        status: status || undefined,
        search: search || undefined,
        branchId: branchId === "" ? undefined : branchId,
      });
      setRows(res.content);
      setTotal(res.totalElements);
      setTotalPages(res.totalPages);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Could not load leads. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, size, status, search, branchId]);

  useEffect(() => { void load(); }, [load]);

  const changeStatus = async (id: number, next: LeadStatus) => {
    try {
      const updated = await updateLeadStatus(id, next);
      setRows((r) => r.map((l) => (l.leadId === id ? updated : l)));
      toast.success(`Status changed to ${statusLabel(next)}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Could not change the status. Try again.");
    }
  };

  const title = isCustomer ? "My enquiries" : "Leads";
  const hasFilters = Boolean(status || search || branchId !== "");

  /* The data row: avatar, name, phone | type + time | hostel + branch | status (+ expand for staff) */
  const renderSummaryRow = (l: Lead, open: boolean) => (
    <div
      onClick={() => { if (!isCustomer) setOpenId(open ? null : l.leadId); }}
      className={`grid grid-cols-1 gap-3 p-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-center md:gap-5 ${
        isCustomer ? "" : "cursor-pointer hover:bg-slate-50/70"
      }`}
    >
      {/* who */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
          {initials(l.customer.name)}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-semibold text-slate-900">{l.customer.name}</span>
          </div>
          <div className="text-sm text-slate-500">{l.customer.phone}</div>
        </div>
      </div>

      {/* type + submitted */}
      <div className="text-sm">
        <TypeBadge type={l.customer.leadType} />
        <div className="mt-1 flex items-center gap-1.5 text-slate-500">
          <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          {fmtDateTime(l.customer.submittedAt)}
        </div>
      </div>

      {/* where */}
      <div className="min-w-0 text-sm">
        <div className="truncate font-medium text-slate-800">{l.hostel.name}</div>
        <div className="mt-0.5 flex items-center gap-1.5 truncate text-slate-500">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          {[l.branch?.name && l.branch.name !== l.hostel.name ? l.branch.name : null, l.hostel.address]
            .filter(Boolean)
            .join(", ") || "-"}
        </div>
      </div>

      {/* status + expand */}
      <div className="flex items-center justify-between gap-3 md:justify-end" onClick={(e) => e.stopPropagation()}>
        {canEdit ? (
          <select
            aria-label={`Change status for ${l.customer.name}`}
            value={l.status}
            onChange={(e) => changeStatus(l.leadId, e.target.value as LeadStatus)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${STATUS_STYLE[l.status]}`}
          >
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        ) : (
          <StatusBadge status={l.status} />
        )}

        {!isCustomer && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? "Hide details" : "Show details"}
            onClick={() => setOpenId(open ? null : l.leadId)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <ChevronDown className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  const renderHostelCard = (l: Lead) => (
    <InfoCard icon={Building2} title="Hostel">
      <Field label="Name">
        <span className="font-semibold text-slate-900">{l.hostel.name}</span>
      </Field>
      <Field label="Address">
        {[l.hostel.address, l.hostel.city].filter(Boolean).join(", ") || "-"}
      </Field>
      {l.hostel.hostelCategory && <Field label="Category">{l.hostel.hostelCategory}</Field>}
      {l.hostel.ownerName && <Field label="Owner">{l.hostel.ownerName}</Field>}
      {l.branch && (
        <Field label="Branch">
          {l.branch.name}
          {l.branch.phone && (
            <a href={`tel:${l.branch.phone}`} className="block text-xs text-blue-600 hover:underline">
              {l.branch.phone}
            </a>
          )}
        </Field>
      )}
      {l.hostel.mapUrl && (
        <a
          href={l.hostel.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <MapPin className="h-4 w-4" aria-hidden="true" />
          Open in maps
        </a>
      )}
    </InfoCard>
  );

  return (
    <div className="space-y-5">
      {/* header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">
            {total} {total === 1 ? "record" : "records"}
            {hasFilters && " match your filters"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {branches.length > 0 && (
            <BranchFilter
              branches={branches}
              value={branchId}
              onChange={(id) => { setPage(0); setBranchId(id); }}
              showHostel={isSuperAdmin || isCustomer}
            />
          )}

          <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
            <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              aria-label="Search leads"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, phone or hostel"
              className="ml-2 w-52 bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
            {searchInput && (
              <button type="button" aria-label="Clear search" onClick={() => setSearchInput("")}>
                <X className="h-3.5 w-3.5 text-slate-400 hover:text-slate-600" />
              </button>
            )}
          </div>

          <select
            aria-label="Rows per page"
            value={size}
            onChange={(e) => { setPage(0); setSize(Number(e.target.value)); }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} per page</option>)}
          </select>
        </div>
      </div>

      {/* status filter */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filter by status">
        {[{ value: "", label: "All" }, ...LEAD_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))].map((chip) => {
          const active = status === chip.value;
          return (
            <button
              key={chip.value || "all"}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { setPage(0); setStatus(chip.value); }}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* list */}
      <div className="space-y-3">
        {loading && Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)}

        {!loading && rows.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <Phone className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              {hasFilters ? "No leads match these filters" : isCustomer ? "You have no enquiries yet" : "No leads yet"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {hasFilters
                ? "Clear the search or pick another status or branch."
                : isCustomer
                  ? "Open a hostel and tap Contact to call or WhatsApp the hostel."
                  : "Call and WhatsApp enquiries from your hostel page will appear here."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setStatus(""); setSearchInput(""); setBranchId(""); }}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!loading && rows.map((l) => {
          const open = openId === l.leadId;
          return (
            <article
              key={l.leadId}
              className={`overflow-hidden rounded-xl border bg-white transition-shadow ${
                open && !isCustomer ? "border-blue-200 shadow-sm" : "border-slate-200"
              }`}
            >
              {/* CUSTOMER: message first, then the data row */}
              {isCustomer && (
                <div className="border-b border-slate-100 bg-slate-50 px-4 py-4">
                  <MessageBanner>
                    {contactMessage(l.hostel.name, l.customer.name, l.customer.leadType)}
                  </MessageBanner>
                </div>
              )}

              {renderSummaryRow(l, open)}

              {/* details (staff only) */}
              {open && !isCustomer && (
                <div className="border-t border-slate-100 bg-slate-50 px-4 py-5 sm:px-5">
                  {!isSuperAdmin && (
                    <MessageBanner className="mb-4">
                      {contactMessage(l.hostel.name, l.customer.name, l.customer.leadType)}
                    </MessageBanner>
                  )}

                  <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${isSuperAdmin ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
                    {isSuperAdmin && (
                      <InfoCard icon={User} title="Lead">
                        <Field label="Name">
                          <span className="font-semibold text-slate-900">{l.customer.name}</span>
                        </Field>
                        <Field label="Phone">
                          <a
                            href={`tel:${l.customer.phone}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 font-medium text-blue-700 hover:bg-blue-100"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            {l.customer.phone}
                          </a>
                        </Field>
                        <Field label="Request">{LEAD_TYPE_LABEL[l.customer.leadType]}</Field>
                        <Field label="Submitted">{fmtDateTime(l.customer.submittedAt)}</Field>
                        {l.customer.account?.email && (
                          <Field label="Linked account">
                            <span className="break-all">{l.customer.account.email}</span>
                          </Field>
                        )}
                      </InfoCard>
                    )}

                    {renderHostelCard(l)}
                    <PeopleCard title="Admin" icon={UserCog} users={l.admins} />
                    <PeopleCard title="Warden" icon={ShieldCheck} users={l.wardens} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page === 0 || loading}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
          </button>
          <button
            type="button"
            disabled={page + 1 >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}