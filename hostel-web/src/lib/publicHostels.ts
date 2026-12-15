import api from "@/lib/api";
import {
  fetchAllPages,
  getAllBranches,
  getHostelImagesBatch,
  getHostels,
  getPublicRoomTypesForHostel,
  getPublicStartingPrices,
} from "@/lib/store";
import { HostelImageDTO, PublicRoomTypeSummary } from "@/lib/types";

export interface PublicHostel {
  id: string | number;
  /** Set when this card represents one branch (unit) of the hostel. */
  branchId?: number | null;
  /** Raw branch/unit name, e.g. "Brindhavanam Hi-Tech Gents Hostel - RPM". */
  branchName?: string;
  name: string;
  type?: "GENTS" | "LADIES" | "CO-LIVING";
  location?: string;
  city?: string;
  address?: string;
  startingPrice?: number;
  rating?: number;
  reviewsCount?: number;
  image?: string;
  gallery?: string[];
  description?: string;
  amenities?: string[];
  mapUrl?: string | null;
  roomTypes?: PublicRoomTypeSummary[];
}

export const HOSTEL_TYPE_LABELS: Record<string, string> = {
  LADIES: "Ladies Residence",
  GENTS: "Gents Residence",
  "CO-LIVING": "Co-Living Suites",
};

export const HOSTEL_TYPE_BADGE_CLASSES: Record<string, string> = {
  LADIES: "bg-[#FFE8E8]/95 text-[#D13B3B] border-[#FECACA]",
  GENTS: "bg-[#FEF3C7]/95 text-[#B45309] border-[#FDE68A]",
  "CO-LIVING": "bg-[#DEF4FC]/95 text-[#007EB0] border-[#CAF1FF]",
};

export const AMENITY_LABEL: Record<string, string> = {
  CCTV: "CCTV Surveillance",
  WIFI: "Wi-Fi",
  MEALS: "3-Time Meal Food",
  PARKING: "Parking Facility",
  WATER: "24/7 Water Supply",
  SECURITY: "24/7 Security",
  WASHING_MACHINE: "Washing Machine",
  POWER_BACKUP: "Power Backup",
  HOUSEKEEPING: "Housekeeping",
  STUDY_AREA: "Study Area",
  ATTACHED_BATHROOM: "Attached Bathroom",
  LIFT: "Lift Facility",
};

export const DEFAULT_HOSTEL_IMAGE = "/images/pathway-management.jpg";

/** Normalize DB/API hostel category variants into UI filter keys. */
export const normalizeHostelType = (v?: string | null): PublicHostel["type"] | undefined => {
  if (!v) return undefined;
  const t = v.toUpperCase().trim().replace(/[\s_]+/g, "-");
  return t === "GENTS" || t === "LADIES" || t === "CO-LIVING" ? t : undefined;
};

/** Amenities arrive as ["CCTV","WIFI"] or as "CCTV,WIFI". Returns display labels. */
export const amenityLabels = (raw: unknown): string[] =>
  (Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(",") : [])
    .map((s) => String(s).trim())
    .filter(Boolean)
    .map((k) => AMENITY_LABEL[k] ?? k);

const FALLBACK_KIND: Record<string, string> = {
  LADIES: "ladies residence",
  GENTS: "gents residence",
  "CO-LIVING": "co-living residence",
};

/** Generate a consistent residence overview blurb when the owner hasn't provided one. */
export const getHostelBlurb = (h: PublicHostel): string => {
  const own = (h.description ?? "").trim();
  if (own) return own;
  const place = h.location || h.city;
  const kind = (h.type && FALLBACK_KIND[h.type]) || "residence";
  return `${h.name} is a ${kind}${place ? ` in ${place}` : ""} with clean, comfortable rooms, Wi-Fi, daily housekeeping and a safe, friendly environment. Transparent monthly pricing and easy move-in — book a visit to see it in person.`;
};

/** Resolve backend-relative image paths into absolute URLs using the configured API origin. */
export const resolvePublicImageUrl = (url?: string | null): string | null => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = api.defaults.baseURL || "";
  let origin: string;
  try {
    origin = new URL(base, window.location.origin).origin;
  } catch {
    origin = window.location.origin;
  }
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

