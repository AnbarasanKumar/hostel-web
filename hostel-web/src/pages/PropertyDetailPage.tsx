import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Building2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import PublicFooter from "@/components/PublicFooter";
import BookingSidebar, { type SidebarTab } from "@/components/property/BookingSidebar";
import PropertyGallery from "@/components/property/PropertyGallery";
import PropertyHeader from "@/components/property/PropertyHeader";

import {
  
  AboutSection, AmenitiesSection, BranchSwitcher, LocationSection, NearbySection, RoomTiers,
} from "@/components/property/PropertyInfoSections";
import { buildNearby, joinName, type RoomType } from "@/components/property/propertyHelpers";
import { usePropertyData, useDocumentMeta } from "@/hooks/usePropertyData";
import { AMENITY_LABEL, normalizeHostelType } from "@/lib/publicHostels";

const PAGE = "min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] flex flex-col";

const Shell = ({ children, busy }: { children: React.ReactNode; busy?: boolean }) => (
  <div className={PAGE}>
    <Navbar />
    <main className="flex-1 flex flex-col items-center justify-center bg-[#F5FBFF]/50 text-center px-6 py-24" aria-busy={busy}>
      {children}
    </main>
    <PublicFooter />
  </div>
);

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const branchParam = useSearchParams()[0].get("branch");
  const branchId = branchParam && !Number.isNaN(Number(branchParam)) ? Number(branchParam) : undefined;

  const { hostel, allHostels, branches, roomTypes, loading, notFound } = usePropertyData(id, branchId);

  const [pickedSharing, setPickedSharing] = useState("");
  const [pickedRoom, setPickedRoom] = useState<RoomType | null>(null);
  const [tab, setTab] = useState<SidebarTab>("REGISTER");

  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [id]);

  const siblingBranches = useMemo(() => branches.filter((b) => String(b.hostelId) === String(id)), [branches, id]);
  const activeBranch = useMemo(
    () => (branchId != null ? siblingBranches.find((b) => b.id === branchId) ?? null : null),
    [siblingBranches, branchId]
  );

  // Everything the page shows, branch first, hostel as fallback.
  const view = useMemo(() => {
    if (!hostel) return null;
    const own = activeBranch;
    const fb = own ? null : siblingBranches[0]; // hostel-level URL: borrow the first branch's profile if the hostel has none

    const hostelName = own?.hostelName || hostel.name;
    const branchName = own?.name || "";
    const address = own
      ? [own.location, own.district, own.state].filter(Boolean).join(", ") || hostel.address
      : hostel.address;

    const amenityKeys = own?.amenities.length ? own.amenities : hostel.amenities?.length ? null : fb?.amenities ?? [];
    const amenities = amenityKeys ? amenityKeys.map((k) => AMENITY_LABEL[k] ?? k) : hostel.amenities ?? [];

    return {
      hostelName,
      name: joinName(hostelName, branchName),
      address,
      city: own?.district || own?.location || hostel.city,
      location: own?.location || hostel.location,
      mapUrl: own?.mapUrl || hostel.mapUrl || fb?.mapUrl || null,
      description: own?.description || hostel.description || fb?.description || "",
      type: normalizeHostelType(own?.hostelCategory) || hostel.type || normalizeHostelType(fb?.hostelCategory) || "",
      amenities,
    };
  }, [hostel, activeBranch, siblingBranches]);

  useDocumentMeta(
    view && `${view.name} | ZayoStays`,
    view && (view.description ||
      `${view.name}${view.location ? " in " + view.location : ""} — view photos, room types and prices, and pre-register online.`)
  );

  const sharingTypes = useMemo(() => Array.from(new Set(roomTypes.map((r) => r.sharing))), [roomTypes]);
  const activeSharing = sharingTypes.includes(pickedSharing) ? pickedSharing : sharingTypes[0] ?? "";
  const roomsForSharing = useMemo(() => roomTypes.filter((r) => r.sharing === activeSharing), [roomTypes, activeSharing]);
  const selectedRoom = pickedRoom && roomsForSharing.includes(pickedRoom) ? pickedRoom : null;
  const pickSharing = (s: string) => { setPickedSharing(s); setPickedRoom(null); };

  const openBeds = useMemo(() => roomTypes.reduce((s, r) => s + Math.max(0, r.availableBeds || 0), 0), [roomTypes]);
  const startingPrice = useMemo(() => {
    const prices = roomTypes.map((r) => r.price).filter((p) => p > 0);
    return prices.length ? Math.min(...prices) : hostel?.startingPrice || undefined;
  }, [hostel, roomTypes]);

  const gallery = useMemo(
    () => (hostel?.gallery?.length ? hostel.gallery : [hostel?.image].filter((v): v is string => Boolean(v))),
    [hostel]
  );
  const nearby = useMemo(
    () => buildNearby({ branches, allHostels, activeBranchId: activeBranch?.id, hostelId: id, city: view?.city }),
    [branches, allHostels, activeBranch, id, view]
  );

  if (loading) {
    return (
      <Shell busy>
        <span className="w-10 h-10 border-3 border-[#CAF1FF] border-t-[#00AEEF] rounded-full animate-spin mb-4" />
        <span role="status" className="text-xs font-bold uppercase tracking-widest text-[#343434]">Loading Property Details...</span>
      </Shell>
    );
  }

  if (notFound || !hostel || !view) {
    return (
      <Shell>
        <div className="w-14 h-14 rounded-2xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center mb-4">
          <Building2 className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-extrabold text-[#343434] mb-2">We couldn&apos;t find that property.</h1>
        <p className="text-sm text-[#575454] mb-6 max-w-md">It may have been removed or the link is out of date.</p>
        <button type="button" onClick={() => navigate("/find-hostels")}
          className="px-6 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer">
          Back to Find Hostels
        </button>
      </Shell>
    );
  }

  const mapLink = view.mapUrl && /^https?:\/\//i.test(view.mapUrl) ? view.mapUrl : null;
  const fullAddress = [view.address, view.city].filter((v, i, a) => v && a.indexOf(v) === i).join(", ");

  return (
    <div className={`${PAGE.replace("bg-white", "bg-[#F7F7F7]")} text-[#343434] selection:bg-[#00AEEF] selection:text-white antialiased`}>
      <Navbar />

      <PropertyHeader
        name={view.name}
        type={view.type}
        address={view.address || [view.location, view.city].filter(Boolean).join(", ")}
        mapLink={mapLink}
        openBeds={openBeds}
        startingPrice={startingPrice}
        onBookVisit={() => {
          setTab("VISIT");
          document.getElementById("booking-sidebar")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      <main className="flex-1 py-8 sm:py-10 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6 sm:space-y-8">
            <PropertyGallery key={hostel.id} images={gallery} name={view.name} />
            {siblingBranches.length > 1 && (
              <BranchSwitcher hostelName={view.hostelName} hostelId={id!} branches={siblingBranches} activeId={activeBranch?.id} />
            )}
            <AboutSection name={view.name} description={view.description} />
            {sharingTypes.length > 0 && (
              <RoomTiers roomTypes={roomTypes} sharingTypes={sharingTypes} active={activeSharing} onSelect={pickSharing} />
            )}
            {view.amenities.length > 0 && <AmenitiesSection amenities={view.amenities} />}
            {(view.address || mapLink) && <LocationSection address={fullAddress} mapLink={mapLink} />}
            {nearby.length > 0 && <NearbySection items={nearby} />}
          </div>

          <BookingSidebar
            propertyName={view.name}
            branchId={activeBranch?.id}
            roomTypes={roomTypes}
            sharingTypes={sharingTypes}
            activeSharing={activeSharing}
            onSharing={pickSharing}
            roomsForSharing={roomsForSharing}
            selectedRoom={selectedRoom}
            onSelectRoom={setPickedRoom}
            tab={tab}
            onTab={setTab}
          />
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}