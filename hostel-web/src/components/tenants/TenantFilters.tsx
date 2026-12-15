import { RefreshCw, Search } from "lucide-react";
import type { Branch, Room } from "@/lib/types";
import { getBranchDisplayName, getBranchRawId } from "@/components/tenants/tenantHelpers";
import RoomFilterDropdown from "@/components/tenants/TenantRoomFilterDropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface TenantFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  branches: Branch[];
  selectedBranch: string;
  onBranchChange: (value: string) => void;
  branchLocked: boolean;
  rooms: Room[];
  selectedRoom: string;
  onRoomChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  selectedSort: string;
  onSortChange: (value: string) => void;
  onClear: () => void;
}

export default function TenantFilters({
  search, onSearchChange, branches, selectedBranch, onBranchChange, branchLocked,
  rooms, selectedRoom, onRoomChange, selectedStatus, onStatusChange,
  selectedSort, onSortChange, onClear,
}: TenantFiltersProps) {
  return (
    <div className="tn-filters-row">
      <div className="tn-search-main">
        <Search size={16} color="#64748b" className="shrink-0" aria-hidden="true" />
        <input
          type="text"
          aria-label="Search tenants or phone number"
          placeholder="Search tenants or Phone number..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <Select value={selectedBranch} onValueChange={onBranchChange} disabled={branchLocked}>
        <SelectTrigger aria-label="Filter by branch" className="w-full min-w-0 sm:w-[140px] sm:shrink-0 h-[38px] bg-white border border-slate-200 rounded-lg"><SelectValue placeholder="All Branches" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Branches</SelectItem>
          {branches.map((branch) => (
            <SelectItem key={getBranchRawId(branch)} value={String(getBranchRawId(branch))}>{getBranchDisplayName(branch)}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <RoomFilterDropdown value={selectedRoom} onChange={onRoomChange} options={rooms} />

      <Select value={selectedStatus} onValueChange={onStatusChange}>
        <SelectTrigger aria-label="Filter by status" className="w-full min-w-0 sm:w-[140px] sm:shrink-0 h-[38px] bg-white border border-slate-200 rounded-lg"><SelectValue placeholder="All Status" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="Active">Active</SelectItem>
          <SelectItem value="Checked_Out">Checked Out</SelectItem>
          <SelectItem value="Absconded">Absconded</SelectItem>
        </SelectContent>
      </Select>

      <Select value={selectedSort} onValueChange={onSortChange}>
        <SelectTrigger aria-label="Sort order" className="w-full min-w-0 sm:w-[140px] sm:shrink-0 h-[38px] bg-white border border-slate-200 rounded-lg"><SelectValue placeholder="Sort" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="room">Room Wise</SelectItem>
          <SelectItem value="nameAsc">Name A–Z</SelectItem>
          <SelectItem value="nameDesc">Name Z–A</SelectItem>
        </SelectContent>
      </Select>

      <button className="tn-clear-btn" onClick={onClear}>
        <RefreshCw size={14} className="shrink-0" aria-hidden="true" /> Clear Filters
      </button>
    </div>
  );
}
