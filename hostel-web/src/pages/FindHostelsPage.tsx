import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Search,
  X,
  MapPin,
  ArrowRight,
  Building2,
  ShieldCheck,
  Sparkles,
  Wifi,
  Utensils,
  BedDouble,
  Clock,
  CheckCircle2,
  Compass,
  SlidersHorizontal,
  IndianRupee,
  LayoutGrid,
  List,
  Phone,
  MessageCircle,
  Users,
  Navigation,
  ExternalLink,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PublicFooter from "@/components/PublicFooter";
import PublicHostelCard from "@/components/public/PublicHostelCard";
import HostelBookingModal from "@/components/public/HostelBookingModal";
import { getPublicRoomTypesForHostel } from "@/lib/store";
import {
  DEFAULT_HOSTEL_IMAGE,
  fetchPublicBranchHostels,
  getHostelBlurb,
  getPublicCardKey,
  getPublicPropertyPath,
  HOSTEL_TYPE_BADGE_CLASSES,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
  resolvePublicImageUrl,
} from "@/lib/publicHostels";

type SortMode = "FEATURED" | "PRICE_ASC" | "PRICE_DESC";
type BudgetRange = "ALL" | "UNDER_7500" | "7500_10000" | "ABOVE_10000";
type ViewMode = "GRID" | "LIST";

const BUDGET_LABELS: Record<BudgetRange, string> = {
  ALL: "Any Budget",
  UNDER_7500: "Under ₹7,500",
  "7500_10000": "₹7,500 – ₹10,000",
  ABOVE_10000: "₹10,000+",
};

const INCLUSION_HIGHLIGHTS = [
  {
    icon: BedDouble,
    title: "Move-In Ready Suites",
    description:
      "Clean twin, triple, and private rooms equipped with beds, wardrobes, study desks, and fresh linens.",
    cardBg: "bg-[#EEF2FF] border-indigo-200/70",
    iconBg: "bg-[#4F46E5] text-white",
  },
  {
    icon: Utensils,
    title: "Home-Style Daily Meals",
    description:
      "Nutritious 3-time meals, filtered drinking water, and sunlit dining areas built around daily schedules.",
    cardBg: "bg-[#F5F3FF] border-violet-200/70",
    iconBg: "bg-[#7C3AED] text-white",
  },
  {
    icon: Wifi,
    title: "High-Speed Wi-Fi",
    description:
      "Reliable fiber internet across rooms and study lounges backed by uninterrupted power support.",
    cardBg: "bg-[#F8FAFC] border-slate-200",
    iconBg: "bg-[#0F172A] text-white",
  },
  {
    icon: ShieldCheck,
    title: "Safe Managed Stays",
    description:
      "CCTV coverage in common zones, controlled entry access, and responsive warden & help desk care.",
    cardBg: "bg-[#F0F9FF] border-sky-200/70",
    iconBg: "bg-[#0284C7] text-white",
  },
];

const BOOKING_STEPS = [
  {
    step: "01",
    title: "Browse & Compare",
    description:
      "Filter live ZayoStays hostels by neighborhood, Ladies / Gents / Co-Living category, and monthly budget.",
    card: "bg-white border-indigo-200/70",
    badge: "bg-[#4F46E5]",
  },
  {
    step: "02",
    title: "Schedule a Guided Visit",
    description:
      "Pick a preferred date and time slot on any card to tour rooms, dining halls, and surroundings in person.",
    card: "bg-[#F5F3FF] border-violet-200/70",
    badge: "bg-[#7C3AED]",
  },
  {
    step: "03",
    title: "Pre-Register Online",
    description:
      "Reserve your bed with transparent monthly pricing, 0% brokerage, and fast confirmation from the residence team.",
    card: "bg-white border-slate-200",
    badge: "bg-[#0F172A]",
  },
];

