import { useState } from "react";
import ScrollReveal from "@/components/home/ScrollReveal";
import {
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Gauge,
  ImagePlus,
  MapPin,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

interface TenantsAndOwnersSectionProps {
  onNavigate: (path: string) => void;
}

interface WorkflowOutcome {
  icon: LucideIcon;
  iconBg: string;
  title: string;
  detail: string;
  status: string;
  statusClass: string;
}

interface PlatformLayer {
  id: string;
  title: string;
  description: string;
  backdrop: string;
  centerIcon: LucideIcon;
  centerTitle: string;
  centerSubtitle: string;
  primaryCta: { label: string; path: string };
  secondaryCta: { label: string; path: string };
  outcomes: [WorkflowOutcome, WorkflowOutcome, WorkflowOutcome];
}

const PLATFORM_LAYERS: PlatformLayer[] = [
  {
    id: "find-a-stay",
    title: "Find a Stay",
    description:
      "Compare verified Ladies, Gents, and Co-Living stays across neighborhoods by budget, sharing type, and transparent monthly tariffs.",
    backdrop: "/images/dock-marketplace.jpg",
    centerIcon: Search,
    centerTitle: "Find a Stay Directory",
    centerSubtitle: "Area · Budget · Verified Photos",
    primaryCta: { label: "Find a Stay", path: "/find-a-stay" },
    secondaryCta: { label: "Explore Software", path: "/for-hostel-owners" },
    outcomes: [
      {
        icon: MapPin,
        iconBg: "bg-[#DEF4FC] text-[#00AEEF]",
        title: "Verified Stays",
        detail: "Real photos & area map links",
        status: "Verified",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
      {
        icon: BedDouble,
        iconBg: "bg-[#FFFBEB] text-[#D97706]",
        title: "Sharing Tiers",
        detail: "1–8 sharing AC & Non-AC",
        status: "All Tiers",
        statusClass: "bg-[#F2FBFF] text-[#0095CE] border-[#CAF1FF]",
      },
      {
        icon: CalendarCheck,
        iconBg: "bg-[#FFE8E8] text-[#D13B3B]",
        title: "Direct Contact",
        detail: "Call, WhatsApp or pre-register",
        status: "Instant",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
    ],
  },
  {
    id: "register-hostel",
    title: "Register Your Hostel Free",
    description:
      "List your property free in minutes with room photos, tariffs, amenities, and Google Maps link to receive direct tenant leads.",
    backdrop: "/images/hero-residence.jpg",
    centerIcon: Sparkles,
    centerTitle: "Free Storefront Onboarding",
    centerSubtitle: "Free Setup · Direct Resident Leads",
    primaryCta: { label: "Register Hostel Free", path: "/register" },
    secondaryCta: { label: "Find a Stay", path: "/find-a-stay" },
    outcomes: [
      {
        icon: Sparkles,
        iconBg: "bg-[#DEF4FC] text-[#00AEEF]",
        title: "Free Listing",
        detail: "Publish rooms & tariffs at ₹0",
        status: "100% Free",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
      {
        icon: ImagePlus,
        iconBg: "bg-[#FFFBEB] text-[#D97706]",
        title: "Real Photos",
        detail: "Showcase up to 10 real photos",
        status: "Verified",
        statusClass: "bg-[#F2FBFF] text-[#0095CE] border-[#CAF1FF]",
      },
      {
        icon: Users,
        iconBg: "bg-[#FFE8E8] text-[#D13B3B]",
        title: "Direct Leads",
        detail: "Direct resident enquiries",
        status: "Direct Connect",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
    ],
  },
  {
    id: "software",
    title: "Explore Hostel Software",
    description:
      "Manage every branch, room sharing matrix, live bed vacancies, and warden access controls from one owner login.",
    backdrop: "/images/hero-card-software.jpg",
    centerIcon: Building2,
    centerTitle: "Multi-Branch Software",
    centerSubtitle: "Switch Branches · Track Every Bed",
    primaryCta: { label: "Explore Software", path: "/for-hostel-owners" },
    secondaryCta: { label: "Portal Login", path: "/login" },
    outcomes: [
      {
        icon: Building2,
        iconBg: "bg-[#DEF4FC] text-[#00AEEF]",
        title: "All Branches",
        detail: "City setup & live bed capacity",
        status: "Synced",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
      {
        icon: BedDouble,
        iconBg: "bg-[#FFFBEB] text-[#D97706]",
        title: "Rooms Matrix",
        detail: "1–8 sharing AC & Non-AC beds",
        status: "Live Beds",
        statusClass: "bg-[#F2FBFF] text-[#0095CE] border-[#CAF1FF]",
      },
      {
        icon: ShieldCheck,
        iconBg: "bg-[#FFE8E8] text-[#D13B3B]",
        title: "Staff Access",
        detail: "Custom permissions per role",
        status: "Secured",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
    ],
  },
  {
    id: "billing-care",
    title: "Automated Rent, EB & Resident Care",
    description:
      "Automate monthly rent ledgers, EB meter unit splits per bed, daily meal menus, and resident support tickets in one place.",
    backdrop: "/images/community-lounge.jpg",
    centerIcon: Receipt,
    centerTitle: "Billing & Resident Care",
    centerSubtitle: "Rent Dues · EB Splits · Support",
    primaryCta: { label: "Explore Software", path: "/for-hostel-owners" },
    secondaryCta: { label: "Register Hostel Free", path: "/register" },
    outcomes: [
      {
        icon: Gauge,
        iconBg: "bg-[#DEF4FC] text-[#00AEEF]",
        title: "EB Auto Split",
        detail: "Meter units split fairly per bed",
        status: "Automated",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
      {
        icon: Receipt,
        iconBg: "bg-[#FFFBEB] text-[#D97706]",
        title: "Rent Receipts",
        detail: "Paid ledger & pending dues",
        status: "Synced",
        statusClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
      {
        icon: Users,
        iconBg: "bg-[#F2FBFF] text-[#007EB0]",
        title: "Resident App",
        detail: "Meal menu, notices & tickets",
        status: "Active",
        statusClass: "bg-[#F2FBFF] text-[#0095CE] border-[#CAF1FF]",
      },
    ],
  },
];

/** Interactive two-column split showcase for Tenants and Management Owners. */
export default function TenantsAndOwnersSection({ onNavigate }: TenantsAndOwnersSectionProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const activeLayer = PLATFORM_LAYERS[activeIndex] ?? PLATFORM_LAYERS[0];
  const CenterIcon = activeLayer.centerIcon;

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-8 bg-[#FAFBFD] border-t border-slate-200/80 text-[#343434]">
      <div className="max-w-6xl mx-auto">
        {/* Top Single-Line Corner Editorial Header */}
        <ScrollReveal variant="left" className="pb-8 sm:pb-10">
          <h2 className="text-[17px] sm:text-[26px] md:text-3xl lg:text-[38px] font-extrabold tracking-tight leading-tight text-[#343434] whitespace-nowrap">
            Built for Tenants{" "}
            <span className="text-[#00AEEF]">
              &amp; Management Owners.
            </span>
          </h2>
        </ScrollReveal>

        {/* Hairline Split Container */}
        <div className="border-t border-slate-200/90 grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Visual Workflow Diagram over Atmospheric Backdrop */}
          <ScrollReveal variant="left" className="lg:col-span-6 py-6 lg:pr-8 flex items-center">
            <div className="relative w-full rounded-2xl overflow-hidden min-h-[380px] sm:min-h-[430px] border border-slate-200/80 shadow-[0_14px_40px_rgba(15,23,42,0.08)] flex flex-col justify-between p-5 sm:p-7 bg-[#EAF8FF]">
              <img
                key={activeLayer.backdrop}
                src={activeLayer.backdrop}
                alt={activeLayer.centerTitle}
                className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 animate-in fade-in"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-white/80 via-white/45 to-[#0F172A]/45 backdrop-blur-[1.5px]"
              />

              {/* Top Emblem + Vertical Connector + Center Node */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-10 h-10 rounded-xl bg-white shadow-md border border-[#CAF1FF] flex items-center justify-center animate-float-slow">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-5 h-5 text-[#00AEEF]"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 10.5L12 4l8 6.5" />
                    <path d="M6.5 9.5V19a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V9.5" />
                    <path d="M10 20v-5.5a2 2 0 0 1 4 0V20" />
                  </svg>
                </div>

                <svg viewBox="0 0 4 22" className="w-1 h-[22px] shrink-0 overflow-visible" aria-hidden="true">
                  <line
                    x1="2"
                    y1="0"
                    x2="2"
                    y2="22"
                    stroke="#00AEEF"
                    strokeWidth="1.8"
                    strokeOpacity="0.85"
                    className="animate-dash-flow"
                  />
                </svg>

                <div
                  key={activeLayer.id}
                  className="w-full max-w-[300px] bg-white/95 backdrop-blur-md rounded-xl p-3 shadow-[0_10px_28px_rgba(15,23,42,0.12)] border border-[#DEF4FC] flex items-center gap-3 animate-in fade-in zoom-in-95 duration-300"
                >
                  <span className="w-9 h-9 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                    <CenterIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-[#343434] truncate">
                      {activeLayer.centerTitle}
                    </div>
                    <div className="text-[10.5px] font-medium text-[#575454] truncate">
                      {activeLayer.centerSubtitle}
                    </div>
                  </div>
                </div>

                {/* Branching SVG Connector Lines */}
                <svg
                  viewBox="0 0 360 40"
                  className="w-full max-w-[360px] h-10 shrink-0 overflow-visible"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M180 0 V14 M180 14 C180 22, 60 16, 60 40 M180 14 V40 M180 14 C180 22, 300 16, 300 40"
                    stroke="#FFFFFF"
                    strokeOpacity="0.85"
                    strokeWidth="3"
                  />
                  <path
                    d="M180 0 V14 M180 14 C180 22, 60 16, 60 40 M180 14 V40 M180 14 C180 22, 300 16, 300 40"
                    stroke="#00AEEF"
                    strokeOpacity="0.9"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    className="animate-dash-flow"
                  />
                </svg>
              </div>

              {/* Bottom 3 Outcome Cards */}
              <div
                key={`outcomes-${activeLayer.id}`}
                className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300"
              >
                {activeLayer.outcomes.map((out) => {
                  const OutIcon = out.icon;
                  return (
                    <div
                      key={out.title}
                      className="bg-white/95 backdrop-blur-md rounded-xl p-2.5 sm:p-3 border border-white shadow-[0_10px_24px_rgba(15,23,42,0.12)] hover:-translate-y-0.5 transition-transform duration-200 flex flex-col justify-between gap-2.5 min-h-[112px]"
                    >
                      <div className="space-y-1.5">
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center ${out.iconBg}`}
                        >
                          <OutIcon className="w-3.5 h-3.5" />
                        </span>
                        <div className="text-[11px] font-bold text-[#343434] leading-tight">
                          {out.title}
                        </div>
                        <p className="text-[9.5px] sm:text-[10px] text-[#575454] leading-snug line-clamp-2">
                          {out.detail}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-full border text-[9px] font-bold ${out.statusClass}`}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        <span>{out.status}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>

          {/* Right Vertical Selector List + Bottom CTA Pair */}
          <ScrollReveal variant="right" delay={120} className="lg:col-span-6 lg:border-l border-slate-200/90 flex flex-col justify-between">
            <div className="divide-y divide-slate-200/90">
              {PLATFORM_LAYERS.map((layer, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-expanded={isActive}
                    className={`w-full text-left px-4 sm:px-8 transition-colors cursor-pointer ${
                      isActive
                        ? "py-6 sm:py-7 bg-[#F2FBFF] border-t-2 border-t-[#00AEEF]"
                        : "py-5 sm:py-6 hover:bg-white"
                    }`}
                  >
                    <div
                      className={`text-lg sm:text-xl tracking-tight transition-colors ${
                        isActive
                          ? "font-bold text-[#343434]"
                          : "font-medium text-[#808080] hover:text-[#343434]"
                      }`}
                    >
                      {layer.title}
                    </div>
                    {isActive && (
                      <p className="text-xs sm:text-sm text-[#575454] leading-relaxed mt-2 max-w-md">
                        {layer.description}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="px-4 sm:px-8 py-6 border-t border-slate-200/90 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(activeLayer.primaryCta.path)}
                className="px-5 py-2.5 rounded-lg bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                {activeLayer.primaryCta.label}
              </button>
              <button
                type="button"
                onClick={() => onNavigate(activeLayer.secondaryCta.path)}
                className="px-5 py-2.5 rounded-lg bg-white hover:bg-[#F2FBFF] text-[#343434] border border-slate-300 hover:border-[#00AEEF] text-xs font-semibold transition-colors cursor-pointer"
              >
                {activeLayer.secondaryCta.label}
              </button>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
