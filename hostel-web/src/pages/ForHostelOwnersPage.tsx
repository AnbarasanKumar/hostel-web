import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarCheck,
  Check,
  ChevronRight,
  FileText,
  Gauge,
  Globe2,
  Lock,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Receipt,
  ShieldCheck,
  UserCheck,
  Users,
  UtensilsCrossed,
  Wallet,
  Wrench,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PublicFooter from "@/components/PublicFooter";

type PreviewTab = "OVERVIEW" | "BRANCHES" | "ENQUIRIES";

const MODULE_GROUPS = [
  {
    group: "Branches & Inventory",
    icon: Building2,
    summary: "Centralize every hostel building and room configuration.",
    modules: [
      { name: "Multi-Branch Console", detail: "Create branches by city & district, track bed caps, switch instantly." },
      { name: "Rooms & Beds Matrix", detail: "Manage 1 to 8 sharing, AC / Non-AC tiers, and live vacancy status." },
      { name: "Staff & Permissions", detail: "Onboard wardens and grant module-level access per property." },
    ],
  },
  {
    group: "Leads & Admissions",
    icon: Globe2,
    summary: "Fill vacant beds directly from the ZayoStays marketplace.",
    modules: [
      { name: "My Hostel Storefront", detail: "Publish up to 10 photos, amenities, sharing tariffs & Google Maps link." },
      { name: "Tour & Bed Enquiries", detail: "Receive direct guided visit schedules and online pre-registrations." },
      { name: "Tenant Onboarding", detail: "Review pending applicants, check absconded records & assign beds." },
    ],
  },
  {
    group: "Billing, EB & Finance",
    icon: Receipt,
    summary: "Replace manual registers with transparent monthly accounting.",
    modules: [
      { name: "Monthly Rent & Payments", detail: "Monitor collected vs pending rent with digital payment logs." },
      { name: "EB Meter & Auto Split", detail: "Enter previous/current meter readings to split electricity dues." },
      { name: "Expenses & Checkouts", detail: "Track property expenses, damages, notice periods & final settlements." },
    ],
  },
  {
    group: "Daily Operations & Food",
    icon: UtensilsCrossed,
    summary: "Keep residents informed and floor teams aligned every day.",
    modules: [
      { name: "Complaints & Maintenance", detail: "Log resident tickets, assign repair work & track resolution status." },
      { name: "Visitor Log & Notices", detail: "Maintain visitor entry records, announcements & hostel stay rules." },
      { name: "Weekly & Sunday Meals", detail: "Publish daily meal schedules and Sunday special timetables." },
    ],
  },
];

const ROLE_SUMMARIES = [
  {
    title: "Owner / Admin",
    scope: "Central Financial & Branch Control",
    icon: ShieldCheck,
    capabilities: [
      "Unified collection, expense & vacancy dashboard",
      "Create branches, configure room tariffs & approve pre-registrations",
      "Control staff accounts and per-module warden permissions",
    ],
  },
  {
    title: "Warden & Managers",
    scope: "Branch Floor Operations",
    icon: UserCheck,
    capabilities: [
      "Scoped access only to assigned branches and permitted modules",
      "Update EB readings, visitor entries, food menus & maintenance",
      "Manage tenant check-ins, notice periods & checkouts cleanly",
    ],
  },
  {
    title: "Residents (Tenants)",
    scope: "Self-Service Portal",
    icon: Users,
    capabilities: [
      "View monthly rent ledger, EB shares & payment receipts",
      "Check weekly meal timetable, rules & property announcements",
      "Submit maintenance complaints and checkout notices online",
    ],
  },
];

const ROLLOUT_STEPS = [
  {
    step: "01",
    title: "Create your owner workspace & add branches",
    detail:
      "Register your organization, add one or more hostel branches with room sharing categories, and define bed capacities.",
  },
  {
    step: "02",
    title: "Invite wardens & digitize rent + EB workflows",
    detail:
      "Set granular staff permissions, bring in active resident records, and automate monthly rent & electricity splits.",
  },
  {
    step: "03",
    title: "Publish on Find Hostels for zero-brokerage leads",
    detail:
      "Upload residence photos and pricing inside My Hostel so prospective tenants book tours and pre-register directly.",
  },
];