const CATEGORY_SHOWCASE_META: {
  key: "LADIES" | "GENTS" | "CO-LIVING";
  title: string;
  subtitle: string;
  highlights: string[];
  badgeClass: string;
  cardClass: string;
  accentText: string;
  buttonClass: string;
}[] = [
  {
    key: "LADIES",
    title: "Ladies Residence",
    subtitle: "Safe, well-connected stays tailored for female students & professionals.",
    highlights: ["Warden & CCTV entry control", "3-time nutritious daily meals", "Quiet study & transit access"],
    badgeClass: "bg-[#FFE8E8] text-[#D13B3B] border-[#FECACA]",
    cardClass: "bg-gradient-to-b from-[#FFF8F8] to-white border-rose-200/80 hover:border-rose-300",
    accentText: "text-[#D13B3B]",
    buttonClass: "bg-white hover:bg-[#FFE8E8] text-[#D13B3B] border-rose-200",
  },
  {
    key: "GENTS",
    title: "Gents Residence",
    subtitle: "Comfortable shared and private rooms near campuses and IT hubs.",
    highlights: ["High-speed Wi-Fi & power backup", "Daily meals & laundry access", "Two-wheeler & car parking"],
    badgeClass: "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]",
    cardClass: "bg-gradient-to-b from-[#FFFDF5] to-white border-amber-200/80 hover:border-amber-300",
    accentText: "text-[#B45309]",
    buttonClass: "bg-white hover:bg-[#FEF3C7] text-[#B45309] border-amber-200",
  },
  {
    key: "CO-LIVING",
    title: "Co-Living Suites",
    subtitle: "Flexible studio and twin residences for young working teams & interns.",
    highlights: ["Single & twin furnished suites", "All-inclusive monthly billing", "Managed housekeeping & support"],
    badgeClass: "bg-[#EEF2FF] text-[#4F46E5] border-indigo-200",
    cardClass: "bg-gradient-to-b from-[#F5F7FF] to-white border-indigo-200/80 hover:border-indigo-400",
    accentText: "text-[#4F46E5]",
    buttonClass: "bg-white hover:bg-[#EEF2FF] text-[#4F46E5] border-indigo-200",
  },
];

const normalize = (v?: string) => (v || "").toLowerCase().trim();

/** Area shown/filtered for a card: the branch area first, then the city. */
const getArea = (h: PublicHostel): string => (h.location || h.city || "").trim();

const sumOpenBeds = (h: PublicHostel): number =>
  (h.roomTypes ?? []).reduce((sum, rt) => sum + Math.max(0, rt.availableBeds || 0), 0);