/** Stable React key / identity for a card (hostel-level or branch-level). */
export const getPublicCardKey = (h: PublicHostel): string =>
  `${h.id}-${h.branchId ?? "hostel"}`;

/** Details page URL for a card; carries the branch when the card is a branch.
 *  The details page reads `?branch=`. */
export const getPublicPropertyPath = (h: PublicHostel): string =>
  h.branchId ? `/property/${h.id}?branch=${h.branchId}` : `/property/${h.id}`;

/** Fetch all public hostels enriched with category profile, amenities, room types, gallery URLs, and starting prices. */
const PUBLIC_DIRECTORY_CACHE_MS = 30_000;
let publicDirectoryCache: { expiresAt: number; data: PublicHostel[] } | undefined;
let publicDirectoryRequest: Promise<PublicHostel[]> | undefined;

export async function fetchPublicHostels(): Promise<PublicHostel[]> {
  if (publicDirectoryCache && publicDirectoryCache.expiresAt > Date.now()) {
    return publicDirectoryCache.data;
  }
  if (publicDirectoryRequest) return publicDirectoryRequest;

  publicDirectoryRequest = loadPublicHostels();
  try {
    const data = await publicDirectoryRequest;
    publicDirectoryCache = { data, expiresAt: Date.now() + PUBLIC_DIRECTORY_CACHE_MS };
    return data;
  } finally {
    publicDirectoryRequest = undefined;
  }
}

async function loadPublicHostels(): Promise<PublicHostel[]> {
  const rawList = await fetchAllPages<PublicHostel>(
    (pg, size) => getHostels(pg, size),
    10
  );

  const hList: PublicHostel[] = await Promise.all(
    rawList.map(async (h) => {
      const rawCategory = h as PublicHostel & {
        hostelCategory?: string;
        hostel_category?: string;
      };
      let type = normalizeHostelType(
        (h.type as string | undefined) ??
          rawCategory.hostelCategory ??
          rawCategory.hostel_category
      );
      let description = h.description;
      let amenities = h.amenities;
      let mapUrl = h.mapUrl ?? null;

      try {
        const res = await api.get(`/hostels/${h.id}/profile`);
        const prof = res.data?.data;
        if (prof) {
          type = type || normalizeHostelType(prof.hostelCategory);
          description = prof.description || description;
          const labels = amenityLabels(prof.amenities);
          if (labels.length > 0) amenities = labels;
          mapUrl = prof.mapUrl || mapUrl;
        }
      } catch {
        /* profile is optional */
      }

      let roomTypes = h.roomTypes;
      try {
        roomTypes = await getPublicRoomTypesForHostel(h.id);
      } catch {
        /* room types are optional */
      }

      return {
        ...h,
        type,
        description,
        amenities,
        mapUrl,
        roomTypes,
      };
    })
  );

  let imagesByHostelId: Record<number, HostelImageDTO[]> = {};
  try {
    imagesByHostelId = await getHostelImagesBatch(hList.map((h) => Number(h.id)));
  } catch (err) {
    console.error("[publicHostels] getHostelImagesBatch failed", err);
  }

  let minPriceByHostelId: Record<number, number> = {};
  try {
    minPriceByHostelId = await getPublicStartingPrices(hList.map((h) => Number(h.id)));
  } catch (err) {
    console.error("[publicHostels] getPublicStartingPrices failed", err);
  }

  return hList.map((h) => {
    const images = imagesByHostelId[Number(h.id)];
    const minPrice = minPriceByHostelId[Number(h.id)];
    const derivedMin =
      minPrice != null
        ? minPrice
        : h.roomTypes && h.roomTypes.length > 0
          ? Math.min(...h.roomTypes.map((r) => r.price).filter((p) => p > 0))
          : undefined;
    const withPrice =
      derivedMin != null && Number.isFinite(derivedMin)
        ? { ...h, startingPrice: derivedMin }
        : h;

    if (!images || images.length === 0) return withPrice;

    const primary = images.find((img) => img.isPrimary) ?? images[0];
    const gallery = images
      .map((img) => resolvePublicImageUrl(img.imageUrl))
      .filter((u): u is string => !!u);

    return {
      ...withPrice,
      image: resolvePublicImageUrl(primary.imageUrl) || withPrice.image,
      gallery,
    };
  });
}

