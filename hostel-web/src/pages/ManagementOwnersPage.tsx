import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Gauge,
  Globe2,
  LayoutDashboard,
  Lock,
  MessageCircle,
  Phone,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PublicFooter from "@/components/PublicFooter";
import RegisterHostelSection from "@/components/public/RegisterHostelSection";
import ScrollReveal, { AnimatedCounter } from "@/components/home/ScrollReveal";

type PreviewTab = "OVERVIEW" | "BRANCHES" | "ENQUIRIES";
type WorkbenchKey = "BRANCHES" | "LEADS" | "BILLING";

const WORKBENCH_TABS: Array<{
  key: WorkbenchKey;
  step: string;
  tabLabel: string;
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  bullets: string[];
  ctaLabel: string;
  ctaPath: string;
  image: string;
  imageAlt: string;
  badgeText: string;
  metrics: Array<{ label: string; value: string; note: string }>;
}> = [
  {
    key: "BRANCHES",
    step: "01",
    tabLabel: "Multi-Branch Control",
    eyebrow: "Branches & Bed Inventory",
    title: "Manage Every Branch",
    highlight: "From One Workspace",
    description:
      "Add properties by district, assign scoped warden permissions, and track rooms, 1–8 sharing beds, and live vacancies in real time.",
    bullets: [
      "Switch branches in one click from the portal header",
      "Organize AC & Non-AC sharing tiers cleanly per branch",
      "Assign strict module-level access per warden account",
    ],
    ctaLabel: "Open Owner Console",
    ctaPath: "/login",
    image: "/images/pathway-management.jpg",
    imageAlt: "Multi-Branch Hostel Building Management",
    badgeText: "Live Branch Sync",
    metrics: [
      { label: "Branches Setup", value: "3 Active", note: "Velachery · OMR · Guindy" },
      { label: "Warden Access", value: "Role-Based", note: "Per-branch permissions" },
    ],
  },
  {
    key: "LEADS",
    step: "02",
    tabLabel: "Direct Admission Leads",
    eyebrow: "Find a Stay Storefront",
    title: "Convert Enquiries",
    highlight: "Directly With Residents",
    description:
      "Publish up to 10 room photos, sharing tariffs, amenities, and Google Maps link inside My Hostel to receive direct resident enquiries.",
    bullets: [
      "Featured directly on Find a Stay & Property Detail pages",
      "Approve online pre-registrations directly in your portal",
      "Built-in absconded tenant screening during onboarding",
    ],
    ctaLabel: "View Find a Stay",
    ctaPath: "/find-a-stay",
    image: "/images/dock-marketplace.jpg",
    imageAlt: "ZayoStays Hostel Room Storefront",
    badgeText: "Direct Owner Connect",
    metrics: [
      { label: "Guided Tours", value: "6 Scheduled", note: "Direct visit calendar" },
      { label: "Pre-Registrations", value: "4 Pending", note: "Ready for approval" },
    ],
  },
  {
    key: "BILLING",
    step: "03",
    tabLabel: "Rent, EB & Settlements",
    eyebrow: "Automated Finance Engine",
    title: "Automate Monthly Rent",
    highlight: "& EB Meter Splits",
    description:
      "Record room electricity readings once, split units automatically per occupant, issue digital rent receipts, and settle checkouts cleanly.",
    bullets: [
      "Room-level EB readings with fair per-bed auto split",
      "Pending vs collected rent tracked across every branch",
      "Notice period, damages & final checkout PDF statements",
    ],
    ctaLabel: "Create Owner Account",
    ctaPath: "/register",
    image: "/images/dock-software.jpg",
    imageAlt: "Automated Rent & EB Billing Dashboard",
    badgeText: "Automated Ledger",
    metrics: [
      { label: "Monthly Collection", value: "₹9.4L", note: "Rent + EB split synced" },
      { label: "Checkout Settlements", value: "100%", note: "PDF statement ready" },
    ],
  },
];

