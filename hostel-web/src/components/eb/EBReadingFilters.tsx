import { RefreshCw } from "lucide-react";
import type { Branch, Flat, Room } from "@/lib/types";
import { naturalCompare } from "@/components/eb/ebHelpers";
import RoomFilterDropdown from "@/components/eb/EbRoomFilterDropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface MonthYearOption {
  value: string;
  label: string;
}

interface EBReadingFiltersProps {
  hasAccess: boolean;
  canPickBranch: boolean;
  branches: Branch[];
  selectedBranch: string;
  onBranchChange: (value: string) => void;
  isRoomMode: boolean;
  flats: Flat[];
  selectedFlatId: string;
  onFlatChange: (value: string) => void;
  selectedRoomId: string;
  onRoomChange: (value: string) => void;
  rooms: Room[];
  selectedMonth: number;
  selectedYear: number;
  monthYearOptions: MonthYearOption[];
  onMonthYearChange: (month: number, year: number) => void;
  onClear: () => void;
}

export default function EBReadingFilters({
  hasAccess, canPickBranch, branches, selectedBranch, onBranchChange,
  isRoomMode, flats, selectedFlatId, onFlatChange, selectedRoomId,
  onRoomChange, rooms, selectedMonth, selectedYear, monthYearOptions,
  onMonthYearChange, onClear,
}: EBReadingFiltersProps) {
  return (
    <div className="eb-filters flex flex-wrap items-center gap-3 p-4 border-b border-[#f1f5f9] bg-[#fafafa]">
      <div className="flex bg-white border border-[#e2e8f0] rounded-md overflow-hidden h-9 w-[180px]">
        <Select value={selectedBranch} onValueChange={onBranchChange} disabled={!hasAccess || !canPickBranch}>
          <SelectTrigger aria-label="Filter by branch" className="border-0 shadow-none focus:ring-0 text-sm h-full w-full"><SelectValue placeholder="All Branches" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Branches</SelectItem>
            {branches.map((branch) => <SelectItem key={branch.id} value={String(branch.id)}>{branch.unitName}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className={`${isRoomMode ? "hidden" : "flex"} bg-white border border-[#e2e8f0] rounded-md overflow-hidden h-9 w-[160px]`}>
        <Select value={selectedFlatId} onValueChange={onFlatChange}>
          <SelectTrigger aria-label="Filter by flat" className="border-0 shadow-none focus:ring-0 text-sm h-full w-full"><SelectValue placeholder="All Flats" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Flats</SelectItem>
            {[...flats].sort((a, b) => naturalCompare(a.flatNumber, b.flatNumber)).map((flat) => <SelectItem key={flat.id} value={String(flat.id)}>{flat.flatNumber}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <RoomFilterDropdown value={selectedRoomId} onChange={onRoomChange} options={rooms} />

      <div className="flex bg-white border border-[#e2e8f0] rounded-md overflow-hidden h-9 w-[160px]">
        <Select value={`${selectedYear}-${selectedMonth}`} onValueChange={(value) => {
          const [year, month] = value.split("-").map(Number);
          onMonthYearChange(month, year);
        }}>
          <SelectTrigger aria-label="Filter by month and year" className="border-0 shadow-none focus:ring-0 text-sm h-full w-full"><SelectValue placeholder="Select month" /></SelectTrigger>
          <SelectContent>{monthYearOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <button type="button" className="flex items-center gap-1.5 text-sm text-[#475569] font-medium hover:text-[#0f172a]" onClick={onClear}>
        <RefreshCw size={14} aria-hidden="true" /> Clear
      </button>
    </div>
  );
}
