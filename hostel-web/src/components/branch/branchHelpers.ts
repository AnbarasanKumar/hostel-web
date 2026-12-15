import { emptyProfile, HostelProfileForm } from "@/components/HostelProfileFields";
import type { Branch } from "@/lib/types";

export interface BranchForm {
  unitName: string;
  state: string;
  district: string;
  area: string;
  location: string;
  phone: string;
  capacityBeds: string;
  profile: HostelProfileForm; // hostel type, maps link, about, amenities
}

export const EMPTY_FORM: BranchForm = {
  unitName: "",
  state: "",
  district: "",
  area: "",
  location: "",
  phone: "",
  capacityBeds: "",
  profile: emptyProfile(),
};

export const COLORS = [
  { color: "#8b5cf6", bg: "#f3e8ff" },
  { color: "#3b82f6", bg: "#eff6ff" },
  { color: "#22c55e", bg: "#dcfce7" },
  { color: "#f97316", bg: "#ffedd5" },
  { color: "#ec4899", bg: "#fce7f3" },
  { color: "#64748b", bg: "#f1f5f9" },
];

const MAP_URL_RE =
  /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*$/i;

/** Builds the Branch edit form from a Branch returned by the API. */
export const branchToForm = (b: Branch): BranchForm => ({
  unitName: b.unitName,
  state: b.state ?? "",
  district: b.district ?? "",
  area: b.location?.split(",")[0]?.trim() ?? "",
  location: b.location ?? "",
  phone: b.phone ?? "",
  capacityBeds: b.capacityBeds != null ? String(b.capacityBeds) : "",
  profile: {
    ...emptyProfile(),
    hostelCategory: (b.hostelCategory ?? "") as HostelProfileForm["hostelCategory"],
    mapUrl: b.mapUrl ?? "",
    description: b.description ?? "",
    amenities: b.amenities ?? [],
  },
});

/** Profile part of the create/update request body. */
export const buildProfilePayload = (p: HostelProfileForm) => ({
  hostelCategory: p.hostelCategory || undefined,
  mapUrl: p.mapUrl?.trim() || undefined,
  description: p.description?.trim() || undefined,
  amenities: p.amenities ?? [],
});

export const validateBranchForm = (
  f: BranchForm,
  hostelId: number | null | undefined,
  requireCapacity: boolean = true,
  requireCategory: boolean = true
): string | null => {
  const name = f.unitName.trim();
  if (!name) return "Branch name required";
  if (name.length < 2 || name.length > 100) {
    return "Unit name must be between 2 and 100 characters";
  }

  const location = f.location.trim();
  if (!location) return "Location is required";
  if (location.length < 2 || location.length > 150) {
    return "Location must be between 2 and 150 characters";
  }

  const phone = f.phone.trim();
  if (!phone) return "Contact phone is required";
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return "Phone must be a 10-digit number";
  }

  if (!hostelId || hostelId < 1) {
    return "No hostel is assigned to your account yet. Ask your Super Admin to assign one.";
  }

  const capacity = f.capacityBeds.trim();
  if (requireCapacity && capacity === "") return "Bed capacity is required";
  if (capacity !== "" && Number(capacity) < 0) {
    return "Capacity beds cannot be negative";
  }

  // ── Profile ──
  if (requireCategory && !f.profile.hostelCategory) {
    return "Select the hostel type (Ladies / Gents / Co-living)";
  }
  const mapUrl = f.profile.mapUrl?.trim() ?? "";
  if (mapUrl && !MAP_URL_RE.test(mapUrl)) {
    return "Enter a valid Google Maps link";
  }
  if ((f.profile.description?.length ?? 0) > 2000) {
    return "Description must be at most 2000 characters";
  }

  return null;
};