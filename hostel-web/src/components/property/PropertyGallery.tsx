import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DEFAULT_HOSTEL_IMAGE } from "@/lib/publicHostels";

const useFallback = (e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.src = DEFAULT_HOSTEL_IMAGE; };

/** Render with key={hostelId} so the active photo resets when the hostel changes. */
export default function PropertyGallery({ images, name }: { images: string[]; name: string }) {
  const list = images.length ? images : [DEFAULT_HOSTEL_IMAGE];
  const [active, setActive] = useState(0);
  const i = active % list.length;
  const step = (d: number) => setActive((n) => (n + d + list.length) % list.length);
  const multi = list.length > 1;

  return (
    <div className="bg-white rounded-2xl border border-[#F1F1F1] p-3 sm:p-4 shadow-2xs">
      <div className="relative h-64 sm:h-[400px] rounded-xl overflow-hidden bg-[#343434] group">
        <img
          src={list[i]}
          alt={`${name} photo ${i + 1} of ${list.length}`}
          onClick={multi ? () => step(1) : undefined}
          onError={useFallback}
          className={`w-full h-full object-cover ${multi ? "cursor-pointer" : ""}`}
        />
        {multi && (
          <>
            {([["Previous photo", -1, "left-3", ChevronLeft], ["Next photo", 1, "right-3", ChevronRight]] as const).map(
              ([label, d, side, Icon]) => (
                <button key={label} type="button" onClick={() => step(d)} aria-label={label}
                  className={`absolute ${side} top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-[#00AEEF] text-[#343434] hover:text-white shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer`}>
                  <Icon className="w-4 h-4" />
                </button>
              )
            )}
            <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-bold">
              {i + 1} / {list.length}
            </span>
          </>
        )}
      </div>

      {multi && (
        <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
          {list.map((img, idx) => (
            <button key={idx} type="button" onClick={() => setActive(idx)}
              aria-label={`Show photo ${idx + 1} of ${list.length}`} aria-current={idx === i}
              className={`w-20 h-14 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                idx === i ? "border-[#00AEEF] shadow-xs" : "border-transparent opacity-65 hover:opacity-100"
              }`}>
              <img src={img} alt="" className="w-full h-full object-cover" onError={useFallback} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}