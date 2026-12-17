// src/pages/LeadsPage.tsx
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ChevronLeft, ChevronRight, ChevronDown, Search, X, Phone, Building2,
  UserCog, ShieldCheck, User, CalendarDays, Clock, MapPin, Info,
} from "lucide-react";
import { fetchLeads, updateLeadStatus } from "@/lib/store";
import type { Lead, LeadStatus, LeadUser } from "@/lib/types";
import { LEAD_STATUSES } from "@/lib/types";

/* ───────────────────────── status look ───────────────────────── */

const STATUS_STYLE: Record<LeadStatus, string> = {
  NEW: "bg-blue-50 text-blue-700 ring-blue-200",
  CONTACTED: "bg-amber-50 text-amber-700 ring-amber-200",
  VISIT_DONE: "bg-violet-50 text-violet-700 ring-violet-200",
  CONVERTED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
};

const STATUS_DOT: Record<LeadStatus, string> = {
  NEW: "bg-blue-500",
  CONTACTED: "bg-amber-500",
  VISIT_DONE: "bg-violet-500",
  CONVERTED: "bg-emerald-500",
  CANCELLED: "bg-slate-400",
};

const statusLabel = (s: string) =>
  s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ");

const PAGE_SIZES = [10, 20, 50, 100];

// Website name shown at the start of the lead message.
const SITE_NAME = "ZayoStays";

/* ───────────────────────── date helpers ───────────────────────── */

// "2026-12-17" must be read as a local date, not UTC midnight.
const parseDate = (d?: string | null): Date | null => {
  if (!d) return null;
  const date = new Date(d.length === 10 ? `${d}T00:00:00` : d);
  return Number.isNaN(date.getTime()) ? null : date;
};

const fmtDay = (d?: string | null) => {
  const date = parseDate(d);
  return date
    ? date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : "-";
};

const fmtDateTime = (d?: string | null) => {
  const date = parseDate(d);
  return date ? date.toLocaleString("en-IN") : "-";
};

const relativeDay = (d?: string | null): string | null => {
  const date = parseDate(d);
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((date.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff > 1) return `In ${diff} days`;
  if (diff === -1) return "Yesterday";
  return `${-diff} days ago`;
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

/* ───────────────────────── page ───────────────────────── */

export default function LeadsPage() {
  const role = sessionStorage.getItem("role") ?? "";
  const canEdit = role === "SUPER_ADMIN" || role === "ADMIN" || role === "WARDEN";
  const isCustomer = role === "CUSTOMER";
  const isSuperAdmin = role === "SUPER_ADMIN";

  // Message shown to admin / warden / customer (not to the super admin).
  const contactMessage = (hostelName: string, customerName: string) =>
    isCustomer ? (
      <>
        <strong>{SITE_NAME}:</strong> Your lead has been registered with {hostelName}.
        Please contact the details below.
      </>
    ) : (
      <>
        <strong>{SITE_NAME}:</strong> {customerName} has registered a lead on your hostel {hostelName}.
        Please contact them using the details below.
      </>
    );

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

  // debounce search typing
  useEffect(() => {
    const t = window.setTimeout(() => { setPage(0); setSearch(searchInput.trim()); }, 400);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchLeads({ page, size, status: status || undefined, search: search || undefined });
      setRows(res.content);
      setTotal(res.totalElements);
      setTotalPages(res.totalPages);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Could not load leads. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, size, status, search]);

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

  const title = isCustomer ? "My reservations" : "Leads";
  const hasFilters = Boolean(status || search);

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
            <CalendarDays className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              {hasFilters ? "No leads match these filters" : isCustomer ? "You have no reservations yet" : "No leads yet"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {hasFilters
                ? "Clear the search or pick another status."
                : isCustomer
                  ? "Open a hostel and choose Book Visit to reserve a tour."
                  : "New tour bookings and pre-registrations will appear here."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setStatus(""); setSearchInput(""); }}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!loading && rows.map((l) => {
          const open = openId === l.leadId;
          const when = relativeDay(l.customer.visitDate);
          return (
            <article
              key={l.leadId}
              className={`overflow-hidden rounded-xl border bg-white transition-shadow ${
                open ? "border-blue-200 shadow-sm" : "border-slate-200"
              }`}
            >
              {/* summary row */}
              <div
                onClick={() => setOpenId(open ? null : l.leadId)}
                className="grid cursor-pointer grid-cols-1 gap-3 p-4 hover:bg-slate-50/70 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-center md:gap-5"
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

                {/* when */}
                <div className="text-sm">
                  <div className="flex items-center gap-1.5 font-medium text-slate-800">
                    <CalendarDays className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {fmtDay(l.customer.visitDate)}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-slate-500">
                    <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {l.customer.timeSlot ?? "No time chosen"}
                    {when && <span className="text-slate-400">· {when}</span>}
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
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-label={open ? "Hide details" : "Show details"}
                    onClick={() => setOpenId(open ? null : l.leadId)}
                    className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <ChevronDown className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* details */}
              {open && (
                <div className="border-t border-slate-100 bg-slate-50 px-4 py-5 sm:px-5">
                  {/* message for admin / warden / customer */}
                  {!isSuperAdmin && (
                    <div className="mb-4 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p>{contactMessage(l.hostel.name, l.customer.name)}</p>
                      </div>
                    </div>
                  )}

                  {!isCustomer && (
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
                      <Field label="Request">
                        {l.customer.leadType === "BOOK_TOUR" ? "Tour booking" : "Pre-registration"}
                      </Field>
                      <Field label="Visit">
                        {fmtDay(l.customer.visitDate)}{l.customer.timeSlot ? `, ${l.customer.timeSlot}` : ""}
                      </Field>
                      <Field label="Submitted">{fmtDateTime(l.customer.submittedAt)}</Field>
                      {l.customer.account?.email && (
                        <Field label="Linked account">
                          <span className="break-all">{l.customer.account.email}</span>
                        </Field>
                      )}
                    </InfoCard>
                    )}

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
                          {l.branch.phone && <div className="text-xs text-slate-500">{l.branch.phone}</div>}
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

                    <PeopleCard title="Admin" icon={UserCog} users={l.admins} />
                    <PeopleCard title="Warden" icon={ShieldCheck} users={l.wardens} />
                  </div>
                  )}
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