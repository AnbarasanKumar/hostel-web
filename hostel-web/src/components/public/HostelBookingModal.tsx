import { useState } from "react";
import { Lock, X } from "lucide-react";
import { toast } from "sonner";
import HostelCardImage from "@/components/HostelCardImage";
import PublicRegisterForm from "@/components/PublicRegistrationForm";
import { publicRegisterTenant } from "@/lib/store";
import { FraudCheckResponse } from "@/lib/types";
import {
  DEFAULT_HOSTEL_IMAGE,
  getHostelBlurb,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
} from "@/lib/publicHostels";

interface HostelBookingModalProps {
  hostel: PublicHostel | null;
  fallbackImage?: string;
  accent?: "sky" | "indigo";
  onClose: () => void;
}

/** Shared Schedule Visit & Pre-Register modal used on public hostel discovery pages. */
export default function HostelBookingModal({
  hostel,
  fallbackImage = DEFAULT_HOSTEL_IMAGE,
  accent = "sky",
  onClose,
}: HostelBookingModalProps) {
  const isIndigo = accent === "indigo";
  const [activeTab, setActiveTab] = useState<"VISIT" | "REGISTER">("VISIT");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("10:00 AM");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  if (!hostel) return null;

  const handleVisitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // hostel.name already reads "Hostel - Branch" for branch cards
    toast.success(`Visit scheduled for ${hostel.name} on ${visitDate} at ${visitTime}!`);
    setVisitDate("");
    setFullName("");
    setPhone("");
    onClose();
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

  return (
    <div className="fixed inset-0 z-50 bg-[#343434]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] sm:max-h-[85vh] h-full flex flex-col shadow-2xl border border-[#F1F1F1] overflow-hidden relative text-[#343434]">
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
              <h3
                className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 ${
                  isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"
                }`}
              >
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
                <button
                  type="button"
                  onClick={() => setActiveTab("VISIT")}
                  className={`text-xs font-bold uppercase tracking-wider transition-all pb-1 relative cursor-pointer ${
                    activeTab === "VISIT"
                      ? isIndigo
                        ? "text-[#4F46E5]"
                        : "text-[#00AEEF]"
                      : "text-[#808080] hover:text-[#343434]"
                  }`}
                >
                  Book Tour
                  {activeTab === "VISIT" && (
                    <span
                      className={`absolute bottom-[-13px] left-0 right-0 h-0.5 ${
                        isIndigo ? "bg-[#4F46E5]" : "bg-[#00AEEF]"
                      }`}
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("REGISTER")}
                  className={`text-xs font-bold uppercase tracking-wider transition-all pb-1 relative cursor-pointer ${
                    activeTab === "REGISTER"
                      ? isIndigo
                        ? "text-[#4F46E5]"
                        : "text-[#00AEEF]"
                      : "text-[#808080] hover:text-[#343434]"
                  }`}
                >
                  Pre-Register
                  {activeTab === "REGISTER" && (
                    <span
                      className={`absolute bottom-[-13px] left-0 right-0 h-0.5 ${
                        isIndigo ? "bg-[#4F46E5]" : "bg-[#00AEEF]"
                      }`}
                    />
                  )}
                </button>
              </div>

              {activeTab === "VISIT" ? (
                <form onSubmit={handleVisitSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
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
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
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
                        className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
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
                    className={`w-full mt-2 text-white font-semibold text-xs sm:text-sm tracking-wide py-3.5 rounded-xl transition-all active:scale-[0.99] shadow-sm cursor-pointer ${
                      isIndigo
                        ? "bg-[#4F46E5] hover:bg-[#4338CA]"
                        : "bg-[#00AEEF] hover:bg-[#0095CE]"
                    }`}
                  >
                    Confirm Tour Reservation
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