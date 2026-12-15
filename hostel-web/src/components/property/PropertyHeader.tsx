import { Link } from "react-router-dom";
import { Map as MapIcon, MapPin, ShieldCheck } from "lucide-react";
import { HOSTEL_TYPE_BADGE_CLASSES, HOSTEL_TYPE_LABELS } from "@/lib/publicHostels";

interface Props {
  name: string;
  type?: string;
  address?: string;
  mapLink: string | null;
  openBeds: number;
  startingPrice?: number;
  onBookVisit: () => void;
}

export default function PropertyHeader({ name, type, address, mapLink, openBeds, startingPrice, onBookVisit }: Props) {
  return (
    <section className="bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white border-b border-[#DEF4FC] pt-5 sm:pt-7 pb-7 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#575454]">
          <Link to="/" className="hover:text-[#00AEEF] transition-colors">Home</Link>
          <span className="text-[#808080]" aria-hidden="true">/</span>
          <Link to="/find-hostels" className="hover:text-[#00AEEF] transition-colors">Find Hostels</Link>
          <span className="text-[#808080]" aria-hidden="true">/</span>
          <span className="text-[#343434] font-bold" aria-current="page">{name}</span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {type && (
                <span
                  className={`text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full border ${
                    (HOSTEL_TYPE_BADGE_CLASSES as Record<string, string>)[type] || "bg-[#DEF4FC] text-[#007EB0] border-[#CAF1FF]"
                  }`}
                >
                  {(HOSTEL_TYPE_LABELS as Record<string, string>)[type] || type}
                </span>
              )}
              {openBeds > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {openBeds} {openBeds === 1 ? "Bed" : "Beds"} Available
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#CAF1FF] text-[#0095CE] text-[10px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3 h-3" /> 0% Brokerage
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#343434] tracking-tight">{name}</h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-[#575454]">
              {address && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="w-4 h-4 text-[#00AEEF] shrink-0" aria-hidden="true" />
                  <span>{address}</span>
                </span>
              )}
              {mapLink && (
                <a href={mapLink} target="_blank" rel="noopener noreferrer"
                   className="inline-flex items-center gap-1.5 font-bold text-[#00AEEF] hover:text-[#0095CE] hover:underline">
                  <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>View on Google Maps</span>
                </a>
              )}
            </div>
          </div>

          {startingPrice ? (
            <div className="bg-white rounded-2xl border border-[#CAF1FF] px-5 py-3.5 shadow-2xs shrink-0 flex items-center gap-4">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#808080]">Starting Monthly Rent</span>
                <div className="text-2xl sm:text-[26px] font-extrabold text-[#343434] leading-tight">
                  ₹{startingPrice.toLocaleString()}
                  <span className="text-xs font-semibold text-[#575454] ml-1">/month</span>
                </div>
              </div>
              <button type="button" onClick={onBookVisit}
                      className="px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer">
                Book Visit
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}