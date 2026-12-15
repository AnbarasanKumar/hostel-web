// src/components/public/HostelBookingModal.tsx
// Shared Schedule Visit & Pre-Register modal used on public hostel discovery pages.
//  - Book Tour tab  -> saves a lead via createLead (POST /api/public/leads)
//  - Pre-Register   -> full PublicRegisterForm -> publicRegisterTenant
import { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import { toast } from "sonner";
import HostelCardImage from "@/components/HostelCardImage";
import PublicRegisterForm from "@/components/PublicRegistrationForm";
import { createLead, publicRegisterTenant } from "@/lib/store";
import type { FraudCheckResponse } from "@/lib/types";
import {
  DEFAULT_HOSTEL_IMAGE,
  getHostelBlurb,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
} from "@/lib/publicHostels";

const TIME_SLOTS = ["10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "04:00 PM", "06:00 PM"];

interface HostelBookingModalProps {
  hostel: PublicHostel | null;
  fallbackImage?: string;
  accent?: "sky" | "indigo";
  onClose: () => void;
}

const todayISO = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

export default function HostelBookingModal({
  hostel,
  fallbackImage = DEFAULT_HOSTEL_IMAGE,
  accent = "sky",
  onClose,
}: HostelBookingModalProps) {
  const isIndigo = accent === "indigo";
  const [activeTab, setActiveTab] = useState<"VISIT" | "REGISTER">("VISIT");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState(TIME_SLOTS[0]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // reset the form whenever a different hostel/branch is opened
  useEffect(() => {
    setActiveTab("VISIT");
    setFullName("");
    setPhone("");
    setVisitDate("");
    setVisitTime(TIME_SLOTS[0]);
    setError("");
    setBusy(false);
  }, [hostel?.id, hostel?.branchId]);

  // close on Escape
  useEffect(() => {
    if (!hostel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hostel, onClose]);

  if (!hostel) return null;

  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (fullName.trim().length < 2) return setError("Please enter your full name");
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""))) {
      return setError("Enter a valid 10-digit mobile number");
    }
    if (!visitDate) return setError("Please choose a visit date");

    setBusy(true);
    try {
      const res = await createLead({
        hostelId: Number(hostel.id),
        branchId: hostel.branchId ?? null,
        name: fullName.trim(),
        phone,
        visitDate,
        timeSlot: visitTime,
        leadType: "BOOK_TOUR",
      });
      // hostel.name already reads "Hostel - Branch" for branch cards
      toast.success(
        res?.message || `Visit scheduled for ${hostel.name} on ${visitDate} at ${visitTime}!`
      );
      setVisitDate("");
      setFullName("");
      setPhone("");
      onClose();
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { message?: string } }; message?: string };
      setError(
        ex?.response?.data?.message ?? ex?.message ?? "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (formData: FormData) => {
    try {
      // Tie the registration to the branch (unit) the visitor picked.
      // Only added when the form hasn't already set them.
      if (hostel.id != null && !formData.has("hostelId")) {
        formData.append("hostelId", String(hostel.id));
      }
      if (hostel.branchId) {
        if (!formData.has("unitId")) formData.append("unitId", String(hostel.branchId));
        if (!formData.has("branchId")) formData.append("branchId", String(hostel.branchId));
      }

      const newTenant = await publicRegisterTenant(formData);
      const fraudCheck: FraudCheckResponse | null =
        (newTenant as { fraudCheck?: FraudCheckResponse | null })?.fraudCheck ?? null;

      if (fraudCheck?.fraud) {
        toast.warning(
          "Reservation received. Our support team will verify credentials during review."
        );
      } else {
        toast.success(
          `Reservation submitted for ${hostel.name}! Your booking is now PENDING review.`
        );
      }
      onClose();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } }; message?: string };
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Reservation submission failed. Please try again."
      );
      throw e;
    }
  };

  const images =
    hostel.gallery && hostel.gallery.length > 0
      ? hostel.gallery
      : hostel.image
        ? [hostel.image]
        : [];

  const place = [hostel.location, hostel.city && hostel.city !== hostel.location ? hostel.city : ""]
    .filter(Boolean)
    .join(", ");

  const accentText = isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]";
  const accentBg = isIndigo ? "bg-[#4F46E5]" : "bg-[#00AEEF]";

  const inputCls =
    "w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors";
  const labelCls = "block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5";

  return (
    <div
      className="fixed inset-0 z-50 bg-[#343434]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Private reservation"
    >
      <div
        className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] sm:max-h-[85vh] h-full flex flex-col shadow-2xl border border-[#F1F1F1] overflow-hidden relative text-[#343434]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className={`text-white px-6 sm:px-8 py-5 flex items-center justify-between shrink-0 ${
            isIndigo ? "bg-gradient-to-r from-[#4F46E5] to-[#6366F1]" : "bg-[#00AEEF]"
          }`}
        >
          <div>
            <span
              className={`text-[10px] font-bold tracking-[0.2em] uppercase block mb-1 ${
                isIndigo ? "text-indigo-200" : "text-[#CAF1FF]"
              }`}
            >
              {hostel.type ? HOSTEL_TYPE_LABELS[hostel.type] || hostel.type : "Private Reservation"}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
              {hostel.name}
            </h2>
            {place && (
              <p
                className={`text-[11px] font-medium mt-1 ${
                  isIndigo ? "text-indigo-100" : "text-[#E6F8FF]"
                }`}
              >
                {place}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="bg-white/20 text-white hover:bg-white/30 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5 p-6 sm:p-8 lg:sticky lg:top-0 space-y-5 bg-[#F7F7F7] border-r border-[#F1F1F1]">
            <div className="h-52 sm:h-60 rounded-xl overflow-hidden relative shadow-inner bg-[#343434]">
              <HostelCardImage images={images} alt={hostel.name} fallback={fallbackImage} />
            </div>

            <div>
              <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 ${accentText}`}>
                Residence Overview
              </h3>
              <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed font-normal">
                {getHostelBlurb(hostel)}
              </p>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex border-b border-[#F1F1F1] pb-3 mb-6 gap-6">
                {(
                  [
                    ["VISIT", "Book Tour"],
                    ["REGISTER", "Pre-Register"],
                  ] as ["VISIT" | "REGISTER", string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActiveTab(key);
                      setError("");
                    }}
                    className={`text-xs font-bold uppercase tracking-wider transition-all pb-1 relative cursor-pointer ${
                      activeTab === key ? accentText : "text-[#808080] hover:text-[#343434]"
                    }`}
                  >
                    {label}
                    {activeTab === key && (
                      <span className={`absolute bottom-[-13px] left-0 right-0 h-0.5 ${accentBg}`} />
                    )}
                  </button>
                ))}
              </div>

              {activeTab === "VISIT" ? (
                <form onSubmit={handleVisitSubmit} className="space-y-4" noValidate>
                  <div>
                    <label className={labelCls} htmlFor="lead-name">
                      Full Name
                    </label>
                    <input
                      id="lead-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      maxLength={100}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="lead-phone">
                      Contact Number
                    </label>
                    <input
                      id="lead-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98848 25258"
                      maxLength={20}
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls} htmlFor="lead-date">
                        Visit Date
                      </label>
                      <input
                        id="lead-date"
                        type="date"
                        required
                        min={todayISO()}
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="lead-slot">
                        Time Slot
                      </label>
                      <select
                        id="lead-slot"
                        value={visitTime}
                        onChange={(e) => setVisitTime(e.target.value)}
                        className={inputCls}
                      >
                        {TIME_SLOTS.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-sm font-medium text-red-600">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className={`w-full mt-2 text-white font-semibold text-xs sm:text-sm tracking-wide py-3.5 rounded-xl transition-all active:scale-[0.99] shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                      isIndigo
                        ? "bg-[#4F46E5] hover:bg-[#4338CA]"
                        : "bg-[#00AEEF] hover:bg-[#0095CE]"
                    }`}
                  >
                    {busy ? "Saving..." : "Confirm Tour Reservation"}
                  </button>
                </form>
              ) : (
                <PublicRegisterForm
                  hostelName={hostel.name}
                  roomTypes={hostel.roomTypes}
                  onSubmit={handleRegisterSubmit}
                  onCancel={onClose}
                />
              )}
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#808080] text-center mt-6">
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              Encrypted and managed directly via ZayoStays Managed Residences.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}