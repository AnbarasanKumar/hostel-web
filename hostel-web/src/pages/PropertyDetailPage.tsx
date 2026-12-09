import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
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

interface RoomType {
  label: string;
  sharing: string;
  price: number;
  availableBeds: number;
}

type HostelWithMap = Hostel & { mapUrl?: string | null };

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [hostel, setHostel] = useState<HostelWithMap | null>(null);
  const [allHostels, setAllHostels] = useState<Hostel[]>([]);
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

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      setActiveImage(0);
      setSelectedRoom(null);
      try {
        const list = await fetchPublicHostels();
        if (cancelled) return;
        setAllHostels(list);
        const match = list.find((h) => String(h.id) === String(id));
        if (match) {
          setHostel(match);
          if (match.roomTypes && match.roomTypes.length > 0) {
            const firstSharings = Array.from(new Set(match.roomTypes.map((r) => r.sharing)));
            if (firstSharings.length) setSelectedSharing(firstSharings[0]);
          }

          try {
            const images = await getHostelImages(Number(match.id));
            if (!cancelled && images && images.length > 0) {
              const primary = images.find((img) => img.isPrimary) ?? images[0];
              const gallery = images
                .map((img) => resolveImageUrl(img.imageUrl))
                .filter((u): u is string => !!u);

              setHostel((prev) =>
                prev
                  ? {
                      ...prev,
                      image: resolveImageUrl(primary.imageUrl) || prev.image,
                      gallery,
                    }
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
            const roomTypes = await getPublicRoomTypesForHostel(match.id);
            if (!cancelled) {
              setHostel((prev) => (prev ? { ...prev, roomTypes } : prev));
              const sharings = Array.from(new Set(roomTypes.map((r) => r.sharing)));
              if (sharings.length) setSelectedSharing(sharings[0]);
            }
          } catch (err) {
            console.error(`[PropertyDetailPage] getPublicRoomTypesForHostel(${match.id}) failed`, err);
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
        } else {
          setNotFound(true);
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

  // ── SEO: per-property <title> + meta description ──
  useEffect(() => {
    if (!hostel) return;
    const prevTitle = document.title;
    document.title = `${hostel.name} | ZayoStays`;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    const prevDesc = meta.content;
    meta.content = (
      hostel.description ||
      `${hostel.name}${hostel.location ? " in " + hostel.location : ""} — view photos, room types and prices, and pre-register online.`
    ).slice(0, 155);

    return () => {
      document.title = prevTitle;
      if (meta) {
        if (created) meta.remove();
        else meta.content = prevDesc;
      }
    };
  }, [hostel]);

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
    () => Array.from(new Set((hostel?.roomTypes || []).map((r) => r.sharing))),
    [hostel]
  );

  const roomsForSharing = useMemo(
    () => (hostel?.roomTypes || []).filter((r) => r.sharing === selectedSharing),
    [hostel, selectedSharing]
  );

  const totalOpenBeds = useMemo(
    () =>
      (hostel?.roomTypes || []).reduce(
        (sum, rt) => sum + Math.max(0, rt.availableBeds || 0),
        0
      ),
    [hostel]
  );

  const displayStartingPrice = useMemo(() => {
    if (hostel?.startingPrice) return hostel.startingPrice;
    const prices = (hostel?.roomTypes || []).map((r) => r.price).filter((p) => p > 0);
    return prices.length > 0 ? Math.min(...prices) : undefined;
  }, [hostel]);

  const nearbyProperties = useMemo(
    () =>
      allHostels
        .filter(
          (h) =>
            String(h.id) !== String(id) &&
            (h.city && hostel?.city ? h.city === hostel.city : true)
        )
        .slice(0, 4),
    [allHostels, id, hostel]
  );

  const mapLink =
    hostel?.mapUrl && /^https?:\/\//i.test(hostel.mapUrl) ? hostel.mapUrl : null;

  const handleRegisterSubmit = async (formData: FormData) => {
    try {
      const newTenant = await publicRegisterTenant(formData);
      const fraudCheck: FraudCheckResponse | null =
        (newTenant as { fraudCheck?: FraudCheckResponse | null })?.fraudCheck ?? null;

      if (fraudCheck?.fraud) {
        toast.warning(
          "Application received. Our admin team will verify previous record history during document review."
        );
      } else {
        toast.success(
          `Application submitted for ${hostel?.name}! Your registration is now PENDING approval.`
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
      `Guided visit scheduled for ${hostel?.name} on ${visitDate} at ${visitTime}!`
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

  if (notFound || !hostel) {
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
            onClick={() => navigate("/find-hostels")}
            className="px-6 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Back to Find Hostels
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
            <Link to="/find-hostels" className="hover:text-[#00AEEF] transition-colors">
              Find Hostels
            </Link>
            <span className="text-[#808080]" aria-hidden="true">/</span>
            <span className="text-[#343434] font-bold" aria-current="page">
              {hostel.name}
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
                {hostel.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-[#575454]">
                {(hostel.address || hostel.location || hostel.city) && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="w-4 h-4 text-[#00AEEF] shrink-0" aria-hidden="true" />
                    <span>
                      {hostel.address || [hostel.location, hostel.city].filter(Boolean).join(", ")}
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
                  alt={`${hostel.name} photo ${safeActiveImage + 1} of ${gallery.length}`}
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

            {/* About */}
            <section
              aria-labelledby="about-heading"
              className="bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs space-y-2.5"
            >
              <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">
                Property Overview
              </span>
              <h2 id="about-heading" className="text-lg font-extrabold text-[#343434]">
                About {hostel.name}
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
                    const matching = (hostel.roomTypes || []).filter(
                      (r) => r.sharing === sharing
                    );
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
            {(hostel.address || mapLink) && (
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
                    <span>{[hostel.address, hostel.city].filter(Boolean).join(", ")}</span>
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

            {/* Nearby Properties */}
            {nearbyProperties.length > 0 && (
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
                    to="/find-hostels"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#00AEEF] hover:underline"
                  >
                    <span>All Hostels</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {nearbyProperties.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => navigate(`/property/${h.id}`)}
                      className="text-left group rounded-2xl border border-[#F1F1F1] hover:border-[#CAF1FF] bg-[#F7F7F7]/50 hover:bg-white p-3 flex items-center gap-3.5 transition-all cursor-pointer"
                    >
                      <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#343434] shrink-0">
                        <img
                          src={h.image || DEFAULT_HOSTEL_IMAGE}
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
                          {h.name}
                        </p>
                        {(h.location || h.city) && (
                          <p className="text-[11px] text-[#575454] truncate mt-0.5">
                            {h.location || h.city}
                          </p>
                        )}
                        {h.startingPrice && (
                          <p className="text-xs font-bold text-[#0095CE] mt-1">
                            ₹{h.startingPrice.toLocaleString()}/month
                          </p>
                        )}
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
                    <span className="text-[11px] font-bold text-[#0095CE]">
                      0% Brokerage
                    </span>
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
                            onChange={() =>
                              setSelectedRoom(selectedRoom === room ? null : room)
                            }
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
                    hostelName={hostel.name}
                    roomTypes={hostel.roomTypes}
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
