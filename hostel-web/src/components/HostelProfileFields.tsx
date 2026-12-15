// src/components/HostelProfileFields.tsx
import {
  ArrowUpDown, Bath, BookOpen, Cctv, Check, Droplets, MapPinned, ParkingCircle,
  ShieldCheck, Sparkles, UtensilsCrossed, Users, WashingMachine, Wifi, Zap,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";

export type HostelCategory = "LADIES" | "GENTS" | "CO_LIVING";

export const HOSTEL_AMENITIES: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "CCTV", label: "CCTV Surveillance", icon: Cctv },
  { key: "WIFI", label: "Wi-Fi", icon: Wifi },
  { key: "MEALS", label: "3-Time Meal Food", icon: UtensilsCrossed },
  { key: "PARKING", label: "Parking Facility", icon: ParkingCircle },
  { key: "WATER", label: "24/7 Water Supply", icon: Droplets },
  { key: "SECURITY", label: "24/7 Security", icon: ShieldCheck },
  { key: "WASHING_MACHINE", label: "Washing Machine", icon: WashingMachine },
  { key: "POWER_BACKUP", label: "Power Backup", icon: Zap },
  { key: "HOUSEKEEPING", label: "Housekeeping", icon: Sparkles },
  { key: "STUDY_AREA", label: "Study Area", icon: BookOpen },
  { key: "ATTACHED_BATHROOM", label: "Attached Bathroom", icon: Bath },
  { key: "LIFT", label: "Lift Facility", icon: ArrowUpDown },
];

export const HOSTEL_CATEGORIES: { key: HostelCategory; label: string; symbol?: string; icon?: LucideIcon }[] = [
  { key: "LADIES", label: "Ladies", symbol: "♀" },
  { key: "GENTS", label: "Gents", symbol: "♂" },
  { key: "CO_LIVING", label: "Co-living", icon: Users },
];

export const categoryLabel = (k?: string | null) =>
  HOSTEL_CATEGORIES.find((c) => c.key === k)?.label ?? "";

// Same rule as the backend: Google Maps links only (full URLs + short share links).
export const MAP_URL_RE =
  /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*$/i;

export interface HostelProfileForm {
  description: string;
  hostelCategory: HostelCategory | "";
  mapUrl: string;
  amenities: string[];
}

export const emptyProfile = (): HostelProfileForm => ({
  description: "", hostelCategory: "", mapUrl: "", amenities: [],
});

export const toProfileForm = (h?: {
  description?: string | null; hostelCategory?: string | null;
  mapUrl?: string | null; amenities?: string[] | null;
} | null): HostelProfileForm => {
  if (!h) return emptyProfile();
  const cat = HOSTEL_CATEGORIES.some((c) => c.key === h.hostelCategory)
    ? (h.hostelCategory as HostelCategory) : "";
  return {
    description: h.description ?? "",
    hostelCategory: cat,
    mapUrl: h.mapUrl ?? "",
    amenities: [...(h.amenities ?? [])],
  };
};

/** Returns an error message, or null when valid. */
export const validateProfile = (p: HostelProfileForm, requireCategory: boolean): string | null => {
  if (requireCategory && !p.hostelCategory) return "Select the hostel type: Ladies, Gents or Co-living";
  if (p.mapUrl.trim() && !MAP_URL_RE.test(p.mapUrl.trim())) {
    return "Enter a valid Google Maps link (e.g. https://maps.app.goo.gl/...)";
  }
  if (p.description.length > 2000) return "Description must be at most 2000 characters";
  return null;
};

/** Fields to merge into the HostelAdminRequest payload. */
export const profilePayload = (p: HostelProfileForm) => ({
  description: p.description.trim(),
  hostelCategory: p.hostelCategory,
  mapUrl: p.mapUrl.trim(),
  amenities: p.amenities.join(","),
});

/* ---------------------------- styling helpers ---------------------------- */

const CARD = "space-y-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5";
const LABEL = "block text-sm font-medium text-slate-800";
const HINT = "text-xs text-slate-500";

const chip = (on: boolean, extra = "") =>
  [
    "flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[13px] font-medium transition-all",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5200FF]/40",
    "disabled:cursor-not-allowed disabled:opacity-60",
    on
      ? "border-[#5200FF] bg-[#5200FF]/10 text-[#5200FF]"
      : "border-slate-200 bg-white text-slate-600 hover:border-[#5200FF]/40 hover:bg-[#5200FF]/5",
    extra,
  ].join(" ");

