import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpDown,
  Bath,
  BedDouble,
  BookOpen,
  Building2,
  Calendar,
  Cctv,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  DoorClosed,
  Droplets,
  Dumbbell,
  Fingerprint,
  Lock,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  ParkingCircle,
  Phone,
  Refrigerator,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Tv,
  UtensilsCrossed,
  WashingMachine,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PublicFooter from "@/components/PublicFooter";
import PublicRegisterForm from "@/components/PublicRegistrationForm";
import api from "@/lib/api";
import {
  publicRegisterTenant,
  getPublicRoomTypesForHostel,
  getHostelImages,
  getBranches,
  fetchAllPages,
} from "@/lib/store";
import { FraudCheckResponse } from "@/lib/types";
import {
  AMENITY_LABEL,
  DEFAULT_HOSTEL_IMAGE,
  fetchPublicHostels,
  HOSTEL_TYPE_BADGE_CLASSES,
  HOSTEL_TYPE_LABELS,
  normalizeHostelType,
  PublicHostel as Hostel,
  resolvePublicImageUrl as resolveImageUrl,
} from "@/lib/publicHostels";

const AMENITY_ICON: Record<string, LucideIcon> = {
  Parking: ParkingCircle,
  Refrigerator,
  "Power Backup": Zap,
  Almirah: DoorClosed,
  "Bed Sheet": BedDouble,
  CCTV: Cctv,
  "House Keeping": Sparkles,
  Bathroom: Bath,
  Wash: WashingMachine,
  AC: Snowflake,
  Wifi,
  Pillow: BedDouble,
  Lift: ArrowUpDown,
  "Drinking Water": Droplets,
  "CCTV Surveillance": Cctv,
  "Wi-Fi": Wifi,
  "3-Time Meal Food": UtensilsCrossed,
  "Parking Facility": ParkingCircle,
  "24/7 Water Supply": Droplets,
  "24/7 Security": ShieldCheck,
  "Washing Machine": WashingMachine,
  Housekeeping: Sparkles,
  "Study Area": BookOpen,
  "Attached Bathroom": Bath,
  "Lift Facility": ArrowUpDown,
  "TV / Common Room": Tv,
  Gym: Dumbbell,
  "Biometric Entry": Fingerprint,
};

type RoomType = NonNullable<Hostel["roomTypes"]>[number];

type HostelWithMap = Hostel & { mapUrl?: string | null };