const OWNER_FAQS = [
  {
    q: "Can I manage multiple hostel branches from a single login?",
    a: "Yes. Use the Branches module to add properties across neighborhoods or districts, track capacity per branch, and switch branches directly from the owner header without logging out.",
  },
  {
    q: "How do tenant leads and enquiries reach my team?",
    a: "Once your My Hostel storefront is published (with photos, category, sharing tariffs, and map location), your listing appears on Home and Find Hostels. Tour enquiries and online pre-registrations land straight in your portal with 0% brokerage.",
  },
  {
    q: "Can I limit what my wardens or staff can see and edit?",
    a: "Yes. Staff permissions let owners toggle exact access per module—such as allowing a warden to record EB readings and handle complaints while keeping expenses or staff settings restricted.",
  },
  {
    q: "How long does onboarding take for existing hostels?",
    a: "You can create your owner account immediately via Create Owner Account, or request a guided setup below for assistance importing tenants and configuring room tariffs.",
  },
];

export default function ForHostelOwnersPage() {
  const navigate = useNavigate();

  const [previewTab, setPreviewTab] = useState<PreviewTab>("OVERVIEW");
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

      {/* ── Architectural SaaS Hero + Interactive Console Preview ── */}
      <section className="relative bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white pt-12 sm:pt-16 pb-16 sm:pb-20 px-4 sm:px-8 border-b border-[#DEF4FC] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[360px] bg-gradient-to-b from-[#CAF1FF]/55 via-[#DEF4FC]/30 to-transparent blur-3xl"
        />

        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#CAF1FF] text-[11px] font-bold tracking-wide text-[#343434] uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#00AEEF] animate-pulse" />
              All-in-One Hostel Owner Software
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-[50px] font-extrabold tracking-[-0.01em] text-[#343434] leading-[1.32]">
              Manage All Branches,{" "}
              <span className="block mt-3 sm:mt-4 text-[#00AEEF]">
                Leads &amp; Hostel Billing
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#575454] leading-relaxed max-w-xl">
              Built for modern PG and hostel operators—centralize branch inventories, automate monthly rent and EB meter splits, and convert direct marketplace enquiries with zero brokerage.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer group"
              >
                <span>Create Owner Account</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#F2FBFF] text-[#343434] hover:text-[#0095CE] border border-[#CAF1FF] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Open Owner Portal</span>
                <ArrowUpRight className="w-4 h-4 text-[#00AEEF]" />
              </button>
              <a
                href="#owner-onboarding"
                className="px-2 py-2 text-xs sm:text-sm font-semibold text-[#0095CE] hover:underline"
              >
                Request walkthrough
              </a>
            </div>

            {/* Clean Hairline Key Highlights */}
            <div className="pt-5 mt-2 border-t border-[#DEF4FC] grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#808080]">
                  Architecture
                </div>
                <div className="text-sm font-bold text-[#343434] mt-1">
                  Multi-Branch Ready
                </div>
              </div>
              <div className="border-l border-[#DEF4FC] pl-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#808080]">
                  Marketplace
                </div>
                <div className="text-sm font-bold text-[#343434] mt-1">
                  0% Lead Commission
                </div>
              </div>
              <div className="border-l border-[#DEF4FC] pl-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#808080]">
                  Operations
                </div>
                <div className="text-sm font-bold text-[#343434] mt-1">
                  Auto Rent &amp; EB
                </div>
              </div>
            </div>
          </div>

          {/* Right: Interactive Product UI Mockup */}
          <div className="lg:col-span-6">
            <div className="bg-white rounded-2xl border border-[#DEF4FC] shadow-[0_24px_60px_rgba(0,174,239,0.12)] overflow-hidden">
              {/* Mock Window Topbar */}
              <div className="bg-[#F5FBFF] border-b border-[#DEF4FC] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#CAF1FF]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FDE68A]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FECACA]" />
                  <span className="ml-2 text-[11px] font-bold text-[#575454]">
                    Owner Console · Sample Preview
                  </span>
                </div>

                <div className="inline-flex bg-white border border-[#DEF4FC] rounded-lg p-0.5 text-[11px] font-semibold">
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
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        previewTab === t.key
                          ? "bg-[#00AEEF] text-white"
                          : "text-[#575454] hover:text-[#00AEEF]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Preview Content */}
              <div className="p-5 sm:p-6 space-y-5 min-h-[340px] flex flex-col justify-between">
                {previewTab === "OVERVIEW" && (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-semibold text-[#808080] uppercase tracking-wider">
                          Consolidated View
                        </div>
                        <div className="text-base font-extrabold text-[#343434]">
                          Monthly Operations Snapshot
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#DEF4FC] text-[#007EB0] text-[11px] font-bold">
                        All Branches
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl border border-[#F1F1F1] p-3.5 bg-[#F7F7F7]">
                        <div className="text-[11px] font-medium text-[#575454]">Occupancy</div>
                        <div className="text-xl font-extrabold text-[#343434] mt-1 tabular-nums">
                          142 / 160
                        </div>
                        <div className="text-[10px] font-semibold text-[#0095CE] mt-1">
                          18 beds open
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#F1F1F1] p-3.5 bg-[#F7F7F7]">
                        <div className="text-[11px] font-medium text-[#575454]">Collected</div>
                        <div className="text-xl font-extrabold text-[#343434] mt-1 tabular-nums">
                          ₹9.4L
                        </div>
                        <div className="text-[10px] font-semibold text-[#808080] mt-1">
                          Rent + EB split
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#CAF1FF] p-3.5 bg-[#F2FBFF]">
                        <div className="text-[11px] font-medium text-[#575454]">New Leads</div>
                        <div className="text-xl font-extrabold text-[#00AEEF] mt-1 tabular-nums">
                          9 Active
                        </div>
                        <div className="text-[10px] font-semibold text-[#575454] mt-1">
                          Tours &amp; Pending
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#F1F1F1] divide-y divide-[#F1F1F1] text-xs">
                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <span className="font-semibold text-[#343434] flex items-center gap-2">
                          <Gauge className="w-3.5 h-3.5 text-[#00AEEF]" />
                          EB Meter Readings · Monthly Cycle
                        </span>
                        <span className="text-[11px] font-bold text-[#0095CE]">Synced to Rent</span>
                      </div>
                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <span className="font-semibold text-[#343434] flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-[#00AEEF]" />
                          Pre-Registrations Awaiting Approval
                        </span>
                        <span className="text-[11px] font-bold text-[#00AEEF]">Review Queue →</span>
                      </div>
                    </div>
                  </>
                )}

                {previewTab === "BRANCHES" && (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-semibold text-[#808080] uppercase tracking-wider">
                          Multi-Branch Switcher
                        </div>
                        <div className="text-base font-extrabold text-[#343434]">
                          Manage Properties by District
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#DEF4FC] text-[#007EB0] text-[11px] font-bold">
                        3 Branches Active
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {[
                        { name: "Main Block · Velachery", type: "Gents", beds: "54 / 60 occupied", warden: "Karthik R." },
                        { name: "Annex Residence · OMR", type: "Co-Living", beds: "48 / 50 occupied", warden: "Deepa M." },
                        { name: "Park View · Guindy", type: "Ladies", beds: "40 / 50 occupied", warden: "Anitha S." },
                      ].map((b) => (
                        <div
                          key={b.name}
                          className="rounded-xl border border-[#F1F1F1] px-4 py-3 flex items-center justify-between gap-3 hover:border-[#CAF1FF] transition-colors"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#343434]">{b.name}</div>
                            <div className="text-[11px] text-[#575454] mt-0.5">
                              {b.type} · Warden: {b.warden}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-bold text-[#00AEEF]">{b.beds}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {previewTab === "ENQUIRIES" && (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-semibold text-[#808080] uppercase tracking-wider">
                          Find Hostels Storefront
                        </div>
                        <div className="text-base font-extrabold text-[#343434]">
                          Direct Enquiries &amp; Pre-Registrations
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold">
                        0% Brokerage
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {[
                        { applicant: "Praveen Kumar", intent: "Pre-Registration · 2-Sharing AC", status: "PENDING" },
                        { applicant: "Harini Devi", intent: "Guided Visit · 10:00 AM Tomorrow", status: "TOUR BOOKED" },
                        { applicant: "Suresh Babu", intent: "Pre-Registration · 3-Sharing Non-AC", status: "PENDING" },
                      ].map((lead) => (
                        <div
                          key={lead.applicant}
                          className="rounded-xl border border-[#F1F1F1] px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#343434]">{lead.applicant}</div>
                            <div className="text-[11px] text-[#575454] mt-0.5">{lead.intent}</div>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              lead.status === "PENDING"
                                ? "bg-[#FEF3C7] text-[#B45309]"
                                : "bg-[#DEF4FC] text-[#007EB0]"
                            }`}
                          >
                            {lead.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div className="pt-3 border-t border-[#F1F1F1] flex items-center justify-between text-[11px] text-[#808080]">
                  <span>Illustrative workflow preview from actual portal modules</span>
                  <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="font-bold text-[#00AEEF] hover:text-[#0095CE] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Try Live Portal</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Core Capabilities: Split Editorial Showcases ── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-white">
        <div className="max-w-7xl mx-auto space-y-20 sm:space-y-24">
          {/* Showcase 1: Manage All Branches */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00AEEF]">
                01 · Multi-Branch Management
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#343434] tracking-tight leading-tight">
                Manage Every Branch{" "}
                <span className="text-[#00AEEF]">From One Console</span>
              </h2>
              <p className="text-sm text-[#575454] leading-relaxed">
                Stop running separate accounts or disconnected spreadsheets per building. Add branches by area, assign wardens with scoped permissions, and track rooms, beds, and revenue per branch or combined.
              </p>
              <ul className="space-y-2.5 pt-2">
                {[
                  "Switch between branches in one click from the top header",
                  "Track live occupied vs vacant beds across floors and categories",
                  "Configure manager/warden access strictly per module",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-xs sm:text-[13px] font-medium text-[#343434]">
                    <Check className="w-4 h-4 text-[#00AEEF] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7 bg-[#F7F7F7] rounded-2xl border border-[#F1F1F1] p-6 sm:p-8">
              <div className="bg-white rounded-xl border border-[#DEF4FC] shadow-2xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#F1F1F1] flex items-center justify-between bg-[#F5FBFF]">
                  <span className="text-xs font-bold text-[#343434]">Branch &amp; Capacity Directory</span>
                  <span className="text-[11px] font-semibold text-[#0095CE]">Per-Branch Oversight</span>
                </div>
                <div className="divide-y divide-[#F1F1F1] text-xs">
                  {[
                    { col1: "Branches Setup", col2: "City, District, Address & Capacity Cap", badge: "Branch Module" },
                    { col1: "Room Sharing", col2: "1 to 8 Sharing · AC / Non-AC Rent Rates", badge: "Rooms Module" },
                    { col1: "Role Permissions", col2: "Owner Admin + Scoped Warden Controls", badge: "Access Control" },
                  ].map((row) => (
                    <div key={row.col1} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-[#343434]">{row.col1}</div>
                        <div className="text-[#575454] mt-0.5">{row.col2}</div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-[#DEF4FC] text-[#007EB0] text-[11px] font-semibold">
                        {row.badge}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Showcase 2: Direct Leads & Tenant Enquiries */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-7 order-2 lg:order-1 bg-[#F7F7F7] rounded-2xl border border-[#F1F1F1] p-6 sm:p-8">
              <div className="bg-white rounded-xl border border-[#DEF4FC] shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#F1F1F1] pb-3.5">
                  <div>
                    <div className="text-xs font-bold text-[#343434]">
                      My Hostel Public Listing → Find Hostels
                    </div>
                    <div className="text-[11px] text-[#575454] mt-0.5">
                      Real photos, Ladies / Gents / Co-Living tags &amp; open bed counts
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/find-hostels")}
                    className="text-[11px] font-bold text-[#00AEEF] hover:text-[#0095CE] hover:underline cursor-pointer"
                  >
                    View Directory →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[#CAF1FF] bg-[#F2FBFF] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 font-bold text-[#343434]">
                      <CalendarCheck className="w-4 h-4 text-[#00AEEF]" />
                      <span>Guided Tour Bookings</span>
                    </div>
                    <p className="text-[11px] text-[#575454] leading-relaxed">
                      Prospective residents pick a date and time slot on your card to inspect rooms in person.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 font-bold text-[#343434]">
                      <Users className="w-4 h-4 text-[#D97706]" />
                      <span>Online Pre-Registration</span>
                    </div>
                    <p className="text-[11px] text-[#575454] leading-relaxed">
                      Applicants pick their sharing room type and submit ID details straight into your approval queue.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00AEEF]">
                02 · Marketplace Leads &amp; Enquiries
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#343434] tracking-tight leading-tight">
                Convert Tenant Enquiries{" "}
                <span className="text-[#00AEEF]">With 0% Brokerage</span>
              </h2>
              <p className="text-sm text-[#575454] leading-relaxed">
                Publish your hostel once inside My Hostel—complete with up to 10 photos, sharing prices, amenities, and Google Maps link—and let prospective tenants schedule tours or pre-register online without broker fees.
              </p>
              <ul className="space-y-2.5 pt-2">
                {[
                  "Appear across Find Hostels & Property Detail landing pages",
                  "Approve pending online registrations directly into bed assignments",
                  "Absconded tenant verification built into onboarding screening",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-xs sm:text-[13px] font-medium text-[#343434]">
                    <Check className="w-4 h-4 text-[#00AEEF] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Showcase 3: Automated Billing, EB Splits & Checkouts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00AEEF]">
                03 · Billing, EB &amp; Settlements
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#343434] tracking-tight leading-tight">
                Automate Monthly Rent,{" "}
                <span className="text-[#00AEEF]">EB Splits &amp; Checkouts</span>
              </h2>
              <p className="text-sm text-[#575454] leading-relaxed">
                Record room EB readings once, split units automatically across occupants, log rent payments with instant receipts, and settle notice periods or damage deductions without manual calculation errors.
              </p>
              <ul className="space-y-2.5 pt-2">
                {[
                  "Room-level EB reading logs & automated per-bed split",
                  "Pending dues visibility across active residents & branches",
                  "Notice period, damage charges & final checkout PDF settlement",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-xs sm:text-[13px] font-medium text-[#343434]">
                    <Check className="w-4 h-4 text-[#00AEEF] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7 bg-[#F7F7F7] rounded-2xl border border-[#F1F1F1] p-6 sm:p-8">
              <div className="bg-white rounded-xl border border-[#DEF4FC] shadow-2xs grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#F1F1F1]">
                <div className="p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#343434]">
                    <Wallet className="w-4 h-4 text-[#00AEEF]" />
                    <span>Rent &amp; Expense Control</span>
                  </div>
                  <p className="text-xs text-[#575454] leading-relaxed">
                    Track collected rent, pending balances, categorized hostel expenses, and checkout deposit refunds cleanly.
                  </p>
                </div>
                <div className="p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#343434]">
                    <Wrench className="w-4 h-4 text-[#00AEEF]" />
                    <span>Daily Care &amp; Food Ops</span>
                  </div>
                  <p className="text-xs text-[#575454] leading-relaxed">
                    Handle maintenance requests, resident complaints, visitor registers, announcements, and weekly meal timetables.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Light Operations Suite Bento ── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-[#F7F7F7] border-t border-[#F1F1F1] text-[#343434]">
        <div className="max-w-7xl mx-auto space-y-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200/80 pb-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
                Complete Platform Architecture
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#343434] mt-1">
                Every Module Built for{" "}
                <span className="text-[#00AEEF]">Daily Hostel Operations</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <span>Get Started With Your Branches</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MODULE_GROUPS.map((grp) => {
              const Icon = grp.icon;
              return (
                <div
                  key={grp.group}
                  className="rounded-2xl bg-white border border-[#F1F1F1] hover:border-[#CAF1FF] shadow-2xs p-6 sm:p-7 space-y-5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#DEF4FC] border border-[#CAF1FF] text-[#00AEEF] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-[#343434]">{grp.group}</h3>
                      <p className="text-xs text-[#575454]">{grp.summary}</p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#F1F1F1] border-t border-[#F1F1F1]">
                    {grp.modules.map((mod) => (
                      <div key={mod.name} className="py-3.5 first:pt-3.5 last:pb-0">
                        <div className="text-xs font-bold text-[#343434]">{mod.name}</div>
                        <div className="text-xs text-[#575454] mt-0.5 leading-relaxed">
                          {mod.detail}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3-Role Architecture Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
            {ROLE_SUMMARIES.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.title}
                  className="rounded-2xl bg-white border border-[#DEF4FC] shadow-2xs p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-[#0095CE] uppercase tracking-wider">
                        {role.scope}
                      </div>
                      <h3 className="text-base font-bold text-[#343434] mt-0.5">{role.title}</h3>
                    </div>
                    <span className="w-9 h-9 rounded-xl bg-[#F2FBFF] text-[#00AEEF] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {role.capabilities.map((cap) => (
                      <li key={cap} className="flex items-start gap-2 text-xs text-[#575454] leading-relaxed">
                        <BedDouble className="w-3.5 h-3.5 text-[#00AEEF] shrink-0 mt-0.5" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Partner Onboarding Steps, FAQs & Request Form ── */}
      <section
        id="owner-onboarding"
        className="scroll-mt-20 py-16 sm:py-24 px-4 sm:px-8 bg-[#F5FBFF] border-t border-[#DEF4FC]"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Timeline + Minimalist FAQ */}
          <div className="lg:col-span-5 space-y-12">
            <div className="space-y-6">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00AEEF]">
                  Onboarding Process
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#343434] tracking-tight mt-1.5 leading-tight">
                  Launch Hostel Operations{" "}
                  <span className="text-[#00AEEF]">in Three Steps</span>
                </h2>
              </div>

              <div className="space-y-6 border-l border-[#CAF1FF] pl-6 ml-2">
                {ROLLOUT_STEPS.map((item) => (
                  <div key={item.step} className="relative">
                    <span className="absolute -left-[33px] top-0.5 w-4 h-4 rounded-full bg-white border-2 border-[#00AEEF]" />
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#0095CE]">
                      Step {item.step}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#343434] mt-0.5">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed mt-1">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Clean Hairline FAQ */}
            <div className="space-y-3 pt-2 border-t border-[#DEF4FC]">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#575454] pt-4">
                Common Owner Questions
              </div>
              <div className="divide-y divide-[#DEF4FC] border-b border-[#DEF4FC]">
                {OWNER_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.q} className="py-3.5">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        <span className="text-xs sm:text-[13px] font-bold text-[#343434] group-hover:text-[#00AEEF] transition-colors">
                          {faq.q}
                        </span>
                        {isOpen ? (
                          <Minus className="w-4 h-4 text-[#00AEEF] shrink-0" />
                        ) : (
                          <Plus className="w-4 h-4 text-[#808080] shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <p className="mt-2.5 text-xs text-[#575454] leading-relaxed">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Callback & Setup Form */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl border border-[#CAF1FF] p-6 sm:p-9 shadow-[0_18px_50px_rgba(0,174,239,0.08)]">
              <div className="flex items-start justify-between gap-4 pb-6 mb-6 border-b border-[#F1F1F1]">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00AEEF]">
                    Partner Onboarding Desk
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#343434] mt-1">
                    Request a walkthrough or listing setup
                  </h3>
                  <p className="text-xs text-[#575454] mt-1">
                    Share your branch count and city—our onboarding team will help configure your workspace and public listing.
                  </p>
                </div>
                <span className="hidden sm:flex w-10 h-10 rounded-xl bg-[#DEF4FC] text-[#00AEEF] items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
              </div>

              <form onSubmit={handleOwnerInquiry} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Hostel or Organization Name
                  </label>
                  <input
                    type="text"
                    required
                    value={hostelName}
                    onChange={(e) => setHostelName(e.target.value)}
                    placeholder="e.g. Brindhavanam Residences"
                    className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                      City / Areas
                    </label>
                    <input
                      type="text"
                      required
                      value={cityArea}
                      onChange={(e) => setCityArea(e.target.value)}
                      placeholder="e.g. Velachery, Chennai"
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                      Number of Branches
                    </label>
                    <select
                      value={branchCount}
                      onChange={(e) => setBranchCount(e.target.value)}
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors cursor-pointer"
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
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                      Total Bed Capacity
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={totalBeds}
                      onChange={(e) => setTotalBeds(e.target.value)}
                      placeholder="e.g. 120"
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                      What You Need
                    </label>
                    <select
                      value={inquiryGoal}
                      onChange={(e) => setInquiryGoal(e.target.value)}
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors cursor-pointer"
                    >
                      <option>Software + Tenant Leads</option>
                      <option>Multi-Branch Software Only</option>
                      <option>Marketplace Listing &amp; Enquiries</option>
                      <option>Custom Walkthrough Demo</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Owner Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="+91 98848 25258"
                    className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#00AEEF] hover:bg-[#0095CE] text-white font-semibold text-sm py-3.5 rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  Request Onboarding Callback
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#F1F1F1] flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-[#575454] font-medium">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
