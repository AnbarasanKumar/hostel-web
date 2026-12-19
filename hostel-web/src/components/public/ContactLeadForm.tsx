import { FormEvent, useEffect, useState } from "react";
import { CheckCircle2, MessageCircle, Phone, User, X } from "lucide-react";
import { toast } from "sonner";
import { ContactChannel, submitContactEnquiry } from "@/lib/contactEnquiries";
import { buildHostelContactLinks } from "@/lib/publicHostels";
import { createLead } from "@/lib/store";

interface ContactLeadFormProps {
  hostelId: number | string;
  hostelName: string;
  branchId?: number | null;
  branchName?: string | null;
  displayName: string;
  location?: string | null;
  displayPhone: string;
  telHref: string;
  waHref: string;
  accent?: "sky" | "indigo";
}

const PHONE_RE = /^[6-9]\d{9}$/;
const NAME_RE = /^[\p{L}][\p{L} .'-]*$/u;

/** Keeps only digits, drops a +91 / 0 prefix, forces the first digit to 6-9, max 10 digits. */
const cleanMobile = (raw: string): string => {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length > 0 && !/[6-9]/.test(d[0])) d = d.slice(1);
  return d;
};

/**
 * Displays direct Call / WhatsApp buttons initially and opens a popup form
 * collecting the visitor's Name and Mobile Number on button click before proceeding.
 * The form is emptied every time the popup closes or is submitted.
 */
