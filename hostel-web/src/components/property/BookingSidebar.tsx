import { useState } from "react";
import { Calendar, ClipboardList, Lock, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import PublicRegisterForm from "@/components/PublicRegistrationForm";
import { publicRegisterTenant } from "@/lib/store";
import type { FraudCheckResponse } from "@/lib/types";
import { pillClass } from "./PropertySection";
import type { RoomType } from "./propertyHelpers";

export type SidebarTab = "REGISTER" | "VISIT";

const INPUT =
  "w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors";

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">{label}</label>
    {children}
  </div>
);

function VisitForm({ propertyName }: { propertyName: string }) {
  const [v, setV] = useState({ name: "", phone: "", date: "", time: "10:00 AM" });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(`Guided visit scheduled for ${propertyName} on ${v.date} at ${v.time}!`);
    setV((p) => ({ ...p, name: "", phone: "", date: "" }));
  };

  return (
    <form onSubmit={submit} className="p-5 sm:p-6 space-y-4">
      <Field label="Full Name">
        <input type="text" required value={v.name} onChange={set("name")} placeholder="Your full name" className={INPUT} />
      </Field>
      <Field label="Contact Number">
        <input type="tel" required value={v.phone} onChange={set("phone")} placeholder="+91 98848 25258" className={INPUT} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Visit Date">
          <input type="date" required value={v.date} onChange={set("date")} className={INPUT} />
        </Field>
        <Field label="Time Slot">
          <select value={v.time} onChange={set("time")} className={`${INPUT} cursor-pointer`}>
            {["10:00 AM", "01:00 PM", "04:00 PM", "06:00 PM"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </div>
      <button type="submit"
        className="w-full bg-[#00AEEF] hover:bg-[#0095CE] text-white font-bold text-xs sm:text-sm py-3.5 rounded-xl transition-colors shadow-xs cursor-pointer">
        Confirm Tour Reservation
      </button>
    </form>
  );
}

interface Props {
  propertyName: string;
  branchId?: number;
  roomTypes: RoomType[];
  sharingTypes: string[];
  activeSharing: string;
  onSharing: (s: string) => void;
  roomsForSharing: RoomType[];
  selectedRoom: RoomType | null;
  onSelectRoom: (r: RoomType | null) => void;
  tab: SidebarTab;
  onTab: (t: SidebarTab) => void;
}

export default function BookingSidebar(p: Props) {
  const handleRegister = async (formData: FormData) => {
    try {
      if (p.branchId != null && !formData.has("unitId")) formData.append("unitId", String(p.branchId));
      const tenant = await publicRegisterTenant(formData);
      const fraud = (tenant as { fraudCheck?: FraudCheckResponse | null })?.fraudCheck;
      if (fraud?.fraud) {
        toast.warning("Application received. Our admin team will verify previous record history during document review.");
      } else {
        toast.success(`Application submitted for ${p.propertyName}! Your registration is now PENDING approval.`);
      }
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err?.response?.data?.message || err?.message || "Application submission failed. Please try again.");
      throw e;
    }
  };

  const tabClass = (on: boolean) =>
    `flex items-center gap-1.5 pb-3 text-xs font-extrabold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
      on ? "border-[#00AEEF] text-[#00AEEF]" : "border-transparent text-[#575454] hover:text-[#343434]"
    }`;

  return (
    <aside id="booking-sidebar" aria-label="Booking" className="lg:col-span-5 lg:sticky lg:top-24 space-y-4 scroll-mt-24">
      <div className="bg-white border border-[#DEF4FC] rounded-2xl shadow-[0_20px_50px_rgba(0,174,239,0.08)] overflow-hidden">
        {p.sharingTypes.length > 0 && (
          <div className="p-5 border-b border-[#F1F1F1] bg-white">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[11px] font-extrabold tracking-wider uppercase text-[#343434]">Select Sharing Tier</h2>
              <span className="text-[11px] font-bold text-[#0095CE]">0% Brokerage</span>
            </div>
            <div className="flex gap-2 mb-4 flex-wrap">
              {p.sharingTypes.map((s) => (
                <button key={s} type="button" aria-pressed={p.activeSharing === s} className={pillClass(p.activeSharing === s)}
                        onClick={() => p.onSharing(s)}>{s}</button>
              ))}
            </div>
            <div className="space-y-2">
              {p.roomsForSharing.map((room, i) => {
                const on = p.selectedRoom === room;
                return (
                  <label key={i}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all ${
                      on ? "border-[#00AEEF] bg-[#F2FBFF]" : "border-slate-200/80 hover:border-[#CAF1FF]"
                    }`}>
                    <span className="flex items-center gap-3">
                      <input type="checkbox" checked={on} onChange={() => p.onSelectRoom(on ? null : room)} className="w-4 h-4 accent-[#00AEEF]" />
                      <span className="text-xs font-bold text-[#343434]">
                        {room.sharing}
                        <span className="block text-[10px] font-semibold text-[#575454]">{room.availableBeds} beds available</span>
                      </span>
                    </span>
                    <span className="text-xs font-extrabold text-[#0095CE]">₹{room.price.toLocaleString()}/month</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex gap-6 border-b border-[#F1F1F1] px-5 pt-3 bg-[#F5FBFF]">
          <button type="button" onClick={() => p.onTab("REGISTER")} className={tabClass(p.tab === "REGISTER")}>
            <ClipboardList className="w-3.5 h-3.5" /><span>Pre-Register Online</span>
          </button>
          <button type="button" onClick={() => p.onTab("VISIT")} className={tabClass(p.tab === "VISIT")}>
            <Calendar className="w-3.5 h-3.5" /><span>Schedule Guided Visit</span>
          </button>
        </div>

        {p.tab === "REGISTER" ? (
          <div className="p-4 sm:p-5">
            <PublicRegisterForm variant="light" hostelName={p.propertyName} roomTypes={p.roomTypes} onSubmit={handleRegister} />
          </div>
        ) : (
          <VisitForm propertyName={p.propertyName} />
        )}

        <div className="px-5 py-3.5 bg-[#F7F7F7] border-t border-[#F1F1F1] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#575454]">Need instant room info?</span>
          <div className="flex items-center gap-2">
            <a href="tel:+919884825258"
               className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#CAF1FF] text-[#0095CE] font-bold hover:bg-[#F2FBFF] transition-colors">
              <Phone className="w-3 h-3 text-[#00AEEF]" /><span>Call</span>
            </a>
            <a href="https://wa.me/919884825258" target="_blank" rel="noopener noreferrer"
               className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-bold hover:bg-[#FEF3C7] transition-colors">
              <MessageCircle className="w-3 h-3 text-[#D97706]" /><span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#575454] text-center">
        <Lock className="h-3 w-3 shrink-0 text-[#00AEEF]" aria-hidden="true" />
        All submitted data is encrypted and managed directly via ZayoStays.
      </p>
    </aside>
  );
}