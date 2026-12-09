import api from "@/lib/api";
import {
  fetchAllPages,
  getHostelImagesBatch,
  getHostels,
  getPublicRoomTypesForHostel,
  getPublicStartingPrices,
} from "@/lib/store";
import { HostelImageDTO, PublicRoomTypeSummary } from "@/lib/types";

export interface PublicHostel {
  id: string | number;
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

/** Fetch all public hostels enriched with category profile, amenities, room types, gallery URLs, and starting prices. */
export async function fetchPublicHostels(): Promise<PublicHostel[]> {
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
          if (Array.isArray(prof.amenities) && prof.amenities.length > 0) {
            amenities = (prof.amenities as string[]).map((k) => AMENITY_LABEL[k] ?? k);
          }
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