export default function ContactLeadForm({
  hostelId,
  hostelName,
  branchId = null,
  branchName = null,
  displayName,
  location = null,
  displayPhone,
  telHref,
  waHref,
  accent = "sky",
}: ContactLeadFormProps) {
  const isIndigo = accent === "indigo";
  const [pendingChannel, setPendingChannel] = useState<ContactChannel | null>(null);
  const [userName, setUserName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [completed, setCompleted] = useState(false);
  const [completedWaHref, setCompletedWaHref] = useState<string | null>(null);

  /** Empties the form fields and any error. */
  const clearForm = () => {
    setUserName("");
    setMobileNumber("");
    setErrorMsg("");
  };

  /** Closes the popup and empties the form, so reopening starts blank. */
  const closePopup = () => {
    setPendingChannel(null);
    clearForm();
  };

  // Reset state when switching between branches/hostels
  useEffect(() => {
    setPendingChannel(null);
    setCompleted(false);
    setCompletedWaHref(null);
    clearForm();
  }, [hostelId, branchId]);

  // Close popup on Escape key
  useEffect(() => {
    if (!pendingChannel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePopup();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingChannel]);

  const trimmedName = userName.trim().replace(/\s+/g, " ");

  const openPopup = (channel: ContactChannel) => {
    clearForm();                 // always open empty
    setPendingChannel(channel);
  };

  const handlePopupSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingChannel) return;

    if (trimmedName.length < 2 || !NAME_RE.test(trimmedName)) {
      setErrorMsg("Please enter your full name (letters only).");
      return;
    }
    if (!PHONE_RE.test(mobileNumber)) {
      setErrorMsg("Enter a 10-digit mobile number starting with 6, 7, 8 or 9.");
      return;
    }

    // take copies first, because the form is cleared below
    const channel = pendingChannel;
    const name = trimmedName;
    const phone = mobileNumber;

    // Build the personalised WhatsApp link for this branch's number
    const { waHref: branchWaHref } = buildHostelContactLinks({
      name: displayName,
      location,
      phone: displayPhone,
      visitorName: name,
      visitorPhone: phone,
    });

    // Trigger WhatsApp / Call synchronously on submit so browsers don't block the popup
    if (channel === "WHATSAPP") {
      window.open(branchWaHref, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = telHref;
    }

    // close + empty the form, so the next time it opens it is blank
    setCompletedWaHref(branchWaHref);
    setCompleted(true);
    closePopup();

    toast.success(`Your contact details have been shared with ${displayName}.`);

    // existing enquiry log
    void submitContactEnquiry({
      userName: name,
      mobileNumber: phone,
      channel,
      hostelId,
      hostelName,
      branchId,
      branchName: branchName || displayName,
      location,
    });

    // Save the lead for the admin / warden / super admin Leads page.
    // A failure here must never stop the visitor from reaching the hostel.
    void createLead({
      hostelId: Number(hostelId),
      branchId: branchId ?? null,
      name,
      phone,
      leadType: channel === "WHATSAPP" ? "WEBSITE_WHATSAPP_ENQUIRY" : "WEBSITE_CALL_ENQUIRY",
    }).catch((err) => {
      console.warn("Lead not saved:", err?.response?.data?.message ?? err?.message);
    });
  };

  const effectiveWaHref = completedWaHref ?? waHref;

  return (
    <>
      <div
        className={`rounded-xl border p-4 sm:p-5 space-y-4 ${
          isIndigo
            ? "bg-[#F5F7FF] border-indigo-200/80"
            : "bg-[#F5FBFF] border-[#CAF1FF]"
        }`}
      >
        {completed ? (
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold text-[#343434]">
                Details shared with {displayName}
              </p>
              <p className="text-[11px] text-[#575454] mt-0.5">
                Your enquiry has been recorded. You can reach the branch directly below:
              </p>
            </div>
          </div>
        ) : (
          <div>
            <p
              className={`text-[10.5px] font-bold uppercase tracking-wider ${
                isIndigo ? "text-[#4F46E5]" : "text-[#00AEEF]"
              }`}
            >
              Direct Residence Desk
            </p>
            <h4 className="text-sm sm:text-base font-extrabold text-[#343434] mt-1">
              Contact {displayName}
            </h4>
            <p className="text-xs text-[#575454] mt-1 leading-relaxed">
              Call or WhatsApp our residence coordinator directly to check room availability, monthly rent, or schedule a walk-in visit.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {completed ? (
            <>
              <a
                href={telHref}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-white text-xs font-bold shadow-xs transition-colors ${
                  isIndigo
                    ? "bg-[#4F46E5] hover:bg-[#4338CA]"
                    : "bg-[#00AEEF] hover:bg-[#0095CE]"
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call {displayPhone}</span>
              </a>

              <a
                href={effectiveWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#D97706]" />
                <span>WhatsApp Enquiry</span>
              </a>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openPopup("CALL")}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-white text-xs font-bold shadow-xs transition-colors cursor-pointer ${
                  isIndigo
                    ? "bg-[#4F46E5] hover:bg-[#4338CA]"
                    : "bg-[#00AEEF] hover:bg-[#0095CE]"
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Now</span>
              </button>

              <button
                type="button"
                onClick={() => openPopup("WHATSAPP")}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-xs font-bold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#D97706]" />
                <span>WhatsApp Enquiry</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Popup Dialog for collecting Name & Mobile Number when Call or WhatsApp is clicked */}
      {pendingChannel && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-lead-popup-title"
          onClick={closePopup}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md border border-slate-200 shadow-2xl overflow-hidden text-[#343434]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-6 py-4 text-white flex items-center justify-between ${
                isIndigo
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#6366F1]"
                  : "bg-[#00AEEF]"
              }`}
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                  {pendingChannel === "WHATSAPP" ? "WhatsApp Enquiry" : "Direct Call"}
                </p>
                <h3 id="contact-lead-popup-title" className="text-base font-extrabold text-white mt-0.5">
                  Enter Your Contact Details
                </h3>
              </div>

              <button
                type="button"
                onClick={closePopup}
                aria-label="Close popup"
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePopupSubmit} className="p-6 space-y-4">
              <p className="text-xs text-[#575454] leading-relaxed">
                Share your name and mobile number to connect with{" "}
                <span className="font-bold text-[#343434]">{displayName}</span>.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#575454] mb-1">
                    Your Name *
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      value={userName}
                      maxLength={100}
                      autoComplete="name"
                      onChange={(e) => {
                        setUserName(e.target.value.replace(/[^\p{L} .'-]/gu, ""));
                        if (errorMsg) setErrorMsg("");
                      }}
                      placeholder="Enter your full name"
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#575454] mb-1">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={10}
                      value={mobileNumber}
                      onChange={(e) => {
                        setMobileNumber(cleanMobile(e.target.value));
                        if (errorMsg) setErrorMsg("");
                      }}
                      placeholder="10-digit mobile number"
                      className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl pl-9 pr-14 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] tabular-nums text-slate-400">
                      {mobileNumber.length}/10
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-[11px] font-semibold text-rose-600" role="alert">
                    {errorMsg}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closePopup}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#575454] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer ${
                    pendingChannel === "WHATSAPP"
                      ? "bg-[#D97706] hover:bg-[#B45309] text-white"
                      : isIndigo
                        ? "bg-[#4F46E5] hover:bg-[#4338CA] text-white"
                        : "bg-[#00AEEF] hover:bg-[#0095CE] text-white"
                  }`}
                >
                  {pendingChannel === "WHATSAPP" ? (
                    <>
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Continue to WhatsApp</span>
                    </>
                  ) : (
                    <>
                      <Phone className="w-3.5 h-3.5" />
                      <span>Continue to Call</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}