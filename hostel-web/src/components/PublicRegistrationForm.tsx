import React, { useState, useRef, useMemo, useId } from "react";
import { IdProofType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { FileText, Clock, Camera, Sparkles, UserCheck, ShieldCheck, Calendar, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ID_PROOF_TYPE_LIST: IdProofType[] = [
  "AADHAR",
  "PAN",
  "VOTER_ID",
  "DRIVING_LICENSE",
  "PASSPORT",
];

interface PublicRegisterFormProps {
  hostelName?: string;
  roomTypes?: { label: string; sharing: string; price: number; availableBeds?: number }[];
  onSubmit: (formData: FormData) => Promise<void>;
  onCancel?: () => void;
  variant?: "dark" | "light";
}

export default function PublicRegisterForm({
  hostelName = "Selected Branch",
  roomTypes = [],
  onSubmit,
  onCancel,
  variant = "dark",
}: PublicRegisterFormProps) {
  const isLight = variant === "light";
  // Unique id prefix so every <label htmlFor> points at exactly one control,
  // even if this form is ever rendered twice on the same page.
  const uid = useId();
  const ids = {
    name: `${uid}-name`,
    phone: `${uid}-phone`,
    email: `${uid}-email`,
    photo: `${uid}-photo`,
    idType: `${uid}-id-type`,
    idNumber: `${uid}-id-number`,
    idDoc: `${uid}-id-doc`,
    roomTypeLabel: `${uid}-room-type-label`,
    moveDate: `${uid}-move-date`,
  };

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [tenantPhoto, setTenantPhoto] = useState<File | null>(null);
  const [idProofType, setIdProofType] = useState<IdProofType | "">("");
  const [idProofNumber, setIdProofNumber] = useState("");
  const [idProofDoc, setIdProofDoc] = useState<File | null>(null);
  const [preferredRoomType, setPreferredRoomType] = useState("");
  const [preferredRoomSharing, setPreferredRoomSharing] = useState("");
  const [expectedMoveDate, setExpectedMoveDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const sharingOptions = useMemo(
    () => [...roomTypes].sort((a, b) => a.price - b.price),
    [roomTypes]
  );

  // Function to clear all form fields and reset file inputs
  const resetForm = () => {
    setName("");
    setPhone("");
    setEmail("");
    setTenantPhoto(null);
    setIdProofType("");
    setIdProofNumber("");
    setIdProofDoc(null);
    setPreferredRoomType("");
    setPreferredRoomSharing("");
    setExpectedMoveDate("");

    // Clear native file input DOM references
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !expectedMoveDate) {
      toast.error("Please fill in all mandatory fields.");
      return;
    }

    const fd = new FormData();
    fd.append("name", name);
    fd.append("phone", phone);
    if (email) fd.append("email", email);
    if (tenantPhoto) fd.append("tenantPhoto", tenantPhoto);
    if (idProofType) fd.append("idProofType", idProofType);
    if (idProofNumber) fd.append("idProofNumber", idProofNumber);
    if (idProofDoc) fd.append("idProofDocument", idProofDoc);
    if (preferredRoomType) fd.append("preferredRoomType", preferredRoomType);
    if (preferredRoomSharing) fd.append("preferredRoomSharing", preferredRoomSharing);
    fd.append("checkInDate", expectedMoveDate);
    fd.append("status", "PENDING");

    setIsSubmitting(true);
    try {
      await onSubmit(fd);
      toast.success("Registration submitted successfully!");
      resetForm(); // Reset form fields here upon success
    } catch {
      /* Error handled by caller */
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelCls = isLight
    ? "block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5"
    : "block text-xs sm:text-[10px] font-bold tracking-wider uppercase text-stone-400 mb-1.5";
  const inputCls = isLight
    ? "w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm sm:text-xs text-[#343434] placeholder-[#808080] outline-none focus:bg-white focus:border-[#00AEEF] focus-visible:ring-2 focus-visible:ring-[#00AEEF]/25 min-h-11 sm:min-h-0 transition-colors"
    : "w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-base sm:text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/50 min-h-11 sm:min-h-0";
  const fileCls = isLight
    ? "w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#575454] file:border-0 file:bg-[#00AEEF] file:text-white file:rounded-lg file:px-2.5 file:py-1 file:mr-2.5 file:text-[10px] file:font-semibold file:cursor-pointer hover:file:bg-[#0095CE]"
    : "w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-300 file:border-0 file:bg-emerald-700 file:text-white file:rounded-lg file:px-2.5 file:py-1 file:mr-2 file:text-[10px] file:font-semibold file:cursor-pointer hover:file:bg-emerald-600";

  return (
    <div
      className={
        isLight
          ? "bg-white text-[#343434] rounded-2xl border border-[#DEF4FC] overflow-hidden w-full"
          : "bg-[#0f1117] text-stone-100 rounded-3xl shadow-2xl border border-stone-800/80 overflow-hidden w-full max-w-4xl mx-auto"
      }
    >
      {/* Top Compact Banner */}
      <div
        className={
          isLight
            ? "px-4 sm:px-5 py-3.5 bg-[#F5FBFF] border-b border-[#DEF4FC] flex items-center justify-between gap-2"
            : "px-4 sm:px-6 py-4 bg-gradient-to-r from-stone-900 via-[#141824] to-stone-900 border-b border-stone-800/80 flex items-center justify-between"
        }
      >
        <div className="flex items-center gap-2.5">
          <div
            className={
              isLight
                ? "w-9 h-9 rounded-xl bg-[#DEF4FC] border border-[#CAF1FF] flex items-center justify-center text-[#00AEEF]"
                : "w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400"
            }
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <span
              className={
                isLight
                  ? "text-[10px] font-extrabold tracking-widest text-[#0095CE] uppercase block"
                  : "text-[10px] font-extrabold tracking-widest text-emerald-400 uppercase block"
              }
            >
              Pre-Registration
            </span>
            <h3
              className={
                isLight
                  ? "text-sm font-extrabold tracking-tight text-[#343434]"
                  : "text-sm font-black tracking-tight text-white"
              }
            >
              Apply for{" "}
              <span className={isLight ? "text-[#00AEEF]" : "text-emerald-400"}>
                {hostelName}
              </span>
            </h3>
          </div>
        </div>

        <div
          className={
            isLight
              ? "flex items-center gap-1.5 bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 rounded-full text-[10px] text-[#B45309] font-bold shrink-0"
              : "flex items-center gap-1.5 bg-emerald-950/60 border border-emerald-800/50 px-3 py-1 rounded-xl text-[11px] text-emerald-300 font-semibold"
          }
        >
          <Clock
            className={isLight ? "w-3 h-3 text-[#D97706]" : "w-3.5 h-3.5 text-emerald-400 animate-pulse"}
            aria-hidden="true"
          />{" "}
          Pending Review
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">

        {/* Section 1: Applicant Details */}
        <div
          className={
            isLight
              ? "bg-[#F7F7F7]/65 border border-[#F1F1F1] p-3.5 sm:p-4 rounded-2xl space-y-3"
              : "bg-stone-900/40 border border-stone-800/60 p-3 sm:p-4 rounded-2xl space-y-3"
          }
        >
          <div
            className={
              isLight
                ? "flex items-center gap-2 pb-2 border-b border-slate-200/70"
                : "flex items-center gap-2 pb-2 border-b border-stone-800/80"
            }
          >
            <div
              className={
                isLight
                  ? "w-5 h-5 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center font-bold text-[10px]"
                  : "w-5 h-5 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-[10px]"
              }
            >
              <UserCheck className="w-3 h-3" aria-hidden="true" />
            </div>
            <p
              className={
                isLight
                  ? "text-[11px] font-extrabold uppercase tracking-wider text-[#0095CE]"
                  : "text-xs sm:text-[11px] font-black uppercase tracking-wider text-emerald-400"
              }
            >
              1. Applicant Details
            </p>
          </div>

          <div className={isLight ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : "grid grid-cols-1 sm:grid-cols-3 gap-3"}>
            <div className={isLight ? "sm:col-span-2" : ""}>
              <label htmlFor={ids.name} className={labelCls}>
                Full Name <span className="text-rose-400" aria-hidden="true">*</span>
              </label>
              <input
                id={ids.name}
                type="text"
                required
                autoComplete="name"
                placeholder="Rahul Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor={ids.phone} className={labelCls}>
                Phone Number <span className="text-rose-400" aria-hidden="true">*</span>
              </label>
              <input
                id={ids.phone}
                type="tel"
                required
                autoComplete="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor={ids.email} className={labelCls}>
                Email Address
              </label>
              <input
                id={ids.email}
                type="email"
                autoComplete="email"
                placeholder="applicant@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor={ids.photo} className={labelCls}>
              Tenant Photo (JPG / PNG)
            </label>
            <input
              id={ids.photo}
              ref={photoInputRef}
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                if (!file) {
                  setTenantPhoto(null);
                  return;
                }
                if (!["image/jpeg", "image/jpg", "image/png"].includes(file.type)) {
                  toast.error("Only JPG and PNG images are allowed.");
                  e.target.value = "";
                  setTenantPhoto(null);
                  return;
                }
                if (file.size > MAX_FILE_SIZE) {
                  toast.error("File size must be under 10 MB.");
                  e.target.value = "";
                  setTenantPhoto(null);
                  return;
                }
                setTenantPhoto(file);
              }}
              className={fileCls}
            />
            {tenantPhoto && (
              <p
                className={`text-[10px] flex items-center gap-1 mt-1 font-medium ${
                  isLight ? "text-[#0095CE]" : "text-emerald-400"
                }`}
              >
                <Camera className="w-3 h-3" aria-hidden="true" /> {tenantPhoto.name}
              </p>
            )}
          </div>
        </div>

        {/* Section 2: Identity Verification */}
        <div
          className={
            isLight
              ? "bg-[#F7F7F7]/65 border border-[#F1F1F1] p-3.5 sm:p-4 rounded-2xl space-y-3"
              : "bg-stone-900/40 border border-stone-800/60 p-3 sm:p-4 rounded-2xl space-y-3"
          }
        >
          <div
            className={
              isLight
                ? "flex items-center gap-2 pb-2 border-b border-slate-200/70"
                : "flex items-center gap-2 pb-2 border-b border-stone-800/80"
            }
          >
            <div
              className={
                isLight
                  ? "w-5 h-5 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center font-bold text-[10px]"
                  : "w-5 h-5 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-[10px]"
              }
            >
              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
            </div>
            <p
              className={
                isLight
                  ? "text-[11px] font-extrabold uppercase tracking-wider text-[#0095CE]"
                  : "text-xs sm:text-[11px] font-black uppercase tracking-wider text-emerald-400"
              }
            >
              2. Identity Verification
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={ids.idType} className={labelCls}>
                ID Proof Type
              </label>
              <Select
                value={idProofType}
                onValueChange={(val) => setIdProofType(val as IdProofType)}
              >
                {/* id + aria-label give the Radix combobox button an accessible name */}
                <SelectTrigger
                  id={ids.idType}
                  aria-label="ID proof type"
                  className={
                    isLight
                      ? "bg-[#F7F7F7] border-slate-200 text-sm sm:text-xs text-[#343434] h-11 sm:h-9 rounded-xl focus:border-[#00AEEF]"
                      : "bg-stone-950 border-stone-800 text-base sm:text-xs text-white h-11 sm:h-9 rounded-xl"
                  }
                >
                  <SelectValue placeholder="Select ID Type" />
                </SelectTrigger>
                <SelectContent
                  className={
                    isLight
                      ? "bg-white border-slate-200 text-[#343434] rounded-xl shadow-xl"
                      : "bg-stone-900 border-stone-800 text-white rounded-xl shadow-xl"
                  }
                >
                  {ID_PROOF_TYPE_LIST.map((t) => (
                    <SelectItem
                      key={t}
                      value={t}
                      className={
                        isLight
                          ? "text-xs focus:bg-[#DEF4FC] focus:text-[#007EB0] rounded-lg my-0.5"
                          : "text-xs focus:bg-emerald-600 focus:text-white rounded-lg my-0.5"
                      }
                    >
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label htmlFor={ids.idNumber} className={labelCls}>
                ID Number
              </label>
              <input
                id={ids.idNumber}
                type="text"
                placeholder="Enter ID Number"
                value={idProofNumber}
                onChange={(e) => setIdProofNumber(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor={ids.idDoc} className={labelCls}>
              Upload ID Document (PDF / Image)
            </label>
            <input
              id={ids.idDoc}
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                if (!file) {
                  setIdProofDoc(null);
                  return;
                }
                if (
                  ![
                    "image/jpeg",
                    "image/jpg",
                    "image/png",
                    "application/pdf",
                  ].includes(file.type)
                ) {
                  toast.error("Only JPG, PNG, and PDF files are allowed.");
                  e.target.value = "";
                  setIdProofDoc(null);
                  return;
                }
                if (file.size > MAX_FILE_SIZE) {
                  toast.error("File size must be under 10 MB.");
                  e.target.value = "";
                  setIdProofDoc(null);
                  return;
                }
                setIdProofDoc(file);
              }}
              className={fileCls}
            />
            {idProofDoc && (
              <p
                className={`text-[10px] flex items-center gap-1 mt-1 font-medium ${
                  isLight ? "text-[#0095CE]" : "text-emerald-400"
                }`}
              >
                <FileText className="w-3 h-3" aria-hidden="true" /> {idProofDoc.name}
              </p>
            )}
          </div>
        </div>

        {/* Section 3: Stay Preferences */}
        <div
          className={
            isLight
              ? "bg-[#F7F7F7]/65 border border-[#F1F1F1] p-3.5 sm:p-4 rounded-2xl space-y-3"
              : "bg-stone-900/40 border border-stone-800/60 p-3 sm:p-4 rounded-2xl space-y-3"
          }
        >
          <div
            className={
              isLight
                ? "flex items-center gap-2 pb-2 border-b border-slate-200/70"
                : "flex items-center gap-2 pb-2 border-b border-stone-800/80"
            }
          >
            <div
              className={
                isLight
                  ? "w-5 h-5 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center font-bold text-[10px]"
                  : "w-5 h-5 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-[10px]"
              }
            >
              <Calendar className="w-3 h-3" aria-hidden="true" />
            </div>
            <p
              className={
                isLight
                  ? "text-[11px] font-extrabold uppercase tracking-wider text-[#0095CE]"
                  : "text-xs sm:text-[11px] font-black uppercase tracking-wider text-emerald-400"
              }
            >
              3. Stay Preferences
            </p>
          </div>

          <div className={isLight ? "space-y-4" : "grid grid-cols-1 sm:grid-cols-2 gap-3"}>
            <div>
              <label htmlFor={ids.moveDate} className={labelCls}>
                Expected Move-In Date <span className="text-rose-500" aria-hidden="true">*</span>
              </label>
              <input
                id={ids.moveDate}
                type="date"
                required
                value={expectedMoveDate}
                onChange={(e) => setExpectedMoveDate(e.target.value)}
                className={
                  isLight
                    ? "w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-medium text-[#343434] outline-none focus:border-[#00AEEF] focus-visible:ring-2 focus-visible:ring-[#00AEEF]/25 h-10"
                    : "w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/50 h-11 sm:h-9"
                }
              />
            </div>

            <div>
              {/* A group of radios is labelled by a span + role="radiogroup", not a <label> */}
              <span id={ids.roomTypeLabel} className={labelCls}>
                Preferred Room Type
              </span>
              <div
                role="radiogroup"
                aria-labelledby={ids.roomTypeLabel}
                className="space-y-2 mt-1.5"
              >
                {sharingOptions.length > 0 ? (
                  sharingOptions.map((opt) => {
                    const checked = preferredRoomType === opt.label;
                    return (
                      <label
                        key={opt.label}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all ${
                          isLight
                            ? checked
                              ? "border-[#00AEEF] bg-[#F2FBFF] ring-1 ring-[#00AEEF]/30"
                              : "border-slate-200/90 bg-white hover:border-[#CAF1FF] hover:bg-[#F5FBFF]/50"
                            : checked
                              ? "border-emerald-500 bg-emerald-950/40"
                              : "border-stone-800 bg-stone-950 hover:border-stone-700"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <input
                            type="radio"
                            name={`${uid}-preferredRoomType`}
                            checked={checked}
                            onChange={() => {
                              setPreferredRoomType(opt.label);
                              setPreferredRoomSharing(opt.sharing);
                            }}
                            className={`shrink-0 ${isLight ? "accent-[#00AEEF]" : "accent-emerald-500"}`}
                          />
                          <div className="min-w-0">
                            <span
                              className={`text-xs font-bold block truncate ${
                                isLight ? "text-[#343434]" : "text-white"
                              }`}
                            >
                              {opt.sharing || opt.label}
                            </span>
                            <span
                              className={`text-[10px] font-medium block truncate ${
                                isLight ? "text-[#808080]" : "text-stone-400"
                              }`}
                            >
                              {opt.label}
                              {typeof opt.availableBeds === "number" && opt.availableBeds > 0
                                ? ` · ${opt.availableBeds} beds open`
                                : ""}
                            </span>
                          </div>
                        </span>
                        <span
                          className={`text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                            isLight ? "text-[#0095CE]" : "text-emerald-400"
                          }`}
                        >
                          ₹{opt.price.toLocaleString()}
                          <span
                            className={`text-[10px] font-semibold ${
                              isLight ? "text-[#575454]" : "text-stone-400"
                            }`}
                          >
                            /mo
                          </span>
                        </span>
                      </label>
                    );
                  })
                ) : (
                  <div
                    className={
                      isLight
                        ? "flex items-center gap-2 px-3 py-3 rounded-xl border border-dashed border-slate-200 bg-white text-[#575454] text-xs"
                        : "flex items-center gap-2 px-3 py-3 rounded-xl border border-dashed border-stone-800 bg-stone-950 text-stone-400 text-xs"
                    }
                  >
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                    <span>No room sharing options available for this property yet.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className={
                isLight
                  ? "text-xs px-5 py-2.5 border-slate-200 bg-white text-[#575454] hover:bg-[#F7F7F7] hover:text-[#343434] rounded-xl min-h-11 sm:h-9"
                  : "text-xs px-5 py-2.5 border-stone-700 bg-stone-900 text-stone-300 hover:bg-stone-800 hover:text-white rounded-xl min-h-11 sm:h-9"
              }
            >
              Cancel
            </Button>
          )}
          {/* emerald-700 (not 600): white on emerald-600 is only ~3.8:1, below the 4.5:1 AA minimum */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className={
              isLight
                ? "bg-[#00AEEF] hover:bg-[#0095CE] text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded-xl shadow-xs h-10 sm:h-9 cursor-pointer"
                : "bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs uppercase tracking-wider px-6 py-2.5 rounded-xl shadow-lg shadow-emerald-900/40 h-9"
            }
          >
            {isSubmitting ? "Submitting..." : "Submit Registration"}
          </Button>
        </div>
      </form>
    </div>
  );
}