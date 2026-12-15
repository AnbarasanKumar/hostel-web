import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Map as MapIcon, MapPin } from "lucide-react";
import { DEFAULT_HOSTEL_IMAGE } from "@/lib/publicHostels";
import PropertySection, { pillClass } from "./PropertySection";
import { AMENITY_ICON, type BranchInfo, type NearbyItem, type RoomType } from "./propertyHelpers";

export function BranchSwitcher({ hostelName, hostelId, branches, activeId }: {
  hostelName: string; hostelId: string; branches: BranchInfo[]; activeId?: number;
}) {
  const navigate = useNavigate();
  return (
    <PropertySection id="branches-heading" eyebrow={hostelName} title="Choose a Branch" className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {branches.map((b) => (
          <button key={b.id} type="button" aria-pressed={activeId === b.id} className={pillClass(activeId === b.id)}
                  onClick={() => navigate(`/property/${hostelId}?branch=${b.id}`)}>
            {b.name || `Branch ${b.id}`}{b.location ? ` · ${b.location}` : ""}
          </button>
        ))}
      </div>
    </PropertySection>
  );
}

export function AboutSection({ name, description }: { name: string; description: string }) {
  return (
    <PropertySection id="about-heading" eyebrow="Property Overview" title={`About ${name}`} className="space-y-2.5">
      <p className="text-sm text-[#575454] leading-relaxed whitespace-pre-line">
        {description ||
          "A clean, safe, and well-managed residence equipped with essential amenities, daily housekeeping, high-speed Wi-Fi, and transparent monthly tariffs."}
      </p>
    </PropertySection>
  );
}

export function RoomTiers({ roomTypes, sharingTypes, active, onSelect }: {
  roomTypes: RoomType[]; sharingTypes: string[]; active: string; onSelect: (s: string) => void;
}) {
  return (
    <PropertySection id="rooms-heading" eyebrow="Accommodation Options" title="Room Sharing & Monthly Tariffs"
      right={<span className="text-xs font-semibold text-[#575454]">Click a tier to preview rooms</span>}>
      <div className="grid grid-cols-1 min-[390px]:grid-cols-2 sm:grid-cols-3 gap-3.5">
        {sharingTypes.map((sharing) => {
          const rooms = roomTypes.filter((r) => r.sharing === sharing);
          const cheapest = Math.min(...rooms.map((r) => r.price));
          const open = rooms.reduce((s, r) => s + Math.max(0, r.availableBeds || 0), 0);
          const on = active === sharing;
          return (
            <button key={sharing} type="button" aria-pressed={on} onClick={() => onSelect(sharing)}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                on ? "border-[#00AEEF] bg-[#F2FBFF] shadow-2xs" : "border-slate-200/80 bg-[#F7F7F7]/50 hover:border-[#CAF1FF] hover:bg-white"
              }`}>
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs font-extrabold text-[#343434]">{sharing}</p>
                {open > 0 && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    {open} open
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#575454] mt-2">Starting from</p>
              <p className="text-base font-extrabold text-[#0095CE]">
                ₹{cheapest.toLocaleString()}<span className="text-[11px] font-medium text-[#575454]">/mo</span>
              </p>
            </button>
          );
        })}
      </div>
    </PropertySection>
  );
}

export function AmenitiesSection({ amenities }: { amenities: string[] }) {
  return (
    <PropertySection id="amenities-heading" eyebrow="Facilities & Services" title="Included Amenities">
      <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {amenities.map((a) => {
          const Icon = AMENITY_ICON[a] ?? CheckCircle2;
          return (
            <li key={a} className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F7F7]/70 border border-[#F1F1F1]">
              <span className="w-8 h-8 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-[#343434]">{a}</span>
            </li>
          );
        })}
      </ul>
    </PropertySection>
  );
}

export function LocationSection({ address, mapLink }: { address: string; mapLink: string | null }) {
  return (
    <PropertySection id="location-heading" eyebrow="Neighborhood & Transit" title="Residence Location" className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[#DEF4FC] bg-[#F5FBFF]">
        <p className="flex items-start gap-2.5 text-sm text-[#343434] font-medium">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00AEEF]" aria-hidden="true" />
          <span>{address}</span>
        </p>
        {mapLink && (
          <a href={mapLink} target="_blank" rel="noopener noreferrer"
             className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold transition-colors">
            <MapIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Open Google Maps</span>
          </a>
        )}
      </div>
    </PropertySection>
  );
}

export function NearbySection({ items }: { items: NearbyItem[] }) {
  const navigate = useNavigate();
  return (
    <PropertySection id="nearby-heading" eyebrow="Explore More Options" title="Nearby Properties"
      right={
        <Link to="/find-hostels" className="inline-flex items-center gap-1 text-xs font-bold text-[#00AEEF] hover:underline">
          <span>All Hostels</span><ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map((n) => (
          <button key={n.key} type="button" onClick={() => navigate(n.href)}
            className="text-left group rounded-2xl border border-[#F1F1F1] hover:border-[#CAF1FF] bg-[#F7F7F7]/50 hover:bg-white p-3 flex items-center gap-3.5 transition-all cursor-pointer">
            <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#343434] shrink-0">
              <img src={n.image} alt="" loading="lazy"
                   onError={(e) => { e.currentTarget.src = DEFAULT_HOSTEL_IMAGE; }}
                   className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-[#343434] group-hover:text-[#00AEEF] truncate transition-colors">{n.title}</p>
              {n.subtitle && <p className="text-[11px] text-[#575454] truncate mt-0.5">{n.subtitle}</p>}
              {n.price ? <p className="text-xs font-bold text-[#0095CE] mt-1">₹{n.price.toLocaleString()}/month</p> : null}
            </div>
          </button>
        ))}
      </div>
    </PropertySection>
  );
}