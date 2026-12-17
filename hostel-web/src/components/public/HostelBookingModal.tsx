import { useNavigate } from "react-router-dom";
import { ExternalLink, MapPin, ShieldCheck, X } from "lucide-react";
import HostelCardImage from "@/components/HostelCardImage";
import ContactLeadForm from "@/components/public/ContactLeadForm";
import {
  buildHostelContactLinks,
  DEFAULT_HOSTEL_IMAGE,
  getHostelBlurb,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
} from "@/lib/publicHostels";

interface HostelBookingModalProps {
  hostel: PublicHostel | null;
  fallbackImage?: string;
  accent?: "sky" | "indigo";
  onClose: () => void;
}

/** Shared Contact modal used on public hostel discovery cards. */
export default function HostelBookingModal({
  hostel,
  fallbackImage = DEFAULT_HOSTEL_IMAGE,
  accent = "sky",
  onClose,
}: HostelBookingModalProps) {
  const navigate = useNavigate();
  const isIndigo = accent === "indigo";

  if (!hostel) return null;

  const images =
    hostel.gallery && hostel.gallery.length > 0
      ? hostel.gallery
      : hostel.image
        ? [hostel.image]
        : [];

  const place = [hostel.location, hostel.city && hostel.city !== hostel.location ? hostel.city : ""]
    .filter(Boolean)
    .join(", ");

  const { displayPhone, telHref, waHref } = buildHostelContactLinks({
    name: hostel.name,
    location: place,
    phone: hostel.phone || hostel.adminPhone,
  });
  const validMapUrl = hostel.mapUrl && /^https?:\/\//i.test(hostel.mapUrl) ? hostel.mapUrl : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#343434]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#F1F1F1] overflow-hidden relative text-[#343434]">
        {/* Modal Header */}
        <div
          className={`text-white px-6 sm:px-8 py-5 flex items-center justify-between shrink-0 ${
            isIndigo ? "bg-gradient-to-r from-[#4F46E5] to-[#6366F1]" : "bg-[#00AEEF]"
          }`}
        >
          <div>
            <span
              className={`text-[10px] font-bold tracking-[0.2em] uppercase block mb-1 ${
                isIndigo ? "text-indigo-200" : "text-[#CAF1FF]"
              }`}
            >
              {hostel.type ? HOSTEL_TYPE_LABELS[hostel.type] || hostel.type : "Private Reservation"}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
              {hostel.name}
            </h2>
            {place && (
              <p
                className={`text-[11px] font-medium mt-1 ${
                  isIndigo ? "text-indigo-100" : "text-[#E6F8FF]"
                }`}
              >
                {place}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="bg-white/20 text-white hover:bg-white/30 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5 p-6 sm:p-8 lg:sticky lg:top-0 space-y-5 bg-[#F7F7F7] border-r border-[#F1F1F1]">
            <div className="h-52 sm:h-60 rounded-xl overflow-hidden relative shadow-inner bg-[#343434]">
              <HostelCardImage images={images} alt={hostel.name} fallback={fallbackImage} />
            </div>

            <div>
              <h3
                className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 ${
                  isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"
                }`}
              >
                Residence Overview
              </h3>
              <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed font-normal">
                {getHostelBlurb(hostel)}
              </p>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-4">
              <ContactLeadForm
                hostelId={hostel.id}
                hostelName={hostel.hostelName || hostel.name}
                branchId={hostel.branchId ?? null}
                branchName={hostel.branchName || hostel.name}
                displayName={hostel.name}
                location={place}
                displayPhone={displayPhone}
                telHref={telHref}
                waHref={waHref}
                accent={accent}
              />

              {place && (
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2 text-xs text-[#575454] min-w-0">
                    <MapPin
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"
                      }`}
                    />
                    <span className="font-medium text-[#343434] truncate">
                      {hostel.address || place}
                    </span>
                  </div>
                  {validMapUrl && (
                    <a
                      href={validMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`shrink-0 inline-flex items-center gap-1 text-xs font-bold hover:underline ${
                        isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"
                      }`}
                    >
                      <span>Directions</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate("/contact");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#575454] hover:text-[#343434] underline underline-offset-2 cursor-pointer"
                >
                  <span>Open Full Contact &amp; Help Desk</span>
                </button>
              </div>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#808080] text-center mt-6">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#00AEEF]" aria-hidden="true" />
              Verified Residence · Direct Owner Connect via ZayoStays.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}