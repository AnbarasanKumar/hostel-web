import { ArrowRight, CheckCircle2, MapPin, Phone } from "lucide-react";
import HostelCardImage from "@/components/HostelCardImage";
import {
  DEFAULT_HOSTEL_IMAGE,
  HOSTEL_TYPE_BADGE_CLASSES,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
} from "@/lib/publicHostels";

interface PublicHostelCardProps {
  hostel: PublicHostel;
  fallbackImage?: string;
  showAmenities?: boolean;
  accent?: "sky" | "indigo";
  compact?: boolean;
  onContact: (hostel: PublicHostel) => void;
  onViewDetails: (hostel: PublicHostel) => void;
}

/** Reusable public hostel card with carousel, category badge, pricing, and contact/details actions. */
export default function PublicHostelCard({
  hostel,
  fallbackImage = DEFAULT_HOSTEL_IMAGE,
  showAmenities = false,
  accent = "sky",
  compact = false,
  onContact,
  onViewDetails,
}: PublicHostelCardProps) {
  const isIndigo = accent === "indigo";
  const images =
    hostel.gallery && hostel.gallery.length > 0
      ? hostel.gallery
      : hostel.image
        ? [hostel.image]
        : [];

  const amenitiesList =
    hostel.amenities && hostel.amenities.length > 0
      ? hostel.amenities.slice(0, 3)
      : ["High-Speed Wi-Fi", "24/7 Security", "Daily Dining"];

  return (
    <div
      className={`h-full bg-white rounded-2xl border border-[#F1F1F1] shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group overflow-hidden ${isIndigo ? "hover:border-indigo-300" : "hover:border-[#00AEEF]/60"
        }`}
    >
      {/* Photo Carousel */}
      <div className={`relative shrink-0 overflow-hidden bg-[#343434] ${compact ? "h-44" : "h-60"}`}>
        <HostelCardImage images={images} alt={hostel.name} fallback={fallbackImage} />

        {hostel.type && (
          <span
            className={`absolute top-3.5 left-3.5 backdrop-blur-md text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full border pointer-events-none ${HOSTEL_TYPE_BADGE_CLASSES[hostel.type] ||
              "bg-[#343434]/85 text-white border-white/15"
              }`}
          >
            {HOSTEL_TYPE_LABELS[hostel.type] || hostel.type}
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className={`${compact ? "p-4" : "p-6"} flex-1 flex flex-col justify-between`}>
        <div>
          <div
            className={`h-[18px] text-[11px] font-semibold ${compact ? "mb-1.5" : "mb-2"} flex items-center gap-1.5 min-w-0 ${isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"
              }`}
          >
            {(hostel.location || hostel.city) && (
              <>
                <MapPin className={`w-3.5 h-3.5 shrink-0 ${isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"}`} />
                <span className="truncate">
                  {hostel.location || hostel.city}
                  {hostel.location && hostel.city && hostel.city !== hostel.location && (
                    <span className="text-[#808080]">, {hostel.city}</span>
                  )}
                </span>
              </>
            )}
          </div>

          <h3
            title={hostel.name}
            className={`${compact ? "text-lg h-[46px] mb-2" : "text-xl h-[54px] mb-3"} font-bold leading-snug line-clamp-2 overflow-hidden transition-colors ${isIndigo
              ? "text-[#0F172A] group-hover:text-[#4F46E5]"
              : "text-[#343434] group-hover:text-[#00AEEF]"
              }`}
          >
            {hostel.name}
          </h3>

          {showAmenities && (
            <div className={`flex flex-wrap gap-1.5 content-start overflow-hidden ${compact ? "h-[52px] mb-3" : "h-[58px] mb-4"}`}>
              {amenitiesList.map((amenity) => (
                <span
                  key={amenity}
                  className={`inline-flex items-center gap-1 rounded-lg bg-[#F7F7F7] border border-[#F1F1F1] text-[10px] font-semibold text-[#575454] h-fit ${compact ? "px-2 py-0.5" : "px-2.5 py-1"
                    }`}
                >
                  <CheckCircle2 className={`w-3 h-3 shrink-0 ${isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"}`} />
                  <span>{amenity}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Pricing & Actions */}
        <div className={`mt-auto ${compact ? "pt-3" : "pt-4"} border-t border-[#F1F1F1] flex items-center justify-between gap-2.5`}>
          <div>
            <span className="block text-[10px] text-[#808080] uppercase tracking-wider font-bold">
              {hostel.startingPrice ? "Starting from" : "Inquire"}
            </span>
            {hostel.startingPrice ? (
              <span className={`${compact ? "text-lg" : "text-xl"} font-extrabold text-[#343434]`}>
                ₹{hostel.startingPrice.toLocaleString()}
                <span className="text-[11px] font-medium text-[#575454] ml-1">/month</span>
              </span>
            ) : (
              <span className="text-xs font-bold text-[#575454]">Contact Support</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onContact(hostel)}
              className={`${compact ? "px-3 py-1.5" : "px-3.5 py-2"} inline-flex items-center gap-1.5 text-xs font-semibold text-[#343434] border border-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap ${isIndigo
                ? "hover:text-[#4F46E5] hover:border-indigo-300"
                : "hover:text-[#00AEEF] hover:border-[#00AEEF]"
                }`}
            >
              <Phone className="w-3 h-3" />
              <span>Contact</span>
            </button>
            <button
              type="button"
              onClick={() => onViewDetails(hostel)}
              className={`${compact ? "px-3.5 py-1.5" : "px-4 py-2"} text-white text-xs font-semibold rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-xs whitespace-nowrap ${isIndigo
                ? "bg-[#4F46E5] hover:bg-[#4338CA]"
                : "bg-[#00AEEF] hover:bg-[#0095CE]"
                }`}
            >
              <span>Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}