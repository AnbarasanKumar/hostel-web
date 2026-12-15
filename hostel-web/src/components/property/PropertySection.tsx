import type { ReactNode } from "react";

/** White card with a blue eyebrow + heading. Replaces ~8 copies of the same markup. */
export default function PropertySection({
  id, eyebrow, title, right, children, className = "space-y-4",
}: {
  id: string; eyebrow: string; title: string; right?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section aria-labelledby={id} className={`bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-2xs ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block text-[11px] font-extrabold tracking-wider uppercase text-[#00AEEF]">{eyebrow}</span>
          <h2 id={id} className="text-lg font-extrabold text-[#343434] mt-0.5">{title}</h2>
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

/** Pill button used by the branch switcher and the sharing-tier filter. */
export const pillClass = (active: boolean) =>
  `px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
    active
      ? "bg-[#00AEEF] text-white border-[#00AEEF] shadow-2xs"
      : "bg-[#F7F7F7] text-[#575454] border-[#F1F1F1] hover:border-[#CAF1FF] hover:text-[#0095CE]"
  }`;