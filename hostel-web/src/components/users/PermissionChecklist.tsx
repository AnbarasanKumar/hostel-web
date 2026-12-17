import type { PermissionCatalogItem } from "@/lib/types";
import { Building2, FileText, IndianRupee, Loader2, Settings, Users, Zap, type LucideIcon } from "lucide-react";

const MODULE_META: Record<string, { icon: LucideIcon; color: string; bg: string; order: number }> = {
  Property: { icon: Building2, color: "#3b82f6", bg: "#eff6ff", order: 0 },
  People: { icon: Users, color: "#f97316", bg: "#ffedd5", order: 1 },
  Finance: { icon: IndianRupee, color: "#22c55e", bg: "#dcfce7", order: 2 },
  Operations: { icon: Zap, color: "#eab308", bg: "#fef9c3", order: 3 },
  Reporting: { icon: FileText, color: "#a855f7", bg: "#f3e8ff", order: 4 },
};
const DEFAULT_MODULE_META = { icon: Settings, color: "#64748b", bg: "#f1f5f9", order: 99 };

export const getPermissionModuleOrder = (moduleName: string) => MODULE_META[moduleName]?.order ?? 99;

interface PermissionChecklistProps {
  grouped: [string, PermissionCatalogItem[]][];
  isLoading: boolean;
  selected: Set<string>;
  onToggle: (name: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
}

export default function PermissionChecklist({ grouped, isLoading, selected, onToggle, onSelectAll, onClearAll }: PermissionChecklistProps) {
  return (    <div className="bg-slate-50/50 rounded-2xl border border-slate-100 p-4 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100/80">
        <div>
          <h4 className="text-sm font-bold text-slate-800 tracking-tight">Access Permissions</h4>
          <p className="text-[11px] text-slate-600 mt-0.5 font-medium">Configure module access capabilities</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="px-3 py-1.5 text-[11px] font-semibold text-[#5200FF] bg-[#5200FF]/10 hover:bg-[#5200FF]/20 rounded-lg transition-colors" onClick={onSelectAll} disabled={isLoading}>
            Select All
          </button>
          <button type="button" className="px-3 py-1.5 text-[11px] font-semibold text-slate-600 bg-slate-200/60 hover:bg-slate-300/60 rounded-lg transition-colors" onClick={onClearAll} disabled={isLoading}>
            Clear
          </button>
        </div>
      </div>

      {isLoading ? (
        <div role="status" className="flex flex-col items-center justify-center gap-3 py-8 text-slate-600">
          <Loader2 className="h-6 w-6 animate-spin text-[#5200FF]/40" aria-hidden="true" />
          <span className="text-xs font-medium">Loading modules...</span>
        </div>
      ) : grouped.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-slate-600">
          <Settings className="h-8 w-8 mb-2 opacity-20" aria-hidden="true" />
          <span className="text-xs font-medium">No permissions available.</span>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([moduleName, items]) => {
            const meta = MODULE_META[moduleName] || DEFAULT_MODULE_META;
            const Icon = meta.icon;

            return (
              <div key={moduleName} className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm shadow-slate-100/50 transition-all hover:shadow-md hover:border-slate-200/60">
                <div className="flex items-center gap-3 px-4 py-3 bg-slate-50/40 border-b border-slate-50">
                  <div className="flex items-center justify-center h-8 w-8 rounded-lg" style={{ backgroundColor: meta.bg, color: meta.color }} aria-hidden="true">
                    <Icon className="h-4 w-4 shrink-0" />
                  </div>
                  <span className="text-[13px] font-bold text-slate-800">{moduleName}</span>
                </div>

                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {items.map(item => {
                    const isSelected = selected.has(item.name);
                    return (
                      <label
                        key={item.name}
                        className={`group flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[#5200FF]/5 border-[#5200FF]/30 ring-1 ring-[#5200FF]/10'
                            : 'bg-transparent border-transparent hover:bg-slate-50'
                        }`}
                      >
                        <span className={`text-[12px] font-medium transition-colors ${isSelected ? 'text-[#5200FF]' : 'text-slate-600 group-hover:text-slate-900'}`}>
                          {item.label}
                        </span>

                        <div className={`relative flex items-center justify-center w-[18px] h-[18px] rounded transition-all ${
                          isSelected
                            ? 'bg-[#5200FF]'
                            : 'bg-white border border-slate-300 group-hover:border-slate-400'
                        }`}>
                          {isSelected && (
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5} aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggle(item.name)}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}