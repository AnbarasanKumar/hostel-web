import {
  ArrowUpRight,
  Building2,
  CreditCard,
  Search,
  Sparkles,
} from "lucide-react";
import ScrollReveal from "@/components/home/ScrollReveal";

interface CorePlatformSectionProps {
  onNavigate: (path: string) => void;
  onScrollToSection: (sectionId: string) => void;
}

interface PillarRow {
  title: string;
  description: string;
  icon: typeof Search;
  path?: string;
  scrollTarget?: string;
  rowClass: string;
  iconBoxClass: string;
  offsetSquareClass: string;
  arrowBoxClass: string;
}

const PLATFORM_ROWS: PillarRow[] = [
  {
    title: "Find a\nStay",
    description:
      "Search verified Ladies, Gents, and Co-Living hostels by neighborhood, monthly rent, and sharing type with direct owner contact.",
    icon: Search,
    path: "/find-a-stay",
    rowClass:
      "bg-[#F3FBFF] hover:bg-[#DFF3FD] border-[#D4EEFC] hover:border-[#8AD7FA] hover:shadow-[0_10px_24px_rgba(0,174,239,0.1)]",
    iconBoxClass: "bg-[#00AEEF] group-hover:bg-[#0095CE] text-white",
    offsetSquareClass: "bg-[#BAE6FD] group-hover:bg-[#93DBFC]",
    arrowBoxClass:
      "bg-white/95 group-hover:bg-[#00AEEF] text-[#0095CE] group-hover:text-white border border-[#D4EEFC] group-hover:border-[#00AEEF]",
  },
  {
    title: "Register Hostel\nFree",
    description:
      "List your hostel free with room photos, tariffs, amenities, and Google Maps link to receive direct tour and admission leads.",
    icon: Building2,
    scrollTarget: "register-hostel",
    rowClass:
      "bg-[#FFFDF3] hover:bg-[#FEF3C7]/85 border-[#FDEBB1] hover:border-[#FCD34D] hover:shadow-[0_10px_24px_rgba(245,158,11,0.1)]",
    iconBoxClass: "bg-[#F59E0B] group-hover:bg-[#D97706] text-white",
    offsetSquareClass: "bg-[#FDE68A] group-hover:bg-[#FCD34D]",
    arrowBoxClass:
      "bg-white/95 group-hover:bg-[#F59E0B] text-[#D97706] group-hover:text-white border border-[#FDEBB1] group-hover:border-[#F59E0B]",
  },
  {
    title: "Explore\nSoftware",
    description:
      "Manage multi-branch rooms, tenant check-ins, monthly rent dues, EB meter splits, daily meals, and staff roles in one portal.",
    icon: CreditCard,
    path: "/for-hostel-owners",
    rowClass:
      "bg-[#FFF7F7] hover:bg-[#FFE6E6] border-[#FCD6D6] hover:border-[#FCA5A5] hover:shadow-[0_10px_24px_rgba(242,107,107,0.1)]",
    iconBoxClass: "bg-[#F26B6B] group-hover:bg-[#E05252] text-white",
    offsetSquareClass: "bg-[#FECACA] group-hover:bg-[#FCA5A5]",
    arrowBoxClass:
      "bg-white/95 group-hover:bg-[#F26B6B] text-[#E05252] group-hover:text-white border border-[#FCD6D6] group-hover:border-[#F26B6B]",
  },
];

/** ZayoStays core capabilities rendered directly after the Get Connected pathway card. */
export default function CorePlatformSection({
  onNavigate,
  onScrollToSection,
}: CorePlatformSectionProps) {
  return (
    <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#F1F1F1] text-[#343434]">
      <div className="max-w-5xl mx-auto">
        <ScrollReveal variant="left" className="text-left mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ZayoStays Complete Platform</span>
          </span>
          <h2 className="text-[17px] sm:text-[26px] md:text-3xl lg:text-[38px] font-extrabold tracking-tight leading-tight text-[#343434] whitespace-nowrap">
            Stays, Free Listing &amp;{" "}
            <span className="text-[#00AEEF]">Hostel Software</span>
          </h2>
          <p className="text-sm sm:text-[15px] text-[#575454] mt-3 leading-relaxed max-w-2xl">
            One platform to find verified stays, register your hostel free, and automate daily operations.
          </p>
        </ScrollReveal>

        <div className="space-y-4">
          {PLATFORM_ROWS.map((row, idx) => {
            const RowIcon = row.icon;
            const handleAction = () => {
              if (row.path) {
                onNavigate(row.path);
              } else if (row.scrollTarget) {
                onScrollToSection(row.scrollTarget);
              }
            };

            return (
              <ScrollReveal key={row.title} delay={idx * 90}>
                <button
                  type="button"
                  onClick={handleAction}
                  className={`w-full group flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-8 border rounded-2xl px-6 sm:px-8 py-5 sm:py-6 shadow-[0_2px_14px_rgba(15,23,42,0.03)] hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,174,239,0.1)] transition-all duration-300 text-left cursor-pointer ${row.rowClass}`}
                >
                  <div className="flex items-center gap-5 sm:gap-7 shrink-0">
                    <div className="relative w-14 h-14 shrink-0 flex items-start justify-start">
                      <div
                        className={`w-11 h-11 rounded-lg flex items-center justify-center shadow-2xs transition-transform duration-300 group-hover:-translate-y-0.5 relative z-10 ${row.iconBoxClass}`}
                      >
                        <RowIcon className="w-5 h-5" />
                      </div>
                      <span
                        aria-hidden="true"
                        className={`w-6 h-6 rounded-md absolute bottom-0 right-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:translate-y-1 group-hover:rotate-6 ${row.offsetSquareClass}`}
                      />
                    </div>

                    <h3 className="text-lg sm:text-[21px] font-bold text-[#1E293B] leading-snug sm:w-[175px] whitespace-pre-line">
                      {row.title}
                    </h3>
                  </div>

                  <p className="flex-1 text-xs sm:text-[13px] text-[#575454] leading-relaxed max-w-md">
                    {row.description}
                  </p>

                  <div
                    className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 self-end sm:self-center shadow-2xs transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 ${row.arrowBoxClass}`}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </button>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