const ROLE_SUMMARIES = [
  {
    title: "Owner / Admin",
    scope: "Central Financial Control",
    icon: ShieldCheck,
    barClass: "from-[#00AEEF] to-[#0095CE]",
    accent: "bg-[#DEF4FC] text-[#0095CE]",
    capabilities: [
      "Consolidated collection, expense & occupancy dashboard",
      "Create branches, set room tariffs & approve pre-registrations",
      "Manage staff accounts and per-module permissions",
    ],
  },
  {
    title: "Warden & Managers",
    scope: "Branch Floor Operations",
    icon: UserCheck,
    barClass: "from-[#F59E0B] to-[#D97706]",
    accent: "bg-[#FEF3C7] text-[#D97706]",
    capabilities: [
      "Scoped access strictly to assigned branches & modules",
      "Update EB readings, visitor logs, food menus & tickets",
      "Manage check-ins, notice periods & room handovers",
    ],
  },
  {
    title: "Residents Portal",
    scope: "Self-Service Experience",
    icon: Users,
    barClass: "from-[#F26B6B] to-[#E05252]",
    accent: "bg-[#FFE8E8] text-[#D13B3B]",
    capabilities: [
      "View monthly rent dues, EB shares & payment receipts",
      "Check weekly meal timetable, notices & stay rules",
      "Raise maintenance complaints & checkout notices online",
    ],
  },
];

const ROLLOUT_STEPS = [
  {
    step: "01",
    title: "Create owner workspace & add branches",
    detail: "Sign up free, add properties by area, and configure 1–8 sharing room tiers.",
  },
  {
    step: "02",
    title: "Invite wardens & automate rent + EB",
    detail: "Set role-scoped access and turn on automated monthly rent & electricity splits.",
  },
  {
    step: "03",
    title: "Go live on Find a Stay with 0% fee",
    detail: "Publish real photos and tariffs in My Hostel for direct tour & admission leads.",
  },
];

const OWNER_FAQS = [
  {
    q: "Can I manage multiple hostel branches from a single login?",
    a: "Yes. Add properties across districts in Branches, monitor bed capacity per building, and switch branches directly from the header.",
  },
  {
    q: "How do tenant leads reach my portal?",
    a: "Once My Hostel is published with photos, tariffs, and map link, your stay appears on Home and Find a Stay to bring you direct resident enquiries.",
  },
  {
    q: "Can I restrict what wardens can view or edit?",
    a: "Yes. Per-module permissions let you allow wardens to log EB readings and maintenance while keeping finances restricted.",
  },
  {
    q: "How fast can my hostel go live?",
    a: "Sign up via Create Owner Account in minutes or book a same-day guided setup with our Chennai onboarding desk below.",
  },
];

