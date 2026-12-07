import { ArrowRight, Smartphone, Users } from "lucide-react";

const BENTO_LEARN_MORE_BTN_CLASS =
  "inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full bg-[#00AEEF] hover:bg-[#0095CE] text-white border border-[#00AEEF] hover:border-[#0095CE] text-xs font-bold shadow-xs transition-all cursor-pointer";

interface PlatformBentoSectionProps {
  onNavigateLogin: () => void;
  onExploreRooms: () => void;
}

/** 2x2 pastel Bento showcase highlighting software, leads, verification, and stays. */
export default function PlatformBentoSection({
  onNavigateLogin,
  onExploreRooms,
}: PlatformBentoSectionProps) {
  return (
    <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#F1F1F1] text-[#343434]">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-5xl mx-auto mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#F2FBFF] text-[#0095CE] text-[11px] font-bold tracking-wider uppercase mb-3 border border-[#CAF1FF] shadow-2xs">
            <Smartphone className="w-3.5 h-3.5 text-[#00AEEF]" />
            <span>ZayoStays Tenant Platform</span>
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-[#343434] sm:whitespace-nowrap">
            Software, Leads &amp;{" "}
            <span className="text-[#00AEEF]">Verified Tenant Stays</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#575454] mt-3 leading-relaxed max-w-2xl mx-auto">
            Explore how ZayoStays brings digital hostel software, instant tenant admission leads, and verified tenant safety together in one simple experience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 01 · Top-Left Card: Hostel Software */}
          <div className="bg-[#EAF1FA] rounded-3xl pt-7 px-6 sm:px-9 pb-0 overflow-hidden flex flex-col justify-between border border-[#DCE6F3]">
            <div className="text-center max-w-md mx-auto">
              <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#1E293B] tracking-tight">
                Hostel Software
              </h3>
              <p className="text-xs sm:text-[13px] text-[#475569] mt-2 leading-relaxed">
                Stay on top of digital tenant check-ins, monthly rent &amp; EB bills, support tickets, and meal timetables.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                {["Paperless Check-In", "Rent & EB Alerts", "Portal Access"].map((chip) => (
                  <span
                    key={chip}
                    className="px-2.5 py-1 rounded-full bg-white/75 border border-[#D4E2F2] text-[10px] font-bold text-[#334155]"
                  >
                    ✓ {chip}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={onNavigateLogin}
                className={BENTO_LEARN_MORE_BTN_CLASS}
              >
                <span>Learn more</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center select-none">
              <div className="bg-white rounded-full px-5 py-2 shadow-[0_6px_20px_rgba(15,23,42,0.06)] border border-white flex items-center gap-2.5 z-10">
                <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#00AEEF] to-[#60A5FA] flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-white" />
                </span>
                <span className="text-xs font-extrabold text-[#1E293B]">ZayoStays OS</span>
              </div>

              <div className="w-px h-3.5 bg-[#BFD2E8]" />

              <div className="w-full grid grid-cols-12 gap-3 items-stretch">
                <div className="col-span-3 relative pt-7 flex flex-col">
                  <div className="absolute top-0 left-1/2 -right-3 h-px bg-[#BFD2E8]" />
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-7 bg-[#BFD2E8]" />
                  <div className="w-full flex-1 bg-white/90 rounded-t-2xl border border-b-0 border-white p-3 min-h-[118px] shadow-2xs">
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" />
                      <span className="text-[10px] font-bold text-[#334155] truncate">Check-In</span>
                    </div>
                    <div className="space-y-1.5 text-[9.5px] font-semibold text-[#64748B]">
                      <div className="flex items-center gap-1.5 bg-[#F8FAFC] rounded-md px-2 py-1 truncate">
                        <span className="text-[#10B981] font-bold">✓</span>
                        <span className="truncate">ID Proof</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#F8FAFC] rounded-md px-2 py-1 truncate">
                        <span className="text-[#10B981] font-bold">✓</span>
                        <span className="truncate">Bed #204</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-span-6 relative pt-2.5 flex flex-col">
                  <div className="absolute top-0 inset-x-0 h-px bg-[#BFD2E8]" />
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-2.5 bg-[#00AEEF]/75" />
                  <div className="w-full flex-1 bg-white rounded-t-2xl border border-b-0 border-white p-3.5 sm:p-4 min-h-[136px] shadow-[0_-4px_20px_rgba(15,23,42,0.05)] relative overflow-hidden">
                    <div className="absolute top-0 inset-x-6 h-0.5 bg-gradient-to-r from-transparent via-[#00AEEF] to-transparent" />
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] shrink-0" />
                      <span className="text-xs font-extrabold text-[#1E293B]">Rent &amp; EB Billing</span>
                    </div>
                    <div className="text-[10px] font-semibold text-[#64748B] mb-2.5 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full border border-[#00AEEF] inline-block shrink-0" />
                      <span className="truncate">Automated Monthly Ledger</span>
                    </div>
                    <div className="space-y-1.5 text-[10px] font-semibold">
                      <div className="flex items-center justify-between bg-[#F8FAFC] rounded-lg px-2.5 py-1 text-[#334155]">
                        <span className="truncate">Monthly Rent</span>
                        <span className="text-[9px] font-bold text-[#059669] bg-[#ECFDF5] px-1.5 py-0.5 rounded">Clear</span>
                      </div>
                      <div className="flex items-center justify-between bg-[#F8FAFC] rounded-lg px-2.5 py-1 text-[#334155]">
                        <span className="truncate">EB Meter Split</span>
                        <span className="text-[9px] font-bold text-[#0095CE] bg-[#F2FBFF] px-1.5 py-0.5 rounded">Auto</span>
                      </div>
                      <div className="flex items-center justify-between bg-[#F8FAFC] rounded-lg px-2.5 py-1 text-[#334155]">
                        <span className="truncate">Support Ticket</span>
                        <span className="text-[9px] font-bold text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded">Live</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-span-3 relative pt-7 flex flex-col">
                  <div className="absolute top-0 -left-3 right-1/2 h-px bg-[#BFD2E8]" />
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-7 bg-[#BFD2E8]" />
                  <div className="w-full flex-1 bg-white/90 rounded-t-2xl border border-b-0 border-white p-3 min-h-[118px] shadow-2xs">
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] shrink-0" />
                      <span className="text-[10px] font-bold text-[#334155] truncate">Meals</span>
                    </div>
                    <div className="space-y-1.5 text-[9.5px] font-semibold text-[#64748B]">
                      <div className="bg-[#F8FAFC] rounded-md px-2 py-1 truncate">Breakfast · 8AM</div>
                      <div className="bg-[#F8FAFC] rounded-md px-2 py-1 truncate">Dinner · 8PM</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 02 · Top-Right Card: Tenant Leads & Enquiries */}
          <div className="bg-[#F3EFE0] rounded-3xl px-6 sm:px-9 py-7 flex flex-col justify-between gap-5 border border-[#E8E1CA]">
            <div className="flex flex-col items-center justify-center pt-1 select-none">
              <div className="flex items-center justify-center gap-3 sm:gap-5">
                {[
                  { label: "OMR", bg: "bg-[#FDE68A] text-[#92400E]", offset: "translate-y-3", size: "w-9 h-9" },
                  { label: "Guindy", bg: "bg-[#BAE6FD] text-[#075985]", offset: "translate-y-1", size: "w-11 h-11" },
                  { label: "Tour", bg: "bg-[#00AEEF] text-white ring-4 ring-[#FDE68A]", offset: "-translate-y-1.5", size: "w-[54px] h-[54px]", active: true },
                  { label: "Adyar", bg: "bg-[#FBCFE8] text-[#9D174D]", offset: "translate-y-1", size: "w-11 h-11" },
                  { label: "Vel", bg: "bg-[#BBF7D0] text-[#166534]", offset: "translate-y-3", size: "w-9 h-9" },
                ].map((item) => (
                  <div key={item.label} className={`relative flex flex-col items-center ${item.offset}`}>
                    <div
                      className={`${item.size} rounded-full ${item.bg} border-2 border-white shadow-sm flex items-center justify-center text-[10px] font-extrabold`}
                    >
                      {item.active ? <Users className="w-5 h-5" /> : item.label}
                    </div>
                    {item.active && (
                      <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#334155] shadow-xs border border-[#E2E8F0] whitespace-nowrap">
                        Tenant Lead
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onNavigateLogin}
                className="mt-4 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFFBEB] text-xs font-extrabold text-[#334155] shadow-[0_6px_18px_rgba(15,23,42,0.06)] border border-white flex items-center gap-2 transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="text-[#00AEEF] font-black text-sm leading-none">+</span>
                <span>Book Guided Visit</span>
              </button>
            </div>

            <div className="text-center max-w-md mx-auto">
              <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#1E293B] tracking-tight">
                Tenant Leads &amp; Enquiries
              </h3>
              <p className="text-xs sm:text-[13px] text-[#57534E] mt-2 leading-relaxed">
                Connect tenants directly with verified hostels for guided visits, instant bed availability, and 0% brokerage.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                {["Live Bed Status", "Direct Hostel Call", "0% Brokerage"].map((chip) => (
                  <span
                    key={chip}
                    className="px-2.5 py-1 rounded-full bg-white/75 border border-[#E5DEC4] text-[10px] font-bold text-[#57534E]"
                  >
                    ✓ {chip}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={onNavigateLogin}
                className={BENTO_LEARN_MORE_BTN_CLASS}
              >
                <span>Learn more</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 03 · Bottom-Left Card: Verify Tenant */}
          <div className="bg-[#DCF0D5] rounded-3xl px-6 sm:px-9 py-7 flex flex-col justify-between gap-5 border border-[#CBE4C2] relative overflow-hidden">
            <div className="relative py-4 w-full flex flex-col justify-center select-none">
              <div className="absolute inset-0 grid grid-cols-6 pointer-events-none">
                <div className="border-r border-[#C4DFBA]/70 h-full" />
                <div className="border-r border-[#C4DFBA]/70 h-full" />
                <div className="border-r border-[#C4DFBA]/70 h-full" />
                <div className="border-r border-[#C4DFBA]/70 h-full" />
                <div className="border-r border-[#C4DFBA]/70 h-full" />
                <div className="h-full" />
              </div>

              <div className="relative z-10 space-y-3.5">
                <div className="flex justify-start pl-3 sm:pl-8">
                  <div className="px-4 py-2 rounded-full bg-[#DCF0D5]/95 border border-[#9EC690] shadow-2xs flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-[#F97316] to-[#FDBA74] ring-2 ring-white/70" />
                    <span className="text-xs font-bold text-[#143D1B]">Aadhaar &amp; Phone ID</span>
                  </div>
                </div>
                <div className="flex justify-end pr-2 sm:pr-6">
                  <div className="px-4 py-2 rounded-full bg-[#DCF0D5]/95 border border-[#9EC690] shadow-2xs flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-[#22C55E] to-[#86EFAC] ring-2 ring-white/70" />
                    <span className="text-xs font-bold text-[#143D1B]">Zero Pending Dues</span>
                  </div>
                </div>
                <div className="flex justify-center pl-4">
                  <div className="px-4 py-2 rounded-full bg-[#DCF0D5]/95 border border-[#9EC690] shadow-2xs flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-[#00AEEF] to-[#93C5FD] ring-2 ring-white/70" />
                    <span className="text-xs font-bold text-[#143D1B]">Safe Hostel Match</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center max-w-md mx-auto">
              <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#113318] tracking-tight">
                Verify Tenant
              </h3>
              <p className="text-xs sm:text-[13px] text-[#325938] mt-2 leading-relaxed">
                Responsible phone &amp; ID verification plus peer safety insights for tenants and families alike.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                {["1000+ Verified", "Clean Record Check", "Trusted Community"].map((chip) => (
                  <span
                    key={chip}
                    className="px-2.5 py-1 rounded-full bg-white/75 border border-[#BBDCAE] text-[10px] font-bold text-[#143D1B]"
                  >
                    ✓ {chip}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={onNavigateLogin}
                className={BENTO_LEARN_MORE_BTN_CLASS}
              >
                <span>Learn more</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 04 · Bottom-Right Card: Zero-Brokerage Stays */}
          <div className="bg-[#FCEBF5] rounded-3xl pt-7 px-6 sm:px-9 pb-0 overflow-hidden flex flex-col justify-between gap-4 border border-[#F5D6E8]">
            <div className="text-center max-w-md mx-auto">
              <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#1E293B] tracking-tight">
                Zero-Brokerage Stays
              </h3>
              <p className="text-xs sm:text-[13px] text-[#644858] mt-2 leading-relaxed">
                Give tenants crystal-clear monthly pricing, verified room photos, and standardized stay rules with direct owner visits.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                {["10+ Partner Hostels", "No Middleman Fee", "Transparent Pricing"].map((chip) => (
                  <span
                    key={chip}
                    className="px-2.5 py-1 rounded-full bg-white/80 border border-[#F2CCE1] text-[10px] font-bold text-[#4A253A]"
                  >
                    ✓ {chip}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={onExploreRooms}
                className={BENTO_LEARN_MORE_BTN_CLASS}
              >
                <span>Learn more</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 items-end select-none">
              {[
                {
                  accent: "via-[#FB923C]",
                  dot: "bg-[#FB923C]",
                  label: "Visit Pass",
                  sub: "Direct Booking",
                  items: ["0% Brokerage", "Instant Slot", "Guided Tour"],
                },
                {
                  accent: "via-[#00AEEF]",
                  dot: "bg-[#00AEEF]",
                  label: "Rent & EB",
                  sub: "No Surprises",
                  items: ["Fixed Monthly", "EB Meter Log", "PDF Receipt"],
                },
                {
                  accent: "via-[#EC4899]",
                  dot: "bg-[#EC4899]",
                  label: "House Rules",
                  sub: "Daily Comfort",
                  items: ["Wi-Fi 24/7", "Safe Entry", "Meal Timings"],
                },
              ].map((doc) => (
                <div
                  key={doc.label}
                  className="bg-white rounded-t-2xl border border-b-0 border-white p-3.5 pb-4 shadow-[0_-4px_18px_rgba(15,23,42,0.04)] relative overflow-hidden"
                >
                  <div className={`absolute top-0 inset-x-3 h-0.5 bg-gradient-to-r from-transparent ${doc.accent} to-transparent`} />
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${doc.dot}`} />
                    <span className="text-[10px] font-extrabold text-[#334155] truncate">{doc.label}</span>
                  </div>
                  <div className="text-[8.5px] font-semibold text-[#94A3B8] mb-2 truncate">{doc.sub}</div>
                  <div className="space-y-1.5">
                    {doc.items.map((item) => (
                      <div key={item} className="flex items-center gap-1.5 text-[9.5px] font-semibold text-[#475569]">
                        <span className="w-1 h-1 rounded-full bg-[#00AEEF] shrink-0" />
                        <span className="truncate">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
