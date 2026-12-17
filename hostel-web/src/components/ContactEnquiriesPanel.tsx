import { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, GitBranch, MessageCircle, Phone, RefreshCw, Search, User } from "lucide-react";
import {
  CONTACT_ENQUIRIES_UPDATED_EVENT,
  ContactEnquiry,
  fetchContactEnquiries,
} from "@/lib/contactEnquiries";

interface BranchOption {
  id: number;
  unitName: string;
  hostelId?: number;
  hostelName?: string;
}

interface ContactEnquiriesPanelProps {
  scope: "SUPER_ADMIN" | "BRANCH";
  title?: string;
  subtitle?: string;
  hostelId?: number | string | null;
  branchId?: number | null;
  /** Optional list of branches for SuperAdmin branch filtering. */
  branches?: BranchOption[];
  compact?: boolean;
}

const formatTimestamp = (iso: string): string => {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

/** Displays branch-scoped or SuperAdmin-wide contact enquiries (Name & Mobile Number). */
export default function ContactEnquiriesPanel({
  scope,
  title = "Contact & WhatsApp Enquiries",
  subtitle,
  hostelId = null,
  branchId = null,
  branches = [],
  compact = false,
}: ContactEnquiriesPanelProps) {
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>("ALL");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchContactEnquiries({ scope, hostelId, branchId });
      setEnquiries(list);
    } finally {
      setLoading(false);
    }
  }, [scope, hostelId, branchId]);

  useEffect(() => {
    void loadEnquiries();
    const onUpdated = () => void loadEnquiries();
    window.addEventListener(CONTACT_ENQUIRIES_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(CONTACT_ENQUIRIES_UPDATED_EVENT, onUpdated);
  }, [loadEnquiries]);

  const branchChoices = useMemo(() => {
    const map = new Map<string, string>();
    branches.forEach((b) => map.set(String(b.id), b.unitName));
    enquiries.forEach((e) => {
      if (e.branchId != null) {
        const key = String(e.branchId);
        if (!map.has(key)) map.set(key, e.branchName || `Branch ${e.branchId}`);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [branches, enquiries]);

  const showBranchColumn = scope === "SUPER_ADMIN" || branchId == null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (
        scope === "SUPER_ADMIN" &&
        selectedBranchFilter !== "ALL" &&
        String(item.branchId ?? "") !== selectedBranchFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [item.userName, item.mobileNumber, item.branchName, item.hostelName, item.channel]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [enquiries, search, scope, selectedBranchFilter]);

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">{title}</h3>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {filtered.length}
            </span>
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, branch..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 outline-none focus:border-indigo-400 w-48 sm:w-56"
            />
          </div>

          {scope === "SUPER_ADMIN" && branchChoices.length > 0 && (
            <select
              value={selectedBranchFilter}
              onChange={(e) => setSelectedBranchFilter(e.target.value)}
              aria-label="Filter enquiries by branch"
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 outline-none focus:border-indigo-400"
            >
              <option value="ALL">All Branches</option>
              {branchChoices.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => void loadEnquiries()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading enquiries...</div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center space-y-1">
          <p className="text-sm font-semibold text-slate-700">No contact enquiries yet</p>
          <p className="text-xs text-slate-500">
            When a user submits their name &amp; mobile number before contacting or messaging via WhatsApp, it will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">User Name</th>
                <th className="py-3 px-4">Mobile Number</th>
                {showBranchColumn && <th className="py-3 px-4">Hostel &amp; Branch</th>}
                <th className="py-3 px-4">Via</th>
                <th className="py-3 px-4">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {(compact ? filtered.slice(0, 8) : filtered).map((row) => {
                const digits = row.mobileNumber.replace(/\D/g, "");
                const waDigits = digits.length === 10 ? `91${digits}` : digits;
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <User className="w-3.5 h-3.5" />
                        </span>
                        <span>{row.userName}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <a
                          href={`tel:${row.mobileNumber}`}
                          className="font-bold text-slate-800 hover:text-indigo-600"
                        >
                          {row.mobileNumber}
                        </a>
                        {waDigits.length >= 10 && (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Reply on WhatsApp"
                            className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100"
                          >
                            <MessageCircle className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    {showBranchColumn && (
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="inline-flex items-center gap-1 font-semibold text-slate-800">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>{row.hostelName || "Hostel"}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] font-bold text-indigo-600">
                            <GitBranch className="w-3 h-3" />
                            <span>{row.branchName || "Main Branch"}</span>
                          </div>
                        </div>
                      </td>
                    )}
                    <td className="py-3 px-4">
                      {row.channel === "WHATSAPP" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                          <Phone className="w-3 h-3" />
                          <span>Call</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatTimestamp(row.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