/** One physical branch (unit) of a hostel. */
interface BranchInfo {
  id: number;
  hostelId: number;
  name: string; // branch / unit name
  hostelName: string;
  location?: string;
  district?: string;
  state?: string;
  mapUrl?: string | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toBranchInfo = (b: any): BranchInfo => ({
  id: Number(b.id),
  hostelId: Number(b.hostelId),
  name: b.unitName ?? b.name ?? "",
  hostelName: b.hostelName ?? "",
  location: b.location ?? undefined,
  district: b.district ?? undefined,
  state: b.state ?? undefined,
  mapUrl: b.mapUrl ?? null,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

const joinName = (hostelName: string, branchName: string) =>
  branchName && branchName !== hostelName ? `${hostelName} - ${branchName}` : hostelName;

interface NearbyItem {
  key: string;
  href: string;
  title: string;
  subtitle?: string;
  image: string;
  price?: number;
}

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const branchParam = searchParams.get("branch") ?? searchParams.get("branchId");
  const navigate = useNavigate();

  const [hostel, setHostel] = useState<HostelWithMap | null>(null);
  const [allHostels, setAllHostels] = useState<Hostel[]>([]);
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSharing, setSelectedSharing] = useState<string>("");
  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"REGISTER" | "VISIT">("REGISTER");

  const [visitName, setVisitName] = useState("");
  const [visitPhone, setVisitPhone] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("10:00 AM");

  const branchId = branchParam && !Number.isNaN(Number(branchParam)) ? Number(branchParam) : undefined;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  // ── 1) Hostel-level data (reloads only when the hostel changes) ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      setActiveImage(0);
      setSelectedRoom(null);
      setRoomTypes([]);
      setHostel(null);
      try {
        const [list, rawBranches] = await Promise.all([
          fetchPublicHostels(),
          fetchAllPages<any>((pg, size) => getBranches(pg, size), 10).catch((err) => {
            console.error("[PropertyDetailPage] getBranches failed", err);
            return [] as any[];
          }),
        ]);
        if (cancelled) return;

        setAllHostels(list);
        setBranches(rawBranches.map(toBranchInfo));

        const match = list.find((h) => String(h.id) === String(id));
        if (!match) {
          setNotFound(true);
          return;
        }
        setHostel(match);

        try {
          const images = await getHostelImages(Number(match.id));
          if (!cancelled && images && images.length > 0) {
            const primary = images.find((img) => img.isPrimary) ?? images[0];
            const gallery = images
              .map((img) => resolveImageUrl(img.imageUrl))
              .filter((u): u is string => !!u);

            setHostel((prev) =>
              prev
                ? { ...prev, image: resolveImageUrl(primary.imageUrl) || prev.image, gallery }
                : prev
            );
          }
        } catch (err: unknown) {
          console.error(
            `[PropertyDetailPage] getHostelImages(${match.id}) failed — falling back to DEFAULT_HOSTEL_IMAGE.`,
            err
          );
        }

        try {
          const res = await api.get(`/hostels/${match.id}/profile`);
          const prof = res.data?.data;
          if (!cancelled && prof) {
            setHostel((prev) =>
              prev
                ? {
                    ...prev,
                    type: prev.type || normalizeHostelType(prof.hostelCategory),
                    description: prof.description || prev.description,
                    amenities: ((prof.amenities as string[]) || []).map(
                      (k) => AMENITY_LABEL[k] ?? k
                    ),
                    mapUrl: prof.mapUrl || prev.mapUrl || null,
                  }
                : prev
            );
          }
        } catch {
          /* profile is optional */
        }
      } catch {
        if (!cancelled) toast.error("Failed to load property details");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // ── 2) Room types: per BRANCH when ?branch= is present, otherwise per hostel ──
  const hostelId = hostel?.id;
  // Room types that came with the public hostel list (hostel-level fallback from the original impl).
  // The reference stays stable across setHostel spreads, so it won't retrigger the effect below.
  const listRoomTypes = hostel?.roomTypes;

  useEffect(() => {
    if (hostelId == null || String(hostelId) !== String(id)) return;
    let cancelled = false;
    setSelectedRoom(null);

    // Hostel-level view: show the list's room types immediately (no empty flash),
    // then replace them with the fresh API result.
    if (branchId == null && listRoomTypes && listRoomTypes.length > 0) {
      setRoomTypes(listRoomTypes);
      const firstSharings = Array.from(new Set(listRoomTypes.map((r) => r.sharing)));
      setSelectedSharing(firstSharings[0] ?? "");
    }

    (async () => {
      try {
        const rt = (await getPublicRoomTypesForHostel(hostelId, branchId)) as RoomType[];
        if (cancelled) return;
        setRoomTypes(rt);
        const sharings = Array.from(new Set(rt.map((r) => r.sharing)));
        setSelectedSharing(sharings[0] ?? "");
      } catch (err) {
        console.error(
          `[PropertyDetailPage] getPublicRoomTypesForHostel(${hostelId}, ${branchId}) failed`,
          err
        );
        if (cancelled) return;
        // Fall back to the hostel-level list data when no specific branch is selected
        if (branchId == null && listRoomTypes && listRoomTypes.length > 0) {
          setRoomTypes(listRoomTypes);
          const sharings = Array.from(new Set(listRoomTypes.map((r) => r.sharing)));
          setSelectedSharing(sharings[0] ?? "");
        } else {
          setRoomTypes([]);
          setSelectedSharing("");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hostelId, id, branchId, listRoomTypes]);

  // ── Branch-aware view model ──
  const siblingBranches = useMemo(
    () => branches.filter((b) => String(b.hostelId) === String(id)),
    [branches, id]
  );

  const activeBranch = useMemo(
    () =>
      branchId != null ? siblingBranches.find((b) => b.id === branchId) ?? null : null,
    [siblingBranches, branchId]
  );

  const view = useMemo(() => {
    if (!hostel) return null;
    const hostelName = activeBranch?.hostelName || hostel.name;
    const branchName = activeBranch?.name || "";
    const address = activeBranch
      ? [activeBranch.location, activeBranch.district, activeBranch.state]
          .filter(Boolean)
          .join(", ") || hostel.address
      : hostel.address;
    return {
      hostelName,
      branchName,
      name: joinName(hostelName, branchName),
      address,
      city: activeBranch?.district || activeBranch?.location || hostel.city,
      location: activeBranch?.location || hostel.location,
      mapUrl: activeBranch?.mapUrl || hostel.mapUrl || null,
    };
  }, [hostel, activeBranch]);

  // ── SEO: per-branch <title> + meta description ──
  useEffect(() => {
    if (!view) return;
    const prevTitle = document.title;
    document.title = `${view.name} | ZayoStays`;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    const prevDesc = meta.content;
    meta.content = (
      hostel?.description ||
      `${view.name}${view.location ? " in " + view.location : ""} — view photos, room types and prices, and pre-register online.`
    ).slice(0, 155);

    return () => {
      document.title = prevTitle;
      if (meta) {
        if (created) meta.remove();
        else meta.content = prevDesc;
      }
    };
  }, [view, hostel?.description]);

  const gallery = useMemo(() => {
    if (!hostel) return [DEFAULT_HOSTEL_IMAGE];
    const imgs =
      hostel.gallery && hostel.gallery.length > 0
        ? hostel.gallery
        : [hostel.image].filter((v): v is string => Boolean(v));
    return imgs.length ? imgs : [DEFAULT_HOSTEL_IMAGE];
  }, [hostel]);

  const safeActiveImage = activeImage % gallery.length;
  const goNextImage = () => setActiveImage((i) => (i + 1) % gallery.length);
  const goPrevImage = () => setActiveImage((i) => (i - 1 + gallery.length) % gallery.length);

  const sharingTypes = useMemo(
    () => Array.from(new Set(roomTypes.map((r) => r.sharing))),
    [roomTypes]
  );

  const roomsForSharing = useMemo(
    () => roomTypes.filter((r) => r.sharing === selectedSharing),
    [roomTypes, selectedSharing]
  );

  const totalOpenBeds = useMemo(
    () => roomTypes.reduce((sum, rt) => sum + Math.max(0, rt.availableBeds || 0), 0),
    [roomTypes]
  );

  const displayStartingPrice = useMemo(() => {
    const prices = roomTypes.map((r) => r.price).filter((p) => p > 0);
    if (prices.length > 0) return Math.min(...prices); // branch-accurate
    return hostel?.startingPrice || undefined; // hostel-level fallback
  }, [hostel, roomTypes]);

  // Other branches in the same city (falls back to other hostels if no branch data)
  const nearbyItems = useMemo<NearbyItem[]>(() => {
    const city = view?.city;
    if (branches.length > 0) {
      return branches
        .filter((b) => (activeBranch ? b.id !== activeBranch.id : String(b.hostelId) !== String(id)))
        .filter((b) => {
          const area = b.district || b.location;
          return city && area ? area === city : true;
        })
        .slice(0, 4)
        .map((b) => {
          const parent = allHostels.find((h) => String(h.id) === String(b.hostelId));
          return {
            key: `b-${b.id}`,
            href: `/property/${b.hostelId}?branch=${b.id}`,
            title: joinName(b.hostelName || parent?.name || "", b.name),
            subtitle: b.location || b.district,
            image: parent?.image || DEFAULT_HOSTEL_IMAGE,
            price: parent?.startingPrice || undefined,
          };
        });
    }
    return allHostels
      .filter(
        (h) =>
          String(h.id) !== String(id) && (h.city && city ? h.city === city : true)
      )
      .slice(0, 4)
      .map((h) => ({
        key: `h-${h.id}`,
        href: `/property/${h.id}`,
        title: h.name,
        subtitle: h.location || h.city,
        image: h.image || DEFAULT_HOSTEL_IMAGE,
        price: h.startingPrice || undefined,
      }));
  }, [branches, allHostels, activeBranch, view, id]);

  const mapLink =
    view?.mapUrl && /^https?:\/\//i.test(view.mapUrl) ? view.mapUrl : null;

  const handleRegisterSubmit = async (formData: FormData) => {
    try {
      // Tell the backend which branch the applicant picked (adjust the field name to your API)
      if (activeBranch && !formData.has("unitId")) {
        formData.append("unitId", String(activeBranch.id));
      }
      const newTenant = await publicRegisterTenant(formData);
      const fraudCheck: FraudCheckResponse | null =
        (newTenant as { fraudCheck?: FraudCheckResponse | null })?.fraudCheck ?? null;

      if (fraudCheck?.fraud) {
        toast.warning(
          "Application received. Our admin team will verify previous record history during document review."
        );
      } else {
        toast.success(
          `Application submitted for ${view?.name}! Your registration is now PENDING approval.`
        );
      }
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } }; message?: string };
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Application submission failed. Please try again."
      );
      throw e;
    }
  };

  const handleVisitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(
      `Guided visit scheduled for ${view?.name} on ${visitDate} at ${visitTime}!`
    );
    setVisitName("");
    setVisitPhone("");
    setVisitDate("");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] flex flex-col">
        <Navbar />
        <main
          className="flex-1 flex flex-col items-center justify-center bg-[#F5FBFF]/50 text-[#575454] py-24"
          aria-busy="true"
        >
          <span className="w-10 h-10 border-3 border-[#CAF1FF] border-t-[#00AEEF] rounded-full animate-spin mb-4" />
          <span role="status" className="text-xs font-bold uppercase tracking-widest text-[#343434]">
            Loading Property Details...
          </span>
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (notFound || !hostel || !view) {
    return (
      <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center bg-[#F5FBFF]/50 text-center px-6 py-24">
          <div className="w-14 h-14 rounded-2xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center mb-4">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#343434] mb-2">
            We couldn&apos;t find that property.
          </h1>
          <p className="text-sm text-[#575454] mb-6 max-w-md">
            It may have been removed or the link is out of date.
          </p>
          <button
            type="button"
            onClick={() => navigate("/find-a-stay")}
            className="px-6 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Back to Find a Stay
          </button>
        </main>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex flex-col selection:bg-[#00AEEF] selection:text-white antialiased">
      {/* Uses global Navbar so BrandLogo preserves exact original sky-blue (#00AEEF) color */}
      <Navbar />

      {/* ── Clean Property Header Strip ── */}
      <section className="bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white border-b border-[#DEF4FC] pt-5 sm:pt-7 pb-7 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-4">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#575454]"
          >
            <Link to="/" className="hover:text-[#00AEEF] transition-colors">
              Home
            </Link>
            <span className="text-[#808080]" aria-hidden="true">/</span>
            <Link to="/find-a-stay" className="hover:text-[#00AEEF] transition-colors">
              Find a Stay
            </Link>
            <span className="text-[#808080]" aria-hidden="true">/</span>
            <span className="text-[#343434] font-bold" aria-current="page">
              {view.name}
            </span>
          </nav>

          {/* Title + Badges + Starting Price */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {hostel.type && (
                  <span
                    className={`text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full border ${
                      HOSTEL_TYPE_BADGE_CLASSES[hostel.type] ||
                      "bg-[#DEF4FC] text-[#007EB0] border-[#CAF1FF]"
                    }`}
                  >
                    {HOSTEL_TYPE_LABELS[hostel.type] || hostel.type}
                  </span>
                )}
                {totalOpenBeds > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {totalOpenBeds} {totalOpenBeds === 1 ? "Bed" : "Beds"} Available
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#CAF1FF] text-[#0095CE] text-[10px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3 h-3" />
                  0% Brokerage
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#343434] tracking-tight">
                {view.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-[#575454]">
                {(view.address || view.location || view.city) && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="w-4 h-4 text-[#00AEEF] shrink-0" aria-hidden="true" />
                    <span>
                      {view.address || [view.location, view.city].filter(Boolean).join(", ")}
                    </span>
                  </span>
                )}
                {mapLink && (
                  <a
                    href={mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-[#00AEEF] hover:text-[#0095CE] hover:underline"
                  >
                    <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>View on Google Maps</span>
                  </a>
                )}
              </div>
            </div>

            {displayStartingPrice ? (
              <div className="bg-white rounded-2xl border border-[#CAF1FF] px-5 py-3.5 shadow-2xs shrink-0 flex items-center gap-4">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#808080]">
                    Starting Monthly Rent
                  </span>
                  <div className="text-2xl sm:text-[26px] font-extrabold text-[#343434] leading-tight">
                    ₹{displayStartingPrice.toLocaleString()}
                    <span className="text-xs font-semibold text-[#575454] ml-1">/month</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarTab("VISIT");
                    document
                      .getElementById("booking-sidebar")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Book Visit
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ── Main Content + Sticky Booking Sidebar ── */}
      <main className="flex-1 py-8 sm:py-10 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8">
            {/* Gallery Showcase */}
            <div className="bg-white rounded-2xl border border-[#F1F1F1] p-3 sm:p-4 shadow-2xs">
              <div className="relative h-64 sm:h-[400px] rounded-xl overflow-hidden bg-[#343434] group">
                <img
                  src={gallery[safeActiveImage]}
                  alt={`${view.name} photo ${safeActiveImage + 1} of ${gallery.length}`}
                  onClick={gallery.length > 1 ? goNextImage : undefined}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = DEFAULT_HOSTEL_IMAGE;
                  }}
                  className={`w-full h-full object-cover ${
                    gallery.length > 1 ? "cursor-pointer" : ""
                  }`}
                />

                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrevImage}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-[#00AEEF] text-[#343434] hover:text-white shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNextImage}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-[#00AEEF] text-[#343434] hover:text-white shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-bold">
                      {safeActiveImage + 1} / {gallery.length}
                    </span>
                  </>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                  {gallery.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      aria-label={`Show photo ${i + 1} of ${gallery.length}`}
                      aria-current={i === safeActiveImage}
                      className={`w-20 h-14 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        i === safeActiveImage
                          ? "border-[#00AEEF] shadow-xs"
                          : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = DEFAULT_HOSTEL_IMAGE;
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Branch switcher (only when this hostel has 2+ branches) */}
            {siblingBranches.length > 1 && (
              <section
                aria-labelledby="branches-heading"
                className="bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs space-y-3"
              >
                <div>
                  <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">
                    {view.hostelName}
                  </span>
                  <h2 id="branches-heading" className="text-lg font-extrabold text-[#343434] mt-0.5">
                    Choose a Branch
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {siblingBranches.map((b) => {
                    const active = activeBranch?.id === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => navigate(`/property/${id}?branch=${b.id}`)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? "bg-[#00AEEF] text-white border-[#00AEEF] shadow-2xs"
                            : "bg-[#F7F7F7] text-[#575454] border-[#F1F1F1] hover:border-[#CAF1FF] hover:text-[#0095CE]"
                        }`}
                      >
                        {b.name || `Branch ${b.id}`}
                        {b.location ? ` · ${b.location}` : ""}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* About */}
            <section
              aria-labelledby="about-heading"
              className="bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs space-y-2.5"
            >
              <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">
                Property Overview
              </span>
              <h2 id="about-heading" className="text-lg font-extrabold text-[#343434]">
                About {view.name}
              </h2>
              <p className="text-sm text-[#575454] leading-relaxed">
                {hostel.description ||
                  "A clean, safe, and well-managed residence equipped with essential amenities, daily housekeeping, high-speed Wi-Fi, and transparent monthly tariffs."}
              </p>
            </section>

            {/* Room Details Cards */}
            {sharingTypes.length > 0 && (
              <section
                aria-labelledby="rooms-heading"
                className="bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">
                      Accommodation Options
                    </span>
                    <h2 id="rooms-heading" className="text-lg font-extrabold text-[#343434] mt-0.5">
                      Room Sharing &amp; Monthly Tariffs
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#575454]">
                    Click a tier to preview rooms
                  </span>
                </div>

                <div className="grid grid-cols-1 min-[390px]:grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {sharingTypes.map((sharing) => {
                    const matching = roomTypes.filter((r) => r.sharing === sharing);
                    const cheapest = Math.min(...matching.map((r) => r.price));
                    const bedsOpen = matching.reduce(
                      (sum, r) => sum + Math.max(0, r.availableBeds || 0),
                      0
                    );
                    const isSelected = selectedSharing === sharing;

                    return (
                      <button
                        key={sharing}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedSharing(sharing);
                          setSelectedRoom(null);
                        }}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#00AEEF] bg-[#F2FBFF] shadow-2xs"
                            : "border-slate-200/80 bg-[#F7F7F7]/50 hover:border-[#CAF1FF] hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-extrabold text-[#343434]">{sharing}</p>
                          {bedsOpen > 0 && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              {bedsOpen} open
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#575454] mt-2">Starting from</p>
                        <p className="text-base font-extrabold text-[#0095CE]">
                          ₹{cheapest.toLocaleString()}
                          <span className="text-[11px] font-medium text-[#575454]">/mo</span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Amenities */}
            {hostel.amenities && hostel.amenities.length > 0 && (
              <section
                aria-labelledby="amenities-heading"
                className="bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs space-y-4"
              >
                <div>
                  <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">
                    Facilities &amp; Services
                  </span>
                  <h2 id="amenities-heading" className="text-lg font-extrabold text-[#343434] mt-0.5">
                    Included Amenities
                  </h2>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {hostel.amenities.map((a) => {
                    const Icon = AMENITY_ICON[a] ?? CheckCircle2;
                    return (
                      <li
                        key={a}
                        className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F7F7]/70 border border-[#F1F1F1]"
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-bold text-[#343434]">{a}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Location */}
            {(view.address || mapLink) && (
              <section
                aria-labelledby="location-heading"
                className="bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs space-y-3"
              >
                <div>
                  <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">
                    Neighborhood &amp; Transit
                  </span>
                  <h2 id="location-heading" className="text-lg font-extrabold text-[#343434] mt-0.5">
                    Residence Location
                  </h2>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[#DEF4FC] bg-[#F5FBFF]">
                  <p className="flex items-start gap-2.5 text-sm text-[#343434] font-medium">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00AEEF]" aria-hidden="true" />
                    <span>
                      {[view.address, view.city]
                        .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i)
                        .join(", ")}
                    </span>
                  </p>
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold transition-colors"
                    >
                      <MapIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Open Google Maps</span>
                    </a>
                  )}
                </div>
              </section>
            )}

            {/* Nearby Properties / branches */}
            {nearbyItems.length > 0 && (
              <section
                aria-labelledby="nearby-heading"
                className="bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">
                      Explore More Options
                    </span>
                    <h2 id="nearby-heading" className="text-lg font-extrabold text-[#343434] mt-0.5">
                      Nearby Properties
                    </h2>
                  </div>
                  <Link
                    to="/find-a-stay"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#00AEEF] hover:underline"
                  >
                    <span>Find a Stay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {nearbyItems.map((n) => (
                    <button
                      key={n.key}
                      type="button"
                      onClick={() => navigate(n.href)}
                      className="text-left group rounded-2xl border border-[#F1F1F1] hover:border-[#CAF1FF] bg-[#F7F7F7]/50 hover:bg-white p-3 flex items-center gap-3.5 transition-all cursor-pointer"
                    >
                      <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#343434] shrink-0">
                        <img
                          src={n.image}
                          alt=""
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = DEFAULT_HOSTEL_IMAGE;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#343434] group-hover:text-[#00AEEF] truncate transition-colors">
                          {n.title}
                        </p>
                        {n.subtitle && (
                          <p className="text-[11px] text-[#575454] truncate mt-0.5">{n.subtitle}</p>
                        )}
                        {n.price ? (
                          <p className="text-xs font-bold text-[#0095CE] mt-1">
                            ₹{n.price.toLocaleString()}/month
                          </p>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* ── Right Sticky Booking Sidebar ── */}
          <aside
            id="booking-sidebar"
            aria-label="Booking"
            className="lg:col-span-5 lg:sticky lg:top-24 space-y-4 scroll-mt-24"
          >
            <div className="bg-white border border-[#DEF4FC] rounded-2xl shadow-[0_20px_50px_rgba(0,174,239,0.08)] overflow-hidden">
              {/* Interactive Room Type Preview & Filter */}
              {sharingTypes.length > 0 && (
                <div className="p-5 border-b border-[#F1F1F1] bg-white">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-[11px] font-extrabold tracking-wider uppercase text-[#343434]">
                      Select Sharing Tier
                    </h2>
                    <span className="text-[11px] font-bold text-[#0095CE]">0% Brokerage</span>
                  </div>

                  <div className="flex gap-2 mb-4 flex-wrap">
                    {sharingTypes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={selectedSharing === s}
                        onClick={() => {
                          setSelectedSharing(s);
                          setSelectedRoom(null);
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          selectedSharing === s
                            ? "bg-[#00AEEF] text-white border-[#00AEEF] shadow-2xs"
                            : "bg-[#F7F7F7] text-[#575454] border-[#F1F1F1] hover:border-[#CAF1FF] hover:text-[#0095CE]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    {roomsForSharing.map((room, i) => (
                      <label
                        key={i}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all ${
                          selectedRoom === room
                            ? "border-[#00AEEF] bg-[#F2FBFF]"
                            : "border-slate-200/80 hover:border-[#CAF1FF]"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={selectedRoom === room}
                            onChange={() => setSelectedRoom(selectedRoom === room ? null : room)}
                            className="w-4 h-4 accent-[#00AEEF]"
                          />
                          <span className="text-xs font-bold text-[#343434]">
                            {room.sharing}
                            <span className="block text-[10px] font-semibold text-[#575454]">
                              {room.availableBeds} beds available
                            </span>
                          </span>
                        </span>
                        <span className="text-xs font-extrabold text-[#0095CE]">
                          ₹{room.price.toLocaleString()}/month
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Sidebar Mode Tabs: Pre-Register vs Guided Visit */}
              <div className="flex border-b border-[#F1F1F1] px-5 pt-3 bg-[#F5FBFF]">
                <button
                  type="button"
                  onClick={() => setSidebarTab("REGISTER")}
                  className={`flex items-center gap-1.5 pb-3 mr-6 text-xs font-extrabold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                    sidebarTab === "REGISTER"
                      ? "border-[#00AEEF] text-[#00AEEF]"
                      : "border-transparent text-[#575454] hover:text-[#343434]"
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Pre-Register Online</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab("VISIT")}
                  className={`flex items-center gap-1.5 pb-3 text-xs font-extrabold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                    sidebarTab === "VISIT"
                      ? "border-[#00AEEF] text-[#00AEEF]"
                      : "border-transparent text-[#575454] hover:text-[#343434]"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Schedule Guided Visit</span>
                </button>
              </div>

              {sidebarTab === "REGISTER" ? (
                <div className="p-4 sm:p-5">
                  <PublicRegisterForm
                    variant="light"
                    hostelName={view.name}
                    roomTypes={roomTypes}
                    onSubmit={handleRegisterSubmit}
                  />
                </div>
              ) : (
                <form onSubmit={handleVisitSubmit} className="p-5 sm:p-6 space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={visitName}
                      onChange={(e) => setVisitName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                      Contact Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={visitPhone}
                      onChange={(e) => setVisitPhone(e.target.value)}
                      placeholder="+91 98848 25258"
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                        Visit Date
                      </label>
                      <input
                        type="date"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                        Time Slot
                      </label>
                      <select
                        value={visitTime}
                        onChange={(e) => setVisitTime(e.target.value)}
                        className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors cursor-pointer"
                      >
                        <option>10:00 AM</option>
                        <option>01:00 PM</option>
                        <option>04:00 PM</option>
                        <option>06:00 PM</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#00AEEF] hover:bg-[#0095CE] text-white font-bold text-xs sm:text-sm py-3.5 rounded-xl transition-colors shadow-xs cursor-pointer"
                  >
                    Confirm Tour Reservation
                  </button>
                </form>
              )}

              {/* Direct Call / WhatsApp Help Strip */}
              <div className="px-5 py-3.5 bg-[#F7F7F7] border-t border-[#F1F1F1] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#575454]">Need instant room info?</span>
                <div className="flex items-center gap-2">
                  <a
                    href="tel:+919884825258"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#CAF1FF] text-[#0095CE] font-bold hover:bg-[#F2FBFF] transition-colors"
                  >
                    <Phone className="w-3 h-3 text-[#00AEEF]" />
                    <span>Call</span>
                  </a>
                  <a
                    href="https://wa.me/919884825258"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-bold hover:bg-[#FEF3C7] transition-colors"
                  >
                    <MessageCircle className="w-3 h-3 text-[#D97706]" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#575454] text-center">
              <Lock className="h-3 w-3 shrink-0 text-[#00AEEF]" aria-hidden="true" />
              All submitted data is encrypted and managed directly via ZayoStays.
            </p>
          </aside>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