export default function FindHostelsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // One entry per BRANCH (a hostel with no branch stays as one hostel card)
  const [hostels, setHostels] = useState<PublicHostel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>(
    () => searchParams.get("q") || ""
  );
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>(
    () => searchParams.get("type") || "ALL"
  );
  const [selectedLocation, setSelectedLocation] = useState<string>("ALL");
  const [budgetRange, setBudgetRange] = useState<BudgetRange>("ALL");
  const [selectedSharing, setSelectedSharing] = useState<string>("ALL");
  const [onlyAvailableBeds, setOnlyAvailableBeds] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<SortMode>("FEATURED");
  const [viewMode, setViewMode] = useState<ViewMode>("GRID");
  const [selectedHostel, setSelectedHostel] = useState<PublicHostel | null>(null);

  const loadAllHostels = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const enriched = await fetchPublicBranchHostels();
      setHostels(enriched);
    } catch (err) {
      console.error("[FindHostelsPage] loadAllHostels failed:", err);
      if (!silent) toast.error("Failed to load hostels directory");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    loadAllHostels();
  }, [loadAllHostels]);

  const distinctLocations = useMemo(() => {
    const seen = new Set<string>();
    hostels.forEach((h) => {
      const loc = getArea(h);
      if (loc) seen.add(loc);
    });
    return Array.from(seen);
  }, [hostels]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: hostels.length,
      LADIES: 0,
      GENTS: 0,
      "CO-LIVING": 0,
    };
    hostels.forEach((h) => {
      if (h.type && counts[h.type] !== undefined) {
        counts[h.type] += 1;
      }
    });
    return counts;
  }, [hostels]);

  const distinctSharings = useMemo(() => {
    const seen = new Set<string>();
    hostels.forEach((h) => {
      (h.roomTypes ?? []).forEach((rt) => {
        if (rt.sharing?.trim()) seen.add(rt.sharing.trim());
      });
    });
    return Array.from(seen).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [hostels]);

  const categoryStats = useMemo(() => {
    const map: Record<
      "LADIES" | "GENTS" | "CO-LIVING",
      { count: number; openBeds: number; minPrice: number | null; names: string[] }
    > = {
      LADIES: { count: 0, openBeds: 0, minPrice: null, names: [] },
      GENTS: { count: 0, openBeds: 0, minPrice: null, names: [] },
      "CO-LIVING": { count: 0, openBeds: 0, minPrice: null, names: [] },
    };

    hostels.forEach((h) => {
      if (!h.type || !map[h.type]) return;
      const entry = map[h.type];
      entry.count += 1;
      entry.names.push(h.name);
      entry.openBeds += sumOpenBeds(h);
      if (typeof h.startingPrice === "number" && h.startingPrice > 0) {
        entry.minPrice =
          entry.minPrice == null
            ? h.startingPrice
            : Math.min(entry.minPrice, h.startingPrice);
      }
    });

    return map;
  }, [hostels]);

  const filteredHostels = useMemo(() => {
    const q = normalize(searchQuery);
    const list = hostels.filter((h) => {
      if (selectedTypeFilter !== "ALL" && h.type !== selectedTypeFilter) {
        return false;
      }

      if (selectedLocation !== "ALL") {
        if (normalize(getArea(h)) !== normalize(selectedLocation)) return false;
      }

      if (selectedSharing !== "ALL") {
        const hasSharing = (h.roomTypes ?? []).some(
          (rt) => normalize(rt.sharing) === normalize(selectedSharing)
        );
        if (!hasSharing) return false;
      }

      if (onlyAvailableBeds && sumOpenBeds(h) <= 0) return false;

      if (budgetRange !== "ALL") {
        const price = h.startingPrice;
        if (typeof price !== "number") return false;
        if (budgetRange === "UNDER_7500" && price >= 7500) return false;
        if (budgetRange === "7500_10000" && (price < 7500 || price > 10000)) return false;
        if (budgetRange === "ABOVE_10000" && price <= 10000) return false;
      }

      if (!q) return true;
      const haystack = [
        h.name,
        h.branchName,
        h.location,
        h.city,
        h.address,
        h.description,
        ...(h.amenities ?? []),
        ...(h.roomTypes ?? []).map((rt) => `${rt.label} ${rt.sharing}`),
      ]
        .map(normalize)
        .join(" ");
      return haystack.includes(q);
    });

    if (sortMode === "PRICE_ASC") {
      return [...list].sort(
        (a, b) =>
          (a.startingPrice ?? Number.MAX_SAFE_INTEGER) -
          (b.startingPrice ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sortMode === "PRICE_DESC") {
      return [...list].sort(
        (a, b) => (b.startingPrice ?? -1) - (a.startingPrice ?? -1)
      );
    }
    return list;
  }, [
    hostels,
    searchQuery,
    selectedTypeFilter,
    selectedLocation,
    selectedSharing,
    onlyAvailableBeds,
    budgetRange,
    sortMode,
  ]);

  const totalOpenBedsFiltered = useMemo(
    () => filteredHostels.reduce((total, h) => total + sumOpenBeds(h), 0),
    [filteredHostels]
  );

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedTypeFilter !== "ALL" ||
    selectedLocation !== "ALL" ||
    selectedSharing !== "ALL" ||
    onlyAvailableBeds ||
    budgetRange !== "ALL";

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedTypeFilter("ALL");
    setSelectedLocation("ALL");
    setSelectedSharing("ALL");
    setOnlyAvailableBeds(false);
    setBudgetRange("ALL");
    setSortMode("FEATURED");
  };

  const handleSelectCategoryCard = (categoryKey: "LADIES" | "GENTS" | "CO-LIVING") => {
    setSelectedTypeFilter((prev) => (prev === categoryKey ? "ALL" : categoryKey));
    document.getElementById("hostel-results")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleOpenDetail = async (hostel: PublicHostel) => {
    setSelectedHostel(hostel);
    if (!hostel.roomTypes || hostel.roomTypes.length === 0) {
      const key = getPublicCardKey(hostel);
      try {
        // branch cards load THEIR branch's rooms; hostel cards load the whole hostel
        const roomTypes = await getPublicRoomTypesForHostel(hostel.id, hostel.branchId);
        setSelectedHostel((prev) =>
          prev && getPublicCardKey(prev) === key ? { ...prev, roomTypes } : prev
        );
        setHostels((prev) =>
          prev.map((h) => (getPublicCardKey(h) === key ? { ...h, roomTypes } : h))
        );
      } catch (err) {
        console.error(
          `[FindHostelsPage] getPublicRoomTypesForHostel(${hostel.id}, ${hostel.branchId}) failed`,
          err
        );
      }
    }
  };

  const openDetailsPage = (h: PublicHostel) => navigate(getPublicPropertyPath(h));

  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#0F172A] flex flex-col selection:bg-[#4F46E5] selection:text-white">
      <Navbar />

      {/* ── Indigo & Violet SaaS Directory Hero ── */}
      <section className="relative bg-gradient-to-b from-[#EEF2FF] via-[#F5F7FF] to-white pt-10 sm:pt-14 pb-10 px-4 sm:px-8 border-b border-indigo-100 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-[420px] h-[420px] rounded-full bg-indigo-200/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 w-[320px] h-[320px] rounded-full bg-violet-200/35 blur-3xl"
        />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="mb-7 sm:mb-9">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-indigo-200/80 text-[11px] font-bold tracking-wide text-[#0F172A] uppercase shadow-2xs mb-4 sm:mb-5">
              <span className="w-2 h-2 rounded-full bg-[#4F46E5] animate-pulse" />
              <span>ZayoStays Residences Directory</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[42px] xl:text-[46px] font-extrabold tracking-tight text-[#0F172A] leading-[1.2] lg:whitespace-nowrap">
              Discover Hostels Built for{" "}
              <span className="bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] bg-clip-text text-transparent">
                Effortless Living
              </span>
            </h1>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-12 mb-8 sm:mb-10">
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed max-w-2xl">
              Compare verified Ladies, Gents, and Co-Living hostels across prime neighborhoods — inspect real photos, transparent monthly pricing, and book a guided tour directly with 0% brokerage.
            </p>

            {/* Unified SaaS Metric Strip */}
            <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-indigo-100 shadow-[0_10px_30px_rgba(79,70,229,0.08)] grid grid-cols-3 divide-x divide-indigo-100/80 shrink-0 overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-lg sm:text-xl font-extrabold text-[#0F172A] tabular-nums leading-none">
                    {loading ? "—" : hostels.length}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-1">
                    {hostels.length === 1 ? "Hostel" : "Hostels"}
                  </div>
                </div>
              </div>

              <div className="px-4 sm:px-5 py-3.5 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-lg sm:text-xl font-extrabold text-[#0F172A] tabular-nums leading-none">
                    {loading ? "—" : Math.max(1, distinctLocations.length)}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-1">
                    {distinctLocations.length === 1 ? "Location" : "Locations"}
                  </div>
                </div>
              </div>

              <div className="px-4 sm:px-5 py-3.5 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-lg sm:text-xl font-extrabold text-[#4F46E5] tabular-nums leading-none">
                    0%
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-1">
                    Brokerage
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Search & Multi-Filter Console */}
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-[0_18px_45px_rgba(79,70,229,0.08)] p-4 sm:p-5 space-y-4">
            {/* Row 1: Wide Search + Budget + Sort */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              <div className="flex-1 min-w-0 flex items-center gap-2.5 bg-[#F8FAFC] focus-within:bg-white rounded-2xl border border-slate-200/80 focus-within:border-[#4F46E5] px-4 py-2.5 transition-colors">
                <Search className="w-4 h-4 text-[#4F46E5] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hostel name, neighborhood, street, or amenity..."
                  aria-label="Search hostels"
                  className="w-full bg-transparent text-xs sm:text-sm text-[#0F172A] placeholder-slate-400 font-medium outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="text-slate-400 hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="flex-1 sm:flex-none sm:w-40 flex items-center gap-1.5 bg-[#F8FAFC] hover:bg-white border border-slate-200/80 focus-within:border-[#4F46E5] rounded-2xl px-3.5 py-2.5 transition-colors">
                  <IndianRupee className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                  <select
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value as BudgetRange)}
                    aria-label="Filter by budget"
                    className="w-full bg-transparent text-xs font-semibold text-[#0F172A] outline-none cursor-pointer"
                  >
                    {(Object.keys(BUDGET_LABELS) as BudgetRange[]).map((k) => (
                      <option key={k} value={k}>
                        {BUDGET_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                {distinctSharings.length > 0 && (
                  <div className="flex-1 sm:flex-none sm:w-36 flex items-center gap-1.5 bg-[#F8FAFC] hover:bg-white border border-slate-200/80 focus-within:border-[#4F46E5] rounded-2xl px-3.5 py-2.5 transition-colors">
                    <BedDouble className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                    <select
                      value={selectedSharing}
                      onChange={(e) => setSelectedSharing(e.target.value)}
                      aria-label="Filter by room sharing"
                      className="w-full bg-transparent text-xs font-semibold text-[#0F172A] outline-none cursor-pointer"
                    >
                      <option value="ALL">All Sharing</option>
                      {distinctSharings.map((sh) => (
                        <option key={sh} value={sh}>
                          {sh}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex-1 sm:flex-none sm:w-40 flex items-center gap-1.5 bg-[#F8FAFC] hover:bg-white border border-slate-200/80 focus-within:border-[#4F46E5] rounded-2xl px-3.5 py-2.5 transition-colors">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    aria-label="Sort hostels"
                    className="w-full bg-transparent text-xs font-semibold text-[#0F172A] outline-none cursor-pointer"
                  >
                    <option value="FEATURED">Sort: Featured</option>
                    <option value="PRICE_ASC">Price: Low → High</option>
                    <option value="PRICE_DESC">Price: High → Low</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Row 2: Stay Category Pills + Locations + Result Count & View Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: "ALL", label: "All Stays" },
                    { key: "LADIES", label: "Ladies" },
                    { key: "GENTS", label: "Gents" },
                    { key: "CO-LIVING", label: "Co-Living" },
                  ].map((tab) => {
                    const active = selectedTypeFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setSelectedTypeFilter(tab.key)}
                        className={`px-3 py-1.5 text-[11px] font-bold tracking-wide rounded-full border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                          active
                            ? "bg-[#4F46E5] text-white border-[#4F46E5] shadow-2xs"
                            : "bg-[#F8FAFC] text-slate-600 border-slate-200/80 hover:border-indigo-300 hover:text-[#4F46E5]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        {!loading && (
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                              active ? "bg-white/20 text-white" : "bg-white text-slate-500"
                            }`}
                          >
                            {typeCounts[tab.key] ?? 0}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {distinctLocations.length > 0 && (
                  <>
                    <span className="hidden sm:inline-block h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedLocation("ALL")}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          selectedLocation === "ALL"
                            ? "bg-[#EEF2FF] text-[#4338CA] border-indigo-300"
                            : "bg-[#F8FAFC] text-slate-600 border-slate-200/80 hover:text-[#4F46E5]"
                        }`}
                      >
                        All Areas
                      </button>
                      {distinctLocations.map((loc) => (
                        <button
                          key={loc}
                          type="button"
                          onClick={() => setSelectedLocation(loc)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                            selectedLocation === loc
                              ? "bg-[#EEF2FF] text-[#4338CA] border-indigo-300"
                              : "bg-[#F8FAFC] text-slate-600 border-slate-200/80 hover:text-[#4F46E5]"
                          }`}
                        >
                          <MapPin className="w-3 h-3 text-[#4F46E5]" />
                          <span>{loc}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => setOnlyAvailableBeds((v) => !v)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    onlyAvailableBeds
                      ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                      : "bg-[#F8FAFC] text-slate-600 border-slate-200/80 hover:text-emerald-700 hover:border-emerald-200"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      onlyAvailableBeds ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  <span>Beds Open</span>
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-[11px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}

                <span className="text-xs font-semibold text-slate-600">
                  <span className="font-extrabold text-[#4F46E5]">{filteredHostels.length}</span>{" "}
                  of {hostels.length} Hostels
                </span>

                <div
                  className="hidden sm:inline-flex items-center bg-[#F8FAFC] border border-slate-200/80 rounded-xl p-0.5"
                  role="group"
                  aria-label="Layout view"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("GRID")}
                    aria-label="Grid view"
                    aria-pressed={viewMode === "GRID"}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === "GRID"
                        ? "bg-white text-[#4F46E5] shadow-2xs"
                        : "text-slate-400 hover:text-[#0F172A]"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("LIST")}
                    aria-label="List view"
                    aria-pressed={viewMode === "LIST"}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === "LIST"
                        ? "bg-white text-[#4F46E5] shadow-2xs"
                        : "text-slate-400 hover:text-[#0F172A]"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Branch Results Section ── */}
      <section id="hostel-results" className="scroll-mt-20 py-12 sm:py-16 px-4 sm:px-8 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto">
          {!loading && hostels.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0F172A]">
                  {filteredHostels.length > 0
                    ? `Showing ${filteredHostels.length} Verified ${
                        filteredHostels.length === 1 ? "Hostel" : "Hostels"
                      }`
                    : "Directory Results"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Direct owner-managed pricing with guided tours and 0% brokerage
                </p>
              </div>
              {totalOpenBedsFiltered > 0 && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    {totalOpenBedsFiltered} {totalOpenBedsFiltered === 1 ? "bed" : "beds"} open across results
                  </span>
                </div>
              )}
            </div>
          )}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-indigo-100/70 overflow-hidden animate-pulse"
                >
                  <div className="h-44 bg-indigo-50/70" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 w-20 bg-indigo-100 rounded-full" />
                    <div className="h-4 w-3/4 bg-slate-200 rounded-lg" />
                    <div className="h-3 w-full bg-slate-100 rounded" />
                    <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                      <div className="h-5 w-20 bg-slate-200 rounded-lg" />
                      <div className="h-8 w-24 bg-indigo-100 rounded-xl" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredHostels.length === 0 ? (
            <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-indigo-200 p-8 max-w-2xl mx-auto shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto mb-4">
                <Compass className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold text-[#0F172A]">
                No Hostels match these filters
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
                Try clearing your area, budget, or stay category filter to explore all available ZayoStays hostels.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#4338CA] px-6 py-2.5 rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                Show All Hostels
              </button>
            </div>
          ) : viewMode === "GRID" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredHostels.map((hostel) => (
                <PublicHostelCard
                  key={getPublicCardKey(hostel)}
                  hostel={hostel}
                  fallbackImage={DEFAULT_HOSTEL_IMAGE}
                  showAmenities
                  accent="indigo"
                  compact
                  onBookVisit={handleOpenDetail}
                  onViewDetails={openDetailsPage}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHostels.map((hostel) => {
                const thumb =
                  resolvePublicImageUrl(hostel.gallery?.[0] || hostel.image) ||
                  DEFAULT_HOSTEL_IMAGE;
                const amenities =
                  hostel.amenities && hostel.amenities.length > 0
                    ? hostel.amenities.slice(0, 4)
                    : ["High-Speed Wi-Fi", "24/7 Security", "Daily Meals"];
                const openBeds = sumOpenBeds(hostel);

                return (
                  <div
                    key={getPublicCardKey(hostel)}
                    className="group bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-300 shadow-2xs hover:shadow-lg transition-all duration-300 overflow-hidden grid grid-cols-1 md:grid-cols-12"
                  >
                    <div className="md:col-span-4 relative h-52 md:h-auto min-h-[210px] bg-slate-900 overflow-hidden">
                      <img
                        src={thumb}
                        alt={hostel.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {hostel.type && (
                        <span
                          className={`absolute top-3.5 left-3.5 backdrop-blur-md text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full border ${
                            HOSTEL_TYPE_BADGE_CLASSES[hostel.type] ||
                            "bg-[#0F172A]/85 text-white border-white/15"
                          }`}
                        >
                          {HOSTEL_TYPE_LABELS[hostel.type] || hostel.type}
                        </span>
                      )}
                      {openBeds > 0 && (
                        <span className="absolute top-3.5 right-3.5 text-[10px] font-bold text-emerald-700 bg-emerald-50/95 border border-emerald-200 px-2.5 py-1 rounded-full">
                          {openBeds} beds open
                        </span>
                      )}
                    </div>

                    <div className="md:col-span-8 p-6 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            {(hostel.location || hostel.city) && (
                              <div className="text-[11px] font-semibold text-[#4F46E5] mb-1 flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5" />
                                <span>{hostel.location || hostel.city}</span>
                                {hostel.location &&
                                  hostel.city &&
                                  hostel.city !== hostel.location && (
                                    <span className="text-slate-400">, {hostel.city}</span>
                                  )}
                              </div>
                            )}
                            <h3 className="text-xl font-extrabold text-[#0F172A] group-hover:text-[#4F46E5] transition-colors">
                              {hostel.name}
                            </h3>
                          </div>

                          <div className="text-left md:text-right shrink-0">
                            <span className="block text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                              {hostel.startingPrice ? "Starting from" : "Inquire"}
                            </span>
                            {hostel.startingPrice ? (
                              <span className="text-2xl font-extrabold text-[#0F172A]">
                                ₹{hostel.startingPrice.toLocaleString()}
                                <span className="text-[11px] font-medium text-slate-500 ml-1">
                                  /month
                                </span>
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-slate-500">
                                Contact Support
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="text-xs sm:text-[13px] text-slate-600 mt-2 leading-relaxed line-clamp-2">
                          {getHostelBlurb(hostel)}
                        </p>

                        {hostel.roomTypes && hostel.roomTypes.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {hostel.roomTypes.slice(0, 4).map((rt) => (
                              <span
                                key={`${rt.label}-${rt.sharing}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF2FF]/80 border border-indigo-100 text-[10px] font-bold text-[#4338CA]"
                              >
                                <BedDouble className="w-3 h-3" />
                                <span>
                                  {rt.sharing}: ₹{rt.price.toLocaleString()}
                                </span>
                                {rt.availableBeds > 0 && (
                                  <span className="text-emerald-700">· {rt.availableBeds} open</span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {amenities.map((amenity) => (
                            <span
                              key={amenity}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200/70 text-[10px] font-semibold text-slate-600"
                            >
                              <CheckCircle2 className="w-3 h-3 text-[#4F46E5]" />
                              <span>{amenity}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[11px] font-semibold text-slate-600 inline-flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-[#4F46E5]" />
                            <span>0% Brokerage · Direct Tour Booking</span>
                          </span>
                          {hostel.mapUrl && (
                            <a
                              href={hostel.mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-bold text-[#4F46E5] hover:underline inline-flex items-center gap-1"
                            >
                              <Navigation className="w-3 h-3" />
                              <span>Directions</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(hostel)}
                            className="px-4 py-2 text-xs font-semibold text-[#0F172A] hover:text-[#4F46E5] border border-slate-200 hover:border-indigo-300 rounded-xl transition-colors cursor-pointer"
                          >
                            Book Visit
                          </button>
                          <button
                            type="button"
                            onClick={() => openDetailsPage(hostel)}
                            className="px-5 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <span>View Details</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── Browse by Stay Category Showcase ── */}
      <section className="py-16 px-4 sm:px-8 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-bold tracking-wider uppercase mb-2.5">
                <Users className="w-3.5 h-3.5" />
                <span>Browse by Stay Category</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                Find the Right Environment for Your Stay
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-2xl">
                Compare dedicated Ladies, Gents, and Co-Living hostels with live counts, open beds, and starting monthly tariffs.
              </p>
            </div>
            {selectedTypeFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedTypeFilter("ALL")}
                className="self-start md:self-auto px-4 py-2 rounded-xl border border-indigo-200 text-xs font-bold text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
              >
                Clear Category Filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CATEGORY_SHOWCASE_META.map((cat) => {
              const stat = categoryStats[cat.key];
              const isSelected = selectedTypeFilter === cat.key;
              return (
                <div
                  key={cat.key}
                  className={`rounded-3xl border p-6 flex flex-col justify-between gap-5 transition-all duration-200 shadow-2xs hover:shadow-md ${
                    cat.cardClass
                  } ${isSelected ? "ring-2 ring-[#4F46E5] border-[#4F46E5]" : ""}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${cat.badgeClass}`}
                      >
                        {cat.title}
                      </span>
                      <span className="text-xs font-extrabold text-[#0F172A]">
                        {loading ? "—" : `${stat.count} ${stat.count === 1 ? "Hostel" : "Hostels"}`}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                      {cat.subtitle}
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 bg-white/90 rounded-2xl border border-slate-200/70 p-3">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Starting From
                        </div>
                        <div className="text-sm font-extrabold text-[#0F172A] mt-0.5">
                          {stat.minPrice != null ? `₹${stat.minPrice.toLocaleString()}/mo` : "Inquire"}
                        </div>
                      </div>
                      <div className="border-l border-slate-200/70 pl-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Beds Open
                        </div>
                        <div
                          className={`text-sm font-extrabold mt-0.5 ${
                            stat.openBeds > 0 ? "text-emerald-600" : "text-slate-500"
                          }`}
                        >
                          {loading ? "—" : stat.openBeds > 0 ? `${stat.openBeds} beds` : "Check live"}
                        </div>
                      </div>
                    </div>

                    <ul className="space-y-2">
                      {cat.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 text-xs font-medium text-slate-700"
                        >
                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${cat.accentText}`} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectCategoryCard(cat.key)}
                    className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      isSelected ? "bg-[#4F46E5] text-white border-[#4F46E5]" : cat.buttonClass
                    }`}
                  >
                    <span>
                      {isSelected
                        ? `Showing ${cat.title} (Click to Show All)`
                        : `Browse ${cat.title}`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Standard Amenities Included ── */}
      <section className="py-16 px-4 sm:px-8 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-bold tracking-wider uppercase mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Standard Comfort</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F172A] tracking-tight">
              What You Get With <span className="text-[#4F46E5]">Every ZayoStays Hostel</span>
            </h2>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              Every residence follows consistent hygiene, comfort, and resident care standards so you can move in seamlessly from day one.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {INCLUSION_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`rounded-2xl border p-6 space-y-3 transition-transform duration-200 hover:-translate-y-0.5 ${item.cardBg}`}
                >
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-2xs ${item.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">{item.title}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── How Finding & Booking Works + Direct Help Banner ── */}
      <section className="py-16 px-4 sm:px-8 bg-[#EEF2FF]/65 border-t border-indigo-100">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5] mb-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Simple Booking Flow</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
                How Finding &amp; Booking Your Hostel Works
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] cursor-pointer"
            >
              <span>Back to Homepage Overview</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BOOKING_STEPS.map((step) => (
              <div
                key={step.step}
                className={`rounded-2xl border p-6 shadow-2xs space-y-3 ${step.card}`}
              >
                <span
                  className={`inline-flex w-9 h-9 rounded-xl text-white font-extrabold text-xs items-center justify-center ${step.badge}`}
                >
                  {step.step}
                </span>
                <h3 className="text-lg font-extrabold text-[#0F172A]">{step.title}</h3>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          {/* Direct Room Assistance Dark Navy SaaS Banner */}
          <div className="bg-[#0F172A] rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 text-white">
            <div className="space-y-1.5 max-w-2xl">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-300">
                Need Help Choosing?
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                Talk directly with our Chennai residence desk
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Tell us your college or workplace neighborhood and preferred sharing type — we&apos;ll help shortlist available rooms and schedule a guided visit today.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="tel:+919884825258"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shadow-xs transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Call +91 98848 25258</span>
              </a>
              <a
                href="https://wa.me/919884825258"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-indigo-300" />
                <span>WhatsApp Support</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <HostelBookingModal
        hostel={selectedHostel}
        fallbackImage={DEFAULT_HOSTEL_IMAGE}
        accent="indigo"
        onClose={() => setSelectedHostel(null)}
      />

      <PublicFooter />
    </div>
  );
}