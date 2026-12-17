import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Building2, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import PublicFooter from "@/components/PublicFooter";
import PropertyGallery from "@/components/property/PropertyGallery";
import PropertyHeader from "@/components/property/PropertyHeader";
import ContactLeadForm from "@/components/public/ContactLeadForm";

import {
  AboutSection, AmenitiesSection, BranchSwitcher, LocationSection, NearbySection, RoomTiers,
} from "@/components/property/PropertyInfoSections";
import { buildNearby } from "@/components/property/propertyHelpers";
import { usePropertyData, useDocumentMeta } from "@/hooks/usePropertyData";
import { AMENITY_LABEL, buildHostelContactLinks, normalizeHostelType } from "@/lib/publicHostels";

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
  const [searchParams] = useSearchParams();
  const branchParam = searchParams.get("branch") ?? searchParams.get("branchId");
  const branchId = branchParam && !Number.isNaN(Number(branchParam)) ? Number(branchParam) : undefined;

  const { hostel, allHostels, branches, roomTypes, loading, notFound } = usePropertyData(id, branchId);

  const [pickedSharing, setPickedSharing] = useState("");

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
      branchName,
      name: branchName || hostelName,
      address,
      city: own?.district || own?.location || hostel.city,
      location: own?.location || hostel.location,
      phone: own?.phone || hostel.phone || hostel.adminPhone,
      mapUrl: own?.mapUrl || hostel.mapUrl || fb?.mapUrl || null,
      description: own?.description || hostel.description || fb?.description || "",
      type: normalizeHostelType(own?.hostelCategory) || hostel.type || normalizeHostelType(fb?.hostelCategory) || "",
      amenities,
    };
  }, [hostel, activeBranch, siblingBranches]);

  useDocumentMeta(
    view && `${view.name} | ZayoStays`,
    view && (view.description ||
      `${view.name}${view.location ? " in " + view.location : ""} — view photos, room types and prices, and contact the residence directly.`)
  );

  const sharingTypes = useMemo(() => Array.from(new Set(roomTypes.map((r) => r.sharing))), [roomTypes]);
  const activeSharing = sharingTypes.includes(pickedSharing) ? pickedSharing : sharingTypes[0] ?? "";
  const roomsForSharing = useMemo(() => roomTypes.filter((r) => r.sharing === activeSharing), [roomTypes, activeSharing]);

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
        <button type="button" onClick={() => navigate("/find-a-stay")}
          className="px-6 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer">
          Back to Find a Stay
        </button>
      </Shell>
    );
  }

  const mapLink = view.mapUrl && /^https?:\/\//i.test(view.mapUrl) ? view.mapUrl : null;
  const fullAddress = [view.address, view.city].filter((v, i, a) => v && a.indexOf(v) === i).join(", ");
  const { displayPhone, telHref, waHref } = buildHostelContactLinks({
    name: view.name,
    location: view.location,
    phone: view.phone,
  });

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
              <RoomTiers roomTypes={roomTypes} sharingTypes={sharingTypes} active={activeSharing} onSelect={setPickedSharing} />
            )}
            {view.amenities.length > 0 && <AmenitiesSection amenities={view.amenities} />}
            {(view.address || mapLink) && <LocationSection address={fullAddress} mapLink={mapLink} />}
            {nearby.length > 0 && <NearbySection items={nearby} />}
          </div>

          {/* Right sticky sidebar: room tariffs + direct contact */}
          <aside
            id="booking-sidebar"
            aria-label="Contact"
            className="lg:col-span-5 lg:sticky lg:top-24 space-y-4 scroll-mt-24"
          >
            <div className="bg-white border border-[#DEF4FC] rounded-2xl shadow-[0_20px_50px_rgba(0,174,239,0.08)] overflow-hidden">
              {sharingTypes.length > 0 && (
                <div className="p-5 border-b border-[#F1F1F1] bg-white">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-[11px] font-extrabold tracking-wider uppercase text-[#343434]">
                      Room Tariffs
                    </h2>
                    <span className="text-[11px] font-bold text-[#0095CE]">Transparent Tariff</span>
                  </div>

                  <div className="flex gap-2 mb-4 flex-wrap">
                    {sharingTypes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={activeSharing === s}
                        onClick={() => setPickedSharing(s)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          activeSharing === s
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
                      <div
                        key={i}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200/80 bg-[#F7F7F7]/40"
                      >
                        <span className="text-xs font-bold text-[#343434]">
                          {room.sharing}
                          {room.label && room.label !== room.sharing && (
                            <span className="block text-[10px] font-semibold text-[#575454]">
                              {room.label}
                            </span>
                          )}
                        </span>
                        <span className="text-xs font-extrabold text-[#0095CE]">
                          ₹{room.price.toLocaleString()}/month
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-5 sm:p-6 space-y-4">
                <ContactLeadForm
                  hostelId={hostel.id}
                  hostelName={view.hostelName}
                  branchId={activeBranch?.id ?? branchId ?? null}
                  branchName={view.branchName || view.hostelName}
                  displayName={view.name}
                  location={view.location}
                  displayPhone={displayPhone}
                  telHref={telHref}
                  waHref={waHref}
                  accent="sky"
                />

                <button
                  type="button"
                  onClick={() => navigate("/contact")}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F7F7F7] hover:bg-slate-100 text-[#343434] border border-slate-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  <span>Open Help &amp; Contact Desk</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#00AEEF]" />
                </button>
              </div>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#575454] text-center">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#00AEEF]" aria-hidden="true" />
              Verified Residence · Direct Owner Connect via ZayoStays.
            </p>
          </aside>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}