/**
 * One card PER BRANCH (unit), like the home page.
 *
 * Each hostel is expanded into its branches. A branch card keeps the hostel's
 * images, but uses the BRANCH's own profile (type, description, amenities,
 * map link) when it has one, and falls back to the hostel's otherwise. It also
 * gets its own name, location, room types and starting price
 * (from getPublicRoomTypesForHostel(hostelId, branchId)).
 *
 * A hostel with no branches stays as a single hostel-level card. If the
 * branches request fails (e.g. /units needs a login), the hostel-level list is
 * returned, so the page never ends up empty.
 */
let publicBranchDirectoryCache: { expiresAt: number; data: PublicHostel[] } | undefined;
let publicBranchDirectoryRequest: Promise<PublicHostel[]> | undefined;

export async function fetchPublicBranchHostels(): Promise<PublicHostel[]> {
  if (publicBranchDirectoryCache && publicBranchDirectoryCache.expiresAt > Date.now()) {
    return publicBranchDirectoryCache.data;
  }
  if (publicBranchDirectoryRequest) return publicBranchDirectoryRequest;

  publicBranchDirectoryRequest = loadPublicBranchHostels();
  try {
    const data = await publicBranchDirectoryRequest;
    publicBranchDirectoryCache = { data, expiresAt: Date.now() + PUBLIC_DIRECTORY_CACHE_MS };
    return data;
  } finally {
    publicBranchDirectoryRequest = undefined;
  }
}

async function loadPublicBranchHostels(): Promise<PublicHostel[]> {
  const hostels = await fetchPublicHostels();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let branches: any[] = [];
  try {
    branches = await getAllBranches();
  } catch (err) {
    console.error("[publicHostels] getAllBranches failed, using hostel-level cards", err);
    return hostels;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const branchesByHostel = new Map<string, any[]>();
  branches.forEach((b) => {
    const hid = String(b?.hostelId ?? "");
    if (!hid) return;
    const list = branchesByHostel.get(hid) ?? [];
    list.push(b);
    branchesByHostel.set(hid, list);
  });

  const groups = await Promise.all(
    hostels.map(async (h): Promise<PublicHostel[]> => {
      const own = branchesByHostel.get(String(h.id)) ?? [];
      if (own.length === 0) return [{ ...h, branchId: null }];

      return Promise.all(
        own.map(async (b): Promise<PublicHostel> => {
          let roomTypes: PublicRoomTypeSummary[] = [];
          try {
            roomTypes = await getPublicRoomTypesForHostel(h.id, b.id);
          } catch (err) {
            console.error(`[publicHostels] room types failed for branch ${b.id}`, err);
          }

          const prices = roomTypes
            .map((rt) => rt.price)
            .filter((p) => typeof p === "number" && p > 0);
          const startingPrice = prices.length ? Math.min(...prices) : undefined;

          const unitName: string = (b.unitName || b.name || "").trim();
          // "Hostel - Branch", the same label the home page shows
          const name =
            unitName && !unitName.toLowerCase().startsWith(String(h.name).toLowerCase())
              ? `${h.name} - ${unitName}`
              : unitName || h.name;

          const branchAmenities = amenityLabels(b.amenities);

          return {
            ...h,
            branchId: Number(b.id),
            branchName: unitName,
            name,
            location: b.location || b.area || b.address || h.location,
            city: b.city || h.city,
            address: b.address || h.address,
            // Branch profile first, hostel profile as the fallback
            type: normalizeHostelType(b.hostelCategory) || h.type,
            description: b.description || h.description,
            amenities: branchAmenities.length > 0 ? branchAmenities : h.amenities,
            mapUrl: b.mapUrl || h.mapUrl,
            roomTypes,
            startingPrice,
          };
        })
      );
    })
  );

  return groups.flat();
}
