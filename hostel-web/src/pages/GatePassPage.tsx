import { useEffect, useState } from "react";
import { Plus, Search, RefreshCw, X } from "lucide-react";
import { fetchGatePasses, fetchAllPages, createGatePass, decideGatePass, downloadGatePass } from "@/lib/store";
import type { GatePass } from "@/lib/types";
import { getUserRole } from "@/lib/auth";

const SIZE = 10;
const EMPTY = { reason: "", outTime: "", returnTime: "" };
const BADGE = {
  PENDING: "bg-amber-50 text-amber-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
};
const when = (v: string) => new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const field = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500";
const primary = "rounded-xl bg-[#5200ff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

export default function GatePassPage() {
  const isTenant = getUserRole() === "TENANT";
  const [rows, setRows] = useState<GatePass[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Loads every record so that search and status filter cover all pages.
  const load = async () =>
    setRows(await fetchAllPages<GatePass>((p, s) => fetchGatePasses(isTenant, p, s)));

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try { await action(); }
    catch (e: any) { setError(e.response?.data?.message ?? "Something went wrong"); }
    finally { setBusy(false); }
  };
  useEffect(() => { void run(load); }, []);

  const submit = () => run(async () => {
    await createGatePass(form);
    setForm(EMPTY);
    setOpen(false);
    setPage(1);
    await load();
  });

  const decide = (id: number, approve: boolean) => {
    const remarks = approve ? "" : window.prompt("Reason for rejecting");
    if (remarks === null) return;
    void run(async () => {
      await decideGatePass(id, approve, remarks);
      await load();
    });
  };

  const q = search.trim().toLowerCase();
  const filtered = rows.filter((r) =>
    (status === "all" || r.status === status) &&
    `${r.id} ${r.tenantName} ${r.roomNumber} ${r.reason}`.toLowerCase().includes(q));
  const pages = Math.max(1, Math.ceil(filtered.length / SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * SIZE;
  const shown = filtered.slice(start, start + SIZE);
  const heads = ["ID", ...(isTenant ? [] : ["Tenant", "Room"]), "Reason", "Out time", "Return time", "Status", "Action"];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 className="font-semibold text-slate-900">{isTenant ? "My Gate Passes" : "All Gate Passes"}</h2>
        {isTenant && (
          <button className={`${primary} flex items-center gap-2`} onClick={() => { setError(""); setOpen(true); }}>
            <Plus className="h-4 w-4" /> Request Gate Pass
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative">
          <input className={`${field} w-56 pr-9`} placeholder="Search gate passes..." aria-label="Search gate passes"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>
        <select className={`${field} w-40`} aria-label="Status" value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="all">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <button className="ml-auto flex items-center gap-2 text-sm text-slate-600"
          onClick={() => { setSearch(""); setStatus("all"); setPage(1); }}>
          <RefreshCw className="h-4 w-4" /> Clear Filters
        </button>
      </div>

      {error && !open && <p role="alert" className="px-4 pb-3 text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>{heads.map((h) => <th key={h} className="whitespace-nowrap px-5 py-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-t border-slate-100 align-top">
                <td className="px-5 py-3">{r.id}</td>
                {!isTenant && <><td className="px-5 py-3">{r.tenantName}</td><td className="px-5 py-3">{r.roomNumber}</td></>}
                <td className="min-w-[180px] max-w-xs break-words px-5 py-3">{r.reason}</td>
                <td className="px-5 py-3">{when(r.outTime)}</td>
                <td className="px-5 py-3">{when(r.returnTime)}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span>
                  {r.remarks && <p className="mt-1 text-xs text-slate-500">{r.remarks}</p>}
                </td>
                <td className="whitespace-nowrap px-5 py-3 font-medium">
                  {!isTenant && r.status === "PENDING" && (
                    <>
                      <button disabled={busy} className="mr-3 text-emerald-600" onClick={() => decide(r.id, true)}>Approve</button>
                      <button disabled={busy} className="text-red-600" onClick={() => decide(r.id, false)}>Reject</button>
                    </>
                  )}
                  {r.status === "APPROVED" && (
                    <button disabled={busy} className="text-indigo-600" onClick={() => run(() => downloadGatePass(r.id))}>Download PDF</button>
                  )}
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={heads.length} className="px-5 py-6 text-center text-slate-500">
                {busy ? "Loading..." : "No gate passes found."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500">
        <span>Showing {shown.length ? start + 1 : 0} to {start + shown.length} of {filtered.length} gate passes</span>
        <div className="flex items-center gap-2">
          <button aria-label="Previous page" className={field} disabled={current === 1} onClick={() => setPage(current - 1)}>&lt;</button>
          <span className={primary}>{current}</span>
          <button aria-label="Next page" className={field} disabled={current === pages} onClick={() => setPage(current + 1)}>&gt;</button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div role="dialog" aria-modal="true" aria-label="Request Gate Pass" className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Request Gate Pass</h3>
              <button aria-label="Close" onClick={() => setOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <textarea className={`${field} w-full`} rows={3} maxLength={300} placeholder="Reason for going out"
              value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            {(["outTime", "returnTime"] as const).map((k) => (
              <label key={k} className="block text-xs text-slate-500">
                {k === "outTime" ? "Out time" : "Return time"}
                <input type="datetime-local" className={`${field} w-full`} value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </label>
            ))}
            <button className={`${primary} w-full`} onClick={submit}
              disabled={busy || !form.reason.trim() || !form.outTime || !form.returnTime}>Submit request</button>
          </div>
        </div>
      )}
    </div>
  );
}