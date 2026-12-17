import api from "@/lib/api";

export type ContactChannel = "CALL" | "WHATSAPP";

export interface ContactEnquiry {
  id: string;
  userName: string;
  mobileNumber: string;
  channel: ContactChannel;
  hostelId: number | string;
  hostelName: string;
  branchId: number | null;
  branchName: string;
  location?: string;
  createdAt: string;
}

export interface SubmitContactEnquiryInput {
  userName: string;
  mobileNumber: string;
  channel: ContactChannel;
  hostelId: number | string;
  hostelName: string;
  branchId?: number | null;
  branchName?: string | null;
  location?: string | null;
}

const STORAGE_KEY = "zs_contact_enquiries_v1";
export const CONTACT_ENQUIRIES_UPDATED_EVENT = "zs:contact-enquiries-updated";

const readLocalEnquiries = (): ContactEnquiry[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ContactEnquiry[]) : [];
  } catch {
    return [];
  }
};

const writeLocalEnquiries = (items: ContactEnquiry[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 500)));
  } catch {
    /* ignore quota errors */
  }
};

/** Normalize a raw API row into a typed ContactEnquiry. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toEnquiry = (row: any): ContactEnquiry => ({
  id: String(row.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
  userName: String(row.userName ?? row.name ?? "").trim(),
  mobileNumber: String(row.mobileNumber ?? row.phone ?? row.mobile ?? "").trim(),
  channel: String(row.channel ?? "CALL").toUpperCase() === "WHATSAPP" ? "WHATSAPP" : "CALL",
  hostelId: row.hostelId ?? "",
  hostelName: String(row.hostelName ?? "").trim(),
  branchId: row.branchId != null ? Number(row.branchId) : row.unitId != null ? Number(row.unitId) : null,
  branchName: String(row.branchName ?? row.unitName ?? row.hostelName ?? "").trim(),
  location: row.location ? String(row.location) : undefined,
  createdAt: String(row.createdAt ?? new Date().toISOString()),
});

const matchesScope = (
  item: ContactEnquiry,
  filter?: { hostelId?: number | string | null; branchId?: number | null }
): boolean => {
  if (!filter) return true;
  if (filter.branchId != null && filter.branchId > 0) {
    return Number(item.branchId) === Number(filter.branchId);
  }
  if (filter.hostelId != null && String(filter.hostelId) !== "") {
    return String(item.hostelId) === String(filter.hostelId);
  }
  return true;
};

/**
 * Submit a visitor's Name + Mobile Number lead before Contact/WhatsApp.
 * Posts to `/public/contact-enquiries` when available and caches locally so
 * SuperAdmin and the contacted branch always reflect the submission immediately.
 */
export async function submitContactEnquiry(
  input: SubmitContactEnquiryInput
): Promise<{ enquiry: ContactEnquiry; savedRemote: boolean }> {
  const cleanName = input.userName.trim();
  const cleanPhone = input.mobileNumber.trim();
  const branchId = input.branchId != null ? Number(input.branchId) : null;
  const branchName = (input.branchName || input.hostelName || "").trim();

  const payload = {
    userName: cleanName,
    mobileNumber: cleanPhone,
    channel: input.channel,
    hostelId: Number(input.hostelId) || input.hostelId,
    hostelName: input.hostelName.trim(),
    branchId,
    unitId: branchId,
    branchName,
    location: input.location?.trim() || undefined,
  };

  let created: ContactEnquiry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userName: cleanName,
    mobileNumber: cleanPhone,
    channel: input.channel,
    hostelId: input.hostelId,
    hostelName: input.hostelName.trim(),
    branchId,
    branchName,
    location: input.location?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  // Persist locally immediately so SuperAdmin & Branch views reflect the enquiry without delay
  const existingBefore = readLocalEnquiries();
  writeLocalEnquiries([created, ...existingBefore.filter((e) => e.id !== created.id)]);
  window.dispatchEvent(new CustomEvent(CONTACT_ENQUIRIES_UPDATED_EVENT, { detail: created }));

  let savedRemote = false;
  try {
    const res = await api.post("/public/contact-enquiries", payload);
    const data = res.data?.data ?? res.data;
    if (data && typeof data === "object" && data.id != null) {
      const serverItem = toEnquiry({ ...payload, ...data });
      const current = readLocalEnquiries();
      writeLocalEnquiries([
        serverItem,
        ...current.filter((e) => e.id !== created.id && e.id !== serverItem.id),
      ]);
      created = serverItem;
      window.dispatchEvent(new CustomEvent(CONTACT_ENQUIRIES_UPDATED_EVENT, { detail: created }));
    }
    savedRemote = true;
  } catch {
    /* Backend endpoint may not be deployed yet; local store keeps leads visible. */
  }

  return { enquiry: created, savedRemote };
}

/**
 * Fetch contact enquiries for SuperAdmin (unfiltered) or scoped to a hostel/branch.
 */
export async function fetchContactEnquiries(filter?: {
  scope?: "SUPER_ADMIN" | "BRANCH";
  hostelId?: number | string | null;
  branchId?: number | null;
}): Promise<ContactEnquiry[]> {
  const endpoint =
    filter?.scope === "SUPER_ADMIN"
      ? "/super-admin/contact-enquiries"
      : "/contact-enquiries";

  const params: Record<string, string | number> = {};
  if (filter?.branchId != null && filter.branchId > 0) params.branchId = filter.branchId;
  if (filter?.hostelId != null && String(filter.hostelId) !== "") params.hostelId = filter.hostelId;

  let remoteRows: ContactEnquiry[] = [];
  try {
    const res = await api.get(endpoint, { params });
    const raw = res.data?.data ?? res.data;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : [];
    remoteRows = list.map(toEnquiry);
  } catch {
    /* Fall back cleanly to locally captured enquiries when API endpoint is unavailable. */
  }

  const localRows = readLocalEnquiries().filter((item) => matchesScope(item, filter));
  const merged = new Map<string, ContactEnquiry>();

  for (const row of remoteRows) {
    if (matchesScope(row, filter)) merged.set(row.id, row);
  }
  for (const row of localRows) {
    const duplicate = Array.from(merged.values()).some(
      (r) =>
        r.id === row.id ||
        (r.mobileNumber === row.mobileNumber &&
          String(r.branchId ?? "") === String(row.branchId ?? "") &&
          Math.abs(new Date(r.createdAt).getTime() - new Date(row.createdAt).getTime()) < 60_000)
    );
    if (!duplicate) merged.set(row.id, row);
  }

  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