function CardHeader({ icon: Icon, title, subtitle, right }: {
  icon: LucideIcon; title: string; subtitle?: string; right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#5200FF]/10 text-[#5200FF]">
          <Icon size={16} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h4 className="text-sm font-semibold leading-tight text-slate-900">{title}</h4>
          {subtitle && <p className={`mt-0.5 ${HINT}`}>{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

interface ProfileFieldsProps {
  idPrefix: string;
  value: HostelProfileForm;
  onChange: (next: HostelProfileForm) => void;
  disabled?: boolean;
  requireCategory?: boolean;
}

/* ------------------------------------------------------------------ */
/* Block 1: Hostel Type + Google Maps Link + About the Hostel          */
/* ------------------------------------------------------------------ */
export default function HostelProfileFields({
  idPrefix, value, onChange, disabled, requireCategory,
}: ProfileFieldsProps) {
  const set = (patch: Partial<HostelProfileForm>) => onChange({ ...value, ...patch });

  return (
    <section className={CARD}>
      <CardHeader icon={Sparkles} title="Hostel Profile" subtitle="Shown on the website" />

      {/* Hostel type */}
      <div className="space-y-2">
        <div className={LABEL} id={`${idPrefix}-type-label`}>
          Hostel Type {requireCategory && <span className="text-red-500" aria-hidden="true">*</span>}
        </div>
        <div
          role="radiogroup"
          aria-labelledby={`${idPrefix}-type-label`}
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          {HOSTEL_CATEGORIES.map(({ key, label, symbol, icon: Icon }) => {
            const on = value.hostelCategory === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={disabled}
                onClick={() => set({ hostelCategory: key })}
                className={chip(on, "justify-center")}
              >
                {Icon
                  ? <Icon className="h-4 w-4" aria-hidden="true" />
                  : <span className="text-base leading-none" aria-hidden="true">{symbol}</span>}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Google Maps link */}
      <div className="space-y-1.5">
        <label htmlFor={`${idPrefix}-map`} className={LABEL}>Google Maps Link</label>
        <Input
          id={`${idPrefix}-map`}
          type="url"
          maxLength={500}
          disabled={disabled}
          placeholder="https://maps.app.goo.gl/..."
          value={value.mapUrl}
          className="rounded-lg bg-white"
          onChange={(e) => set({ mapUrl: e.target.value })}
        />
        <p className={`flex items-center gap-1.5 ${HINT}`}>
          <MapPinned size={12} className="shrink-0" aria-hidden="true" />
          Only Google Maps links are accepted
        </p>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor={`${idPrefix}-desc`} className={LABEL}>About the Hostel</label>
          <span className="text-xs tabular-nums text-slate-400">
            {value.description.length} / 2000
          </span>
        </div>
        <textarea
          id={`${idPrefix}-desc`}
          rows={4}
          maxLength={2000}
          disabled={disabled}
          placeholder="Tell visitors what makes this hostel special"
          value={value.description}
          onChange={(e) => set({ description: e.target.value })}
          className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#5200FF]/50 focus:ring-2 focus:ring-[#5200FF]/15 disabled:opacity-50"
        />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Block 2: Facilities & Amenities                                     */
/* ------------------------------------------------------------------ */
export function HostelAmenitiesFields({
  value, onChange, disabled,
}: Omit<ProfileFieldsProps, "idPrefix" | "requireCategory">) {
  const toggle = (k: string) =>
    onChange({
      ...value,
      amenities: value.amenities.includes(k)
        ? value.amenities.filter((x) => x !== k)
        : [...value.amenities, k],
    });

  return (
    <section className={CARD}>
      <CardHeader
        icon={Check}
        title="Facilities & Amenities"
        subtitle="Select everything available"
        right={
          <span className="shrink-0 rounded-full bg-[#5200FF]/10 px-2.5 py-1 text-xs font-medium text-[#5200FF]">
            {value.amenities.length} selected
          </span>
        }
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {HOSTEL_AMENITIES.map(({ key, label, icon: Icon }) => {
          const on = value.amenities.includes(key);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              disabled={disabled}
              onClick={() => toggle(key)}
              className={chip(on)}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">{label}</span>
              {on && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}