import { useNavigate } from "react-router-dom";
import ScrollReveal from "@/components/home/ScrollReveal";
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  ImagePlus,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface RegisterHostelSectionProps {
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  sectionBgClass?: string;
}

const REGISTRATION_STEPS = [
  {
    step: "01",
    title: "Create Your Owner Account",
    description:
      "Sign up in under 2 minutes with your name, verified 10-digit mobile number, email, and password.",
  },
  {
    step: "02",
    title: "Add Hostel Profile, Rooms & Photos",
    description:
      "Select Ladies, Gents, or Co-living, set 1 to 8 sharing AC/Non-AC rents, pick amenities, paste your Google Maps link, and upload up to 10 photos.",
  },
  {
    step: "03",
    title: "Go Live for Enquiries & Branch Control",
    description:
      "Appear on ZayoStays Find a Stay for direct resident enquiries and pre-registrations while managing branches, rent, and EB splits in one portal.",
  },
];

const LISTING_CHECKLIST = [
  {
    icon: Building2,
    label: "Stay Category",
    detail: "Ladies, Gents, or Co-living profile with full address",
  },
  {
    icon: BedDouble,
    label: "Room & Sharing Setup",
    detail: "1–8 sharing beds, AC / Non-AC tiers, monthly rent & vacant count",
  },
  {
    icon: ImagePlus,
    label: "Photos & Amenities",
    detail: "Up to 10 real photos + Wi-Fi, meals, CCTV, housekeeping & laundry",
  },
  {
    icon: MapPin,
    label: "Google Maps Pin",
    detail: "Direct location link so students & professionals reach you easily",
  },
];

/** Shared "Register Your Hostel" section displayed on both Home and For Hostel Owners pages. */
export default function RegisterHostelSection({
  secondaryLabel = "Explore Owner Software",
  onSecondaryAction,
  sectionBgClass = "bg-[#F5FBFF] border-t border-[#DEF4FC]",
}: RegisterHostelSectionProps) {
  const navigate = useNavigate();

  const handleSecondary = () => {
    if (onSecondaryAction) {
      onSecondaryAction();
    } else {
      navigate("/for-hostel-owners");
    }
  };

  return (
    <section
      id="register-hostel"
      className={`scroll-mt-24 py-16 sm:py-20 px-4 sm:px-8 text-[#343434] ${sectionBgClass}`}
    >
      <div className="max-w-7xl mx-auto">
        <ScrollReveal className="text-center max-w-5xl mx-auto mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>List &amp; Manage Your Property</span>
          </span>
          <h2 className="text-[17px] sm:text-[26px] md:text-3xl lg:text-[38px] font-extrabold tracking-tight text-[#343434] leading-tight whitespace-nowrap">
            Register Your Hostel Free on{" "}
            <span className="text-[#00AEEF]">ZayoStays</span>
          </h2>
          <p className="text-xs sm:text-[15px] text-[#575454] mt-3 leading-relaxed max-w-2xl mx-auto">
            Publish your hostel rooms, tariffs, and real photos to receive direct resident enquiries and pre-registrations while managing branches, rent, and EB billing cleanly.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={80}>
        <div className="bg-white rounded-[28px] border border-[#DEF4FC] shadow-[0_18px_50px_rgba(0,174,239,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: 3-Step Registration Flow + Actions */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#0095CE]">
                  How Owner Onboarding Works
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#343434] mt-1">
                  Go live from account signup to confirmed enquiries
                </h3>
              </div>

              <div className="space-y-4">
                {REGISTRATION_STEPS.map((item, idx) => (
                  <ScrollReveal key={item.step} variant="left" delay={idx * 90}>
                    <div className="group flex items-start gap-4 p-4 rounded-2xl bg-[#F7F7F7]/75 border border-[#F1F1F1] hover:border-[#CAF1FF] hover:bg-white hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200">
                      <span className="w-9 h-9 rounded-xl bg-[#00AEEF] group-hover:scale-105 text-white text-xs font-extrabold flex items-center justify-center shrink-0 shadow-2xs transition-transform">
                        {item.step}
                      </span>
                      <div>
                        <h4 className="text-sm sm:text-base font-extrabold text-[#343434]">
                          {item.title}
                        </h4>
                        <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed mt-1">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F1F1F1]">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer group"
              >
                <span>Register Your Hostel</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
              <button
                type="button"
                onClick={handleSecondary}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#F2FBFF] text-[#343434] hover:text-[#0095CE] border border-[#CAF1FF] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <span>{secondaryLabel}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0095CE] ml-auto">
                <ShieldCheck className="w-4 h-4 text-[#00AEEF]" />
                <span>Free to Register · Direct Leads</span>
              </span>
            </div>
          </div>

          {/* Right Column: What to Keep Ready + Instant Help */}
          <ScrollReveal variant="right" delay={150} className="lg:col-span-5 bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white border-t lg:border-t-0 lg:border-l border-[#DEF4FC] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0095CE]">
                    Quick Checklist
                  </span>
                  <h3 className="text-lg font-extrabold text-[#343434] mt-0.5">
                    Details Included in Your Listing
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white border border-[#CAF1FF] text-[10px] font-extrabold text-[#00AEEF] shrink-0">
                  My Hostel Ready
                </span>
              </div>

              <div className="space-y-3">
                {LISTING_CHECKLIST.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="bg-white rounded-2xl border border-[#DEF4FC] p-3.5 flex items-start gap-3 shadow-2xs"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#343434] flex items-center gap-1.5">
                          <span>{item.label}</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#00AEEF] shrink-0" />
                        </div>
                        <p className="text-[11px] text-[#575454] leading-relaxed mt-0.5">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#CAF1FF] p-4 space-y-3 shadow-2xs">
              <div className="text-xs font-bold text-[#343434]">
                Need help onboarding your hostel or multiple branches?
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="tel:+919884825258"
                  className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F2FBFF] hover:bg-[#DEF4FC] border border-[#CAF1FF] text-[#0095CE] text-xs font-bold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#00AEEF]" />
                  <span>+91 98848 25258</span>
                </a>
                <a
                  href="https://wa.me/919884825258"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>WhatsApp Desk</span>
                </a>
              </div>
            </div>
          </ScrollReveal>
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