export default function ManagementOwnersPage() {
  const navigate = useNavigate();

  const [previewTab, setPreviewTab] = useState<PreviewTab>("OVERVIEW");
  const [activeWorkbench, setActiveWorkbench] = useState<WorkbenchKey>("BRANCHES");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [hostelName, setHostelName] = useState("");
  const [cityArea, setCityArea] = useState("");
  const [branchCount, setBranchCount] = useState("1 Branch");
  const [totalBeds, setTotalBeds] = useState("");
  const [inquiryGoal, setInquiryGoal] = useState("Software + Tenant Leads");
  const [ownerPhone, setOwnerPhone] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const currentWorkbench =
    WORKBENCH_TABS.find((t) => t.key === activeWorkbench) ?? WORKBENCH_TABS[0];

  const handleOwnerInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(
      `Request received for ${hostelName || "your property"} (${branchCount}). Our partner team will call ${ownerPhone}.`
    );
    setHostelName("");
    setCityArea("");
    setBranchCount("1 Branch");
    setTotalBeds("");
    setInquiryGoal("Software + Tenant Leads");
    setOwnerPhone("");
  };

  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex flex-col selection:bg-[#00AEEF] selection:text-white antialiased">
      <Navbar />

      {/* ── Section 1: Modern SaaS Hero + Interactive Console & Telemetry Chips ── */}
      <section className="relative bg-gradient-to-b from-[#F4F9FD] via-[#F8FAFC] to-white pt-10 sm:pt-14 pb-16 sm:pb-24 px-4 sm:px-8 border-b border-slate-200/80 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-55"
          style={{
            backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/5 w-[520px] h-[520px] rounded-full bg-[#00AEEF]/12 blur-3xl animate-float-slow"
        />

        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-5 space-y-5 sm:space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold tracking-wide text-[#0F172A] uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#00AEEF] animate-pulse" />
              Hostel Operations SaaS
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-[-0.01em] text-[#0F172A] leading-[1.24]">
              Control Branches,{" "}
              <span className="block mt-1.5 sm:mt-2 text-[#00AEEF]">
                Rent &amp; Direct Leads
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 font-medium leading-[1.7]">
              Modern multi-branch software for hostel management owners—automate rent, EB meter splits, warden access, and direct online admissions.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-bold shadow-[0_10px_24px_rgba(0,174,239,0.25)] transition-all cursor-pointer group"
              >
                <span>Create Owner Account</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#F2FBFF] text-[#0F172A] border border-slate-200 hover:border-[#00AEEF] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <span>Open Owner Portal</span>
                <ArrowUpRight className="w-4 h-4 text-[#00AEEF]" />
              </button>
            </div>

            {/* Compact Live Stat Counters */}
            <div className="pt-5 border-t border-slate-200/80 grid grid-cols-3 gap-4">
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums leading-none">
                  <AnimatedCounter target={10} suffix="+" />
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-1.5">
                  Active Branches
                </div>
              </div>
              <div className="border-l border-slate-200 pl-4">
                <div className="text-xl sm:text-2xl font-extrabold text-[#00AEEF] tabular-nums leading-none">
                  <AnimatedCounter target={100} suffix="%" />
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-1.5">
                  Direct Leads
                </div>
              </div>
              <div className="border-l border-slate-200 pl-4">
                <div className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums leading-none">
                  <AnimatedCounter target={100} suffix="%" />
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-1.5">
                  Auto EB &amp; Rent
                </div>
              </div>
            </div>
          </div>

          {/* Right: Glowing Browser Console Mockup + Telemetry Overlays */}
          <div className="lg:col-span-7 relative animate-in fade-in zoom-in-95 duration-700">
            {/* Soft Ambient Spotlight Behind Window */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-[#00AEEF]/15 via-[#5CCEF9]/10 to-indigo-400/10 blur-xl"
            />

            <div className="relative bg-white rounded-2xl border border-slate-200/90 shadow-[0_24px_70px_rgba(15,23,42,0.12)] overflow-hidden">
              {/* Browser Chrome */}
              <div className="bg-slate-950 px-4 py-2.5 flex items-center justify-between gap-3 text-white">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 px-2.5 py-0.5 rounded-md bg-white/10 text-[10.5px] font-medium text-slate-300 hidden sm:inline-block">
                    portal.zayostays.com/dashboard
                  </span>
                </div>

                <div className="inline-flex bg-slate-800/90 rounded-lg p-0.5 text-[11px] font-semibold">
                  {(
                    [
                      { key: "OVERVIEW", label: "Overview" },
                      { key: "BRANCHES", label: "Branches" },
                      { key: "ENQUIRIES", label: "Enquiries" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setPreviewTab(t.key)}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                        previewTab === t.key
                          ? "bg-[#00AEEF] text-white shadow-2xs"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mini App Body With Sidebar Rail */}
              <div className="grid grid-cols-12 min-h-[375px]">
                {/* Sidebar Rail */}
                <div className="hidden sm:flex sm:col-span-4 bg-[#F8FAFC] border-r border-slate-200/80 p-4 flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#EAF8FF] border border-[#CAF1FF] text-[#0095CE] text-xs font-bold">
                      <LayoutDashboard className="w-4 h-4 shrink-0" />
                      <span>Owner Console</span>
                    </div>
                    {[
                      { label: "Branches (3)", icon: Building2 },
                      { label: "Rent & EB Split", icon: Receipt },
                      { label: "Find a Stay Leads", icon: Globe2 },
                      { label: "Floor Staff", icon: ShieldCheck },
                    ].map((nav) => {
                      const NavIcon = nav.icon;
                      return (
                        <div
                          key={nav.label}
                          className="flex items-center gap-2 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-600"
                        >
                          <NavIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{nav.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Embedded Real Visual Card */}
                  <div className="rounded-xl overflow-hidden border border-slate-200 relative h-24 group">
                    <img
                      src="/images/hero-card-software.jpg"
                      alt="Owner SaaS Analytics"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
                    <div className="absolute bottom-2 left-2.5 right-2.5 text-white flex items-end justify-between">
                      <div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#5CCEF9]">
                          Live Sync
                        </div>
                        <div className="text-[11px] font-bold leading-tight">
                          88.7% Filled
                        </div>
                      </div>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    </div>
                  </div>
                </div>

                {/* Main Live Canvas */}
                <div
                  key={previewTab}
                  className="col-span-12 sm:col-span-8 p-5 flex flex-col justify-between gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300"
                >
                  {previewTab === "OVERVIEW" && (
                    <>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#00AEEF]">
                            Consolidated Snapshot
                          </div>
                          <div className="text-base font-extrabold text-[#0F172A]">
                            Monthly Operations Overview
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <TrendingUp className="w-3 h-3" />
                          +12% MoM
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl border border-slate-200/80 p-3 bg-[#F8FAFC]">
                          <div className="text-[10.5px] font-medium text-slate-500">Occupancy</div>
                          <div className="text-lg font-extrabold text-[#0F172A] mt-0.5 tabular-nums">
                            142/160
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 mt-2 overflow-hidden">
                            <div className="h-full w-[88%] rounded-full bg-[#00AEEF]" />
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 p-3 bg-[#F8FAFC]">
                          <div className="text-[10.5px] font-medium text-slate-500">Collected</div>
                          <div className="text-lg font-extrabold text-[#0F172A] mt-0.5 tabular-nums">
                            ₹9.4L
                          </div>
                          <div className="text-[10px] font-semibold text-emerald-600 mt-1">
                            94% settled
                          </div>
                        </div>
                        <div className="rounded-xl border border-[#CAF1FF] p-3 bg-[#F2FBFF]">
                          <div className="text-[10.5px] font-medium text-slate-500">Leads</div>
                          <div className="text-lg font-extrabold text-[#00AEEF] mt-0.5 tabular-nums">
                            9 New
                          </div>
                          <div className="text-[10px] font-semibold text-[#0095CE] mt-1">
                            0% Fee
                          </div>
                        </div>
                      </div>

                      {/* Mini Sparkline Bars */}
                      <div className="rounded-xl border border-slate-200/80 p-3.5 bg-white space-y-2.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#0F172A]">Rent &amp; EB Collection Velocity</span>
                          <span className="font-semibold text-[#00AEEF]">Jan – Jun</span>
                        </div>
                        <div className="flex items-end gap-2 h-14 pt-1">
                          {[52, 68, 64, 80, 88, 96].map((h, i) => (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                              <div
                                className={`w-full rounded-t-md transition-all duration-500 ${
                                  i === 5
                                    ? "bg-gradient-to-t from-[#0095CE] to-[#00AEEF]"
                                    : "bg-[#BAE6FD]"
                                }`}
                                style={{ height: `${h}%` }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {previewTab === "BRANCHES" && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#00AEEF]">
                        Active Properties (3 Branches)
                      </div>
                      {[
                        { name: "Main Block · Velachery", type: "Gents", beds: "54 / 60", pct: "90%", warden: "Karthik R." },
                        { name: "Annex Residence · OMR", type: "Co-Living", beds: "48 / 50", pct: "96%", warden: "Deepa M." },
                        { name: "Park View · Guindy", type: "Ladies", beds: "40 / 50", pct: "80%", warden: "Anitha S." },
                      ].map((b) => (
                        <div
                          key={b.name}
                          className="rounded-xl border border-slate-200/80 p-3 space-y-2 hover:border-[#00AEEF]/60 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-[#0F172A]">{b.name}</div>
                              <div className="text-[11px] text-slate-500">
                                {b.type} · Warden: {b.warden}
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-[#EAF8FF] text-[#0095CE] text-[11px] font-bold">
                              {b.beds}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full rounded-full bg-[#00AEEF]" style={{ width: b.pct }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {previewTab === "ENQUIRIES" && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#00AEEF]">
                        Incoming Find a Stay Leads
                      </div>
                      {[
                        { applicant: "Praveen Kumar", intent: "Pre-Register · 2-Sharing AC", status: "PENDING" },
                        { applicant: "Harini Devi", intent: "Guided Visit · 10:00 AM Tomorrow", status: "TOUR BOOKED" },
                        { applicant: "Suresh Babu", intent: "Pre-Register · 3-Sharing Non-AC", status: "PENDING" },
                      ].map((lead) => (
                        <div
                          key={lead.applicant}
                          className="rounded-xl border border-slate-200/80 p-3 flex items-center justify-between gap-2 hover:border-[#00AEEF]/50 transition-colors"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0F172A]">{lead.applicant}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{lead.intent}</div>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              lead.status === "PENDING"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-[#EAF8FF] text-[#0095CE] border border-[#CAF1FF]"
                            }`}
                          >
                            {lead.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Real-time owner &amp; warden modules</span>
                    <button
                      type="button"
                      onClick={() => navigate("/login")}
                      className="font-bold text-[#00AEEF] hover:text-[#0095CE] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Launch Portal</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 2: Interactive Software Stage With Layered Product UI Telemetry ── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-white">
        <div className="max-w-7xl mx-auto space-y-10">
          <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF8FF] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-2.5">
                Interactive Software Workbench
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-extrabold text-[#0F172A] tracking-[-0.01em] leading-[1.24]">
                One Suite for{" "}
                <span className="block mt-1.5 sm:mt-2 text-[#00AEEF]">
                  Every Hostel Workflow
                </span>
              </h2>
            </div>

            {/* Segmented Pill Switcher */}
            <div className="inline-flex flex-wrap gap-1.5 bg-[#F8FAFC] p-1.5 rounded-2xl border border-slate-200/90">
              {WORKBENCH_TABS.map((tab) => {
                const isActive = tab.key === activeWorkbench;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveWorkbench(tab.key)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                      isActive
                        ? "bg-[#0F172A] text-white shadow-sm"
                        : "text-slate-600 hover:text-[#0F172A] hover:bg-white"
                    }`}
                  >
                    <span className={isActive ? "text-[#00AEEF]" : "text-slate-400"}>
                      {tab.step}
                    </span>
                    <span>{tab.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </ScrollReveal>

          {/* Active Workbench Stage Card (Full-Bleed Visual Design) */}
          <ScrollReveal delay={80} className="max-w-6xl mx-auto">
            <div
              key={currentWorkbench.key}
              className="rounded-3xl border border-slate-200/90 bg-[#F8FAFC] shadow-[0_20px_50px_rgba(15,23,42,0.06)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch animate-in fade-in duration-300"
            >
              {/* Left Info + Live Metrics */}
              <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-4 bg-white">
                <div className="space-y-3">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#00AEEF]">
                    {currentWorkbench.step} · {currentWorkbench.eyebrow}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-[-0.01em] leading-[1.24]">
                    {currentWorkbench.title}{" "}
                    <span className="block mt-1 text-[#00AEEF]">
                      {currentWorkbench.highlight}
                    </span>
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {currentWorkbench.description}
                  </p>

                  <ul className="space-y-2 pt-0.5">
                    {currentWorkbench.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-xs font-semibold text-[#343434]">
                        <span className="w-4 h-4 rounded-full bg-[#EAF8FF] text-[#00AEEF] flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2.5">
                    {currentWorkbench.metrics.map((m) => (
                      <div key={m.label} className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-2.5">
                        <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                          {m.label}
                        </div>
                        <div className="text-sm font-extrabold text-[#0F172A] mt-0.5">
                          {m.value}
                        </div>
                        <div className="text-[10px] font-medium text-[#0095CE] mt-0.5">
                          {m.note}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(currentWorkbench.ctaPath)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold shadow-xs transition-all cursor-pointer group"
                  >
                    <span>{currentWorkbench.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Right High-Impact Full-Bleed Visual Stage */}
              <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[340px] group overflow-hidden">
                <img
                  src={currentWorkbench.image}
                  alt={currentWorkbench.imageAlt}
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/15 to-transparent" />

                <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-extrabold text-[#0F172A] shadow-md">
                  <Sparkles className="w-3 h-3 text-[#00AEEF]" />
                  <span>{currentWorkbench.badgeText}</span>
                </div>

                <div className="absolute inset-x-4 bottom-4 bg-white/95 backdrop-blur-md rounded-2xl border border-white p-3 sm:p-3.5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#0095CE]">
                      Included in Management Portal
                    </div>
                    <div className="text-xs sm:text-[13px] font-extrabold text-[#0F172A]">
                      {currentWorkbench.imageAlt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/register")}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-[#0F172A] hover:bg-[#00AEEF] text-white text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Start Free →
                  </button>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Clickable 3-Image Quick Switcher */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                key: "BRANCHES" as WorkbenchKey,
                title: "Multi-Branch Directory",
                caption: "Switch districts & track live bed counts",
                img: "/images/hero-residence.jpg",
              },
              {
                key: "LEADS" as WorkbenchKey,
                title: "Direct Marketplace Card",
                caption: "Guided tours & pre-registrations",
                img: "/images/community-lounge.jpg",
              },
              {
                key: "BILLING" as WorkbenchKey,
                title: "Rent, EB & Daily Dining",
                caption: "Per-bed EB split & meal schedules",
                img: "/images/community-dining.jpg",
              },
            ].map((card, idx) => {
              const selected = activeWorkbench === card.key;
              return (
                <ScrollReveal key={card.key} delay={idx * 80}>
                  <button
                    type="button"
                    onClick={() => setActiveWorkbench(card.key)}
                    className={`w-full text-left rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer group ${
                      selected
                        ? "border-[#00AEEF] ring-2 ring-[#00AEEF]/25 shadow-md -translate-y-0.5"
                        : "border-slate-200 hover:border-[#00AEEF]/60 hover:shadow-md"
                    }`}
                  >
                    <div className="relative h-36 overflow-hidden">
                      <img
                        src={card.img}
                        alt={card.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/15 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 text-white flex items-end justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold">{card.title}</div>
                          <div className="text-[11px] text-slate-200">{card.caption}</div>
                        </div>
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            selected ? "bg-[#00AEEF] text-white" : "bg-white/20 text-white"
                          }`}
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Section 3: Asymmetric SaaS Bento Architecture With Visual Micro-Widgets ── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-[#F8FAFC] border-t border-slate-200/80 text-[#0F172A]">
        <div className="max-w-7xl mx-auto space-y-12">
          <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200/80 pb-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF8FF] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-2.5">
                Complete SaaS Architecture
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-extrabold tracking-[-0.01em] leading-[1.24] text-[#0F172A]">
                Every Module Built for{" "}
                <span className="block mt-1.5 sm:mt-2 text-[#00AEEF]">
                  Daily Hostel Operations
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F172A] hover:bg-[#00AEEF] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer group"
            >
              <span>Launch Your Branches</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </ScrollReveal>

          {/* Asymmetric 12-Column SaaS Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Tile 1 (Wide White): Branches & Inventory + Occupancy Bar */}
            <ScrollReveal className="lg:col-span-7">
              <div className="h-full rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between gap-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span className="w-11 h-11 rounded-2xl bg-[#EAF8FF] text-[#00AEEF] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-extrabold text-[#0F172A]">Branches &amp; Inventory</h3>
                      <p className="text-xs text-slate-500">Centralize every building, floor &amp; room sharing tier.</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold">
                    88.7% Live Fill
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { name: "Multi-Branch", detail: "District setup & instant branch switcher" },
                    { name: "Rooms Matrix", detail: "1–8 sharing AC & Non-AC bed caps" },
                    { name: "Staff Roles", detail: "Granular module access for wardens" },
                  ].map((m) => (
                    <div key={m.name} className="rounded-2xl bg-[#F8FAFC] border border-slate-200/70 p-4 space-y-1">
                      <div className="text-xs font-extrabold text-[#0F172A]">{m.name}</div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{m.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>

            {/* Tile 2 (Photo Backdrop Glass): Leads & Admissions */}
            <ScrollReveal delay={80} className="lg:col-span-5">
              <div className="h-full rounded-3xl overflow-hidden relative min-h-[250px] p-6 sm:p-8 flex flex-col justify-between text-white shadow-md group">
                <img
                  src="/images/dock-marketplace.jpg"
                  alt="My Hostel Storefront & Leads"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-900/50 to-slate-950/90" />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00AEEF] text-white text-[10px] font-bold uppercase tracking-wider">
                    <Globe2 className="w-3 h-3" />
                    Find a Stay Storefront
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs text-[10.5px] font-bold text-[#5CCEF9]">
                    0% Fee
                  </span>
                </div>

                <div className="relative z-10 space-y-2.5 pt-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>New Tour Request · Velachery Block</span>
                  </div>
                  <h3 className="text-xl font-extrabold">Leads &amp; Admissions</h3>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Publish 10 photos, tariffs &amp; Google Maps pin to receive direct tours and online pre-registrations.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Tile 3 (High-Contrast Dark Slate): Billing, EB & Finance */}
            <ScrollReveal delay={120} className="lg:col-span-5">
              <div className="h-full rounded-3xl bg-[#0F172A] text-white p-6 sm:p-8 shadow-md flex flex-col justify-between gap-6">
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-2xl bg-[#00AEEF]/20 text-[#5CCEF9] flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/10 text-[#5CCEF9] text-[10px] font-bold uppercase tracking-wider">
                    Automated Ledger
                  </span>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xl font-extrabold">Billing, EB &amp; Finance</h3>
                  <div className="space-y-2 text-xs text-slate-300">
                    <div className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Gauge className="w-4 h-4 text-[#00AEEF]" />
                        <span>EB Auto Per-Bed Split</span>
                      </span>
                      <span className="text-[10.5px] font-bold text-emerald-400">Synced</span>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-[#00AEEF]" />
                        <span>Monthly Rent Receipts</span>
                      </span>
                      <span className="text-[10.5px] font-bold text-[#5CCEF9]">Instant</span>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#00AEEF]" />
                        <span>Checkout Settlements</span>
                      </span>
                      <span className="text-[10.5px] font-bold text-slate-300">PDF Report</span>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Tile 4 (Wide Soft Sky): Daily Operations & Food */}
            <ScrollReveal delay={160} className="lg:col-span-7">
              <div className="h-full rounded-3xl bg-gradient-to-br from-[#F2FBFF] via-white to-white border border-[#CAF1FF] p-6 sm:p-8 shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between gap-6">
                <div className="flex items-center gap-3.5">
                  <span className="w-11 h-11 rounded-2xl bg-[#00AEEF] text-white flex items-center justify-center shrink-0">
                    <UtensilsCrossed className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0F172A]">Daily Operations &amp; Food</h3>
                    <p className="text-xs text-slate-600">Keep floor staff aligned and residents updated daily.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { name: "Tickets & Repairs", detail: "Log complaints & track maintenance resolution" },
                    { name: "Visitors & Rules", detail: "Digital visitor entries, notices & hostel rules" },
                    { name: "Weekly & Sunday Menu", detail: "Share daily dining & Sunday special timetables" },
                  ].map((m) => (
                    <div key={m.name} className="rounded-2xl bg-white border border-[#DEF4FC] p-4 space-y-1 shadow-2xs">
                      <div className="text-xs font-extrabold text-[#0095CE]">{m.name}</div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{m.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* 3-Role Persona Cards With Gradient Top Hairlines */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
            {ROLE_SUMMARIES.map((role, idx) => {
              const Icon = role.icon;
              return (
                <ScrollReveal key={role.title} delay={idx * 90}>
                  <div className="h-full rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden hover:-translate-y-1 hover:shadow-md transition-all duration-300">
                    <div className={`h-1 w-full bg-gradient-to-r ${role.barClass}`} />
                    <div className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[10.5px] font-bold text-[#00AEEF] uppercase tracking-wider">
                            {role.scope}
                          </div>
                          <h3 className="text-base font-extrabold text-[#0F172A] mt-0.5">{role.title}</h3>
                        </div>
                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${role.accent}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {role.capabilities.map((cap) => (
                          <li key={cap} className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                            <BedDouble className="w-3.5 h-3.5 text-[#00AEEF] shrink-0 mt-0.5" />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      <RegisterHostelSection
        secondaryLabel="Request Walkthrough"
        onSecondaryAction={() =>
          document.getElementById("owner-onboarding")?.scrollIntoView({ behavior: "smooth" })
        }
        sectionBgClass="bg-white border-t border-slate-200/70"
      />

      {/* ── Section 5: Partner Onboarding Desk, Animated Steps & Request Form ── */}
      <section
        id="owner-onboarding"
        className="scroll-mt-20 py-16 sm:py-24 px-4 sm:px-8 bg-[#F8FAFC] border-t border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <ScrollReveal variant="left" className="lg:col-span-5 space-y-9">
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md relative h-44 group bg-white">
              <img
                src="/images/card-software.jpg"
                alt="Partner Onboarding Desk"
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white flex items-end justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5CCEF9]">
                    Dedicated Onboarding Team
                  </span>
                  <div className="text-base font-extrabold leading-tight mt-0.5">
                    Guided Branch &amp; Tariff Setup
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white text-[#0F172A] text-[10px] font-extrabold shrink-0">
                  Same-Day Live
                </span>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00AEEF]">
                  Onboarding Process
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-[-0.01em] mt-1.5 leading-[1.24]">
                  Launch Hostel Operations{" "}
                  <span className="block mt-1.5 sm:mt-2 text-[#00AEEF]">
                    in Three Steps
                  </span>
                </h2>
              </div>

              <div className="space-y-3">
                {ROLLOUT_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl bg-white border border-slate-200/80 p-4 flex items-start gap-3.5 hover:border-[#00AEEF]/60 hover:shadow-2xs transition-all"
                  >
                    <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0F172A] to-slate-700 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A]">{item.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Smooth Animated FAQ */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200/80">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 pt-2">
                Common Owner Questions
              </div>
              {OWNER_FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.q}
                    className={`rounded-xl border bg-white px-4 py-3 transition-all duration-300 ${
                      isOpen ? "border-[#00AEEF]/60 shadow-2xs" : "border-slate-200/80"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="text-xs sm:text-[13px] font-bold text-[#0F172A] group-hover:text-[#00AEEF] transition-colors">
                        {faq.q}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
                          isOpen ? "rotate-180 text-[#00AEEF]" : "text-slate-400"
                        }`}
                      />
                    </button>
                    <div
                      className={`grid transition-all duration-300 ease-out ${
                        isOpen ? "grid-rows-[1fr] opacity-100 mt-2" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="text-xs text-slate-600 leading-relaxed">{faq.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>

          {/* Right Callback & Setup Form */}
          <ScrollReveal variant="right" delay={100} className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_20px_50px_rgba(15,23,42,0.08)] overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0F172A] via-[#00AEEF] to-[#5CCEF9]" />
              <div className="p-6 sm:p-9">
                <div className="flex items-start justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00AEEF]">
                      Partner Onboarding Desk
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-[-0.01em] leading-[1.24] mt-1.5">
                      Request a walkthrough or listing setup
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                      Share your branch count and city—our onboarding team will configure your portal and listing.
                    </p>
                  </div>
                  <span className="hidden sm:flex w-10 h-10 rounded-xl bg-[#EAF8FF] text-[#00AEEF] items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </span>
                </div>

                <form onSubmit={handleOwnerInquiry} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Hostel or Organization Name
                    </label>
                    <input
                      type="text"
                      required
                      value={hostelName}
                      onChange={(e) => setHostelName(e.target.value)}
                      placeholder="e.g. Brindhavanam Residences"
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        City / Areas
                      </label>
                      <input
                        type="text"
                        required
                        value={cityArea}
                        onChange={(e) => setCityArea(e.target.value)}
                        placeholder="e.g. Velachery, Chennai"
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Number of Branches
                      </label>
                      <select
                        value={branchCount}
                        onChange={(e) => setBranchCount(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors cursor-pointer"
                      >
                        <option>1 Branch</option>
                        <option>2–3 Branches</option>
                        <option>4–6 Branches</option>
                        <option>7+ Branches</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Total Bed Capacity
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={totalBeds}
                        onChange={(e) => setTotalBeds(e.target.value)}
                        placeholder="e.g. 120"
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        What You Need
                      </label>
                      <select
                        value={inquiryGoal}
                        onChange={(e) => setInquiryGoal(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors cursor-pointer"
                      >
                        <option>Software + Tenant Leads</option>
                        <option>Multi-Branch Software Only</option>
                        <option>Marketplace Listing &amp; Enquiries</option>
                        <option>Custom Walkthrough Demo</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Owner Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="+91 98848 25258"
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#0F172A] hover:bg-[#00AEEF] text-white font-bold text-sm py-3.5 rounded-xl transition-colors cursor-pointer shadow-xs"
                  >
                    Request Onboarding Callback
                  </button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-slate-600 font-medium">
                    Prefer direct contact with our partner desk?
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href="tel:+919884825258"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F2FBFF] hover:bg-[#DEF4FC] border border-[#CAF1FF] text-[#0095CE] font-semibold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#00AEEF]" />
                      <span>+91 98848 25258</span>
                    </a>
                    <a
                      href="https://wa.me/919884825258"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-amber-600" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
