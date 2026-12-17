import {
  ArrowUpDown, Bath, BedDouble, BookOpen, Cctv, DoorClosed, Droplets, Dumbbell,
  Fingerprint, ParkingCircle, Refrigerator, ShieldCheck, Snowflake, Sparkles, Tv,
  UtensilsCrossed, WashingMachine, Wifi, Zap, type LucideIcon,
} from "lucide-react";
import { DEFAULT_HOSTEL_IMAGE, type PublicHostel as Hostel } from "@/lib/publicHostels";

export type RoomType = NonNullable<Hostel["roomTypes"]>[number];
export type HostelWithMap = Hostel & { mapUrl?: string | null };

export const AMENITY_ICON: Record<string, LucideIcon> = {
  Parking: ParkingCircle, Refrigerator, "Power Backup": Zap, Almirah: DoorClosed,
  "Bed Sheet": BedDouble, CCTV: Cctv, "House Keeping": Sparkles, Bathroom: Bath,
  Wash: WashingMachine, AC: Snowflake, Wifi, Pillow: BedDouble, Lift: ArrowUpDown,
  "Drinking Water": Droplets, "CCTV Surveillance": Cctv, "Wi-Fi": Wifi,
  "3-Time Meal Food": UtensilsCrossed, "Parking Facility": ParkingCircle,
  "24/7 Water Supply": Droplets, "24/7 Security": ShieldCheck,
  "Washing Machine": WashingMachine, Housekeeping: Sparkles, "Study Area": BookOpen,
  "Attached Bathroom": Bath, "Lift Facility": ArrowUpDown, "TV / Common Room": Tv,
  Gym: Dumbbell, "Biometric Entry": Fingerprint,
};

/** The API may send amenities as ["CCTV","WIFI"] or as "CCTV,WIFI". */
export const parseAmenities = (v: unknown): string[] =>
  (Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [])
    .map((s) => String(s).trim())
    .filter(Boolean);

/** One physical branch (unit) of a hostel, including its own public profile. */
export interface BranchInfo {
  phone: string;
  id: number;
  hostelId: number;
  name: string;
  hostelName: string;
  location?: string;
  district?: string;
  state?: string;
  mapUrl?: string | null;
  description?: string;
  hostelCategory?: string;
  amenities: string[]; // raw keys, e.g. "WIFI"
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const toBranchInfo = (b: any): BranchInfo => ({
  id: Number(b.id),
  hostelId: Number(b.hostelId),
  name: b.unitName ?? b.name ?? "",
  hostelName: b.hostelName ?? "",
  location: b.location ?? undefined,
  district: b.district ?? undefined,
  state: b.state ?? undefined,
  mapUrl: b.mapUrl ?? null,
  description: b.description ?? undefined,
  hostelCategory: b.hostelCategory ?? undefined,
  amenities: parseAmenities(b.amenities),
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export const joinName = (hostelName: string, branchName: string) =>
  branchName && branchName !== hostelName ? `${hostelName} - ${branchName}` : hostelName;

export interface NearbyItem {
  key: string; href: string; title: string; subtitle?: string; image: string; price?: number;
}

/** Other branches in the same city (falls back to other hostels when there is no branch data). */
export function buildNearby(args: {
  branches: BranchInfo[]; allHostels: Hostel[]; activeBranchId?: number; hostelId?: string; city?: string;
}): NearbyItem[] {
  const { branches, allHostels, activeBranchId, hostelId, city } = args;
  const sameHostel = (h: string | number) => String(h) === String(hostelId);

  if (branches.length > 0) {
    return branches
      .filter((b) => (activeBranchId != null ? b.id !== activeBranchId : !sameHostel(b.hostelId)))
      .filter((b) => {
        const area = b.district || b.location;
        return city && area ? area === city : true;
      })
      .slice(0, 4)
      .map((b) => {
        const parent = allHostels.find((h) => String(h.id) === String(b.hostelId));
        return {
          key: `b-${b.id}`,
          href: `/property/${b.hostelId}?branch=${b.id}`,
          title: joinName(b.hostelName || parent?.name || "", b.name),
          subtitle: b.location || b.district,
          image: parent?.image || DEFAULT_HOSTEL_IMAGE,
          price: parent?.startingPrice || undefined,
        };
      });
  }
  return allHostels
    .filter((h) => !sameHostel(h.id) && (h.city && city ? h.city === city : true))
    .slice(0, 4)
    .map((h) => ({
      key: `h-${h.id}`,
      href: `/property/${h.id}`,
      title: h.name,
      subtitle: h.location || h.city,
      image: h.image || DEFAULT_HOSTEL_IMAGE,
      price: h.startingPrice || undefined,
    }));
}