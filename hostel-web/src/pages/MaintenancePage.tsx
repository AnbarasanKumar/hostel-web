import { useState, useEffect } from "react";
import {
  Search, Plus, Eye, RefreshCw, CheckCircle2, Clock, Hourglass, Users, 
  Trash2, ChevronLeft, ChevronRight, X, ChevronDown, ChevronUp, User, Building, Check
} from "lucide-react";

import { fetchBranches } from "@/lib/store";
import { Branch } from "@/lib/types";

// --- Mock Types ---
export interface MaintenanceStats {
  totalRooms: number;
  completed: number;
  pending: number;
  inProgress: number;
  cleaners: number;
}
export interface Cleaner {
  id: number;
  name: string;
  phone: string;
  assigned: number;
  active: boolean;
}
export interface CleaningSchedule {
  id: number;
  time: string;
  floor: string;
  rooms: string;
  cleaner: string;
  status: string;
}
export interface MaintenanceTask {
  id: string;
  bed: string;
  floor: string;
  type: string;
  tenant: string;
  cleaner: string;
  status: string;
  date: string;
  time: string;
}

// --- Mock API ---
const getMaintenanceStats = async (): Promise<MaintenanceStats> => ({
  totalRooms: 120, completed: 85, pending: 20, inProgress: 15, cleaners: 12
});
const getCleaners = async (): Promise<Cleaner[]> => [
  { id: 1, name: "Ramesh Kumar", phone: "9876543210", assigned: 15, active: true },
  { id: 2, name: "Selvi M", phone: "9876543211", assigned: 12, active: true }
];
const getCleaningSchedule = async (): Promise<CleaningSchedule[]> => [
  { id: 1, time: "09:00 AM", floor: "1st Floor", rooms: "101-110", cleaner: "Ramesh Kumar", status: "In Progress" },
  { id: 2, time: "10:00 AM", floor: "2nd Floor", rooms: "201-210", cleaner: "Selvi M", status: "Pending" }
];
const getMaintenanceTasks = async (): Promise<MaintenanceTask[]> => [
  { id: "101", bed: "A", floor: "1st Floor", type: "AC", tenant: "Rahul", cleaner: "Ramesh Kumar", status: "Completed", date: "20 May 2025", time: "10:30 AM" },
  { id: "102", bed: "B", floor: "1st Floor", type: "Non-AC", tenant: "Karan", cleaner: "Ramesh Kumar", status: "In Progress", date: "-", time: "-" }
];
const getBranches = async (page: number, size: number) => fetchBranches(page, size);
const createCleaner = async (data: any): Promise<Cleaner> => ({
  id: Math.random(),
  name: data.name,
  phone: data.phone,
  assigned: 0,
  active: data.active
});

// Helper components
const StatusBadge = ({ status }: { status: string }) => {
  if (status === "Completed") return <span className="inline-flex px-2 py-0.5 text-[11px] font-medium bg-emerald-50 text-emerald-600 rounded">Completed</span>;
  if (status === "In Progress") return <span className="inline-flex px-2 py-0.5 text-[11px] font-medium bg-rose-50 text-rose-600 rounded">In Progress</span>;
  return <span className="inline-flex px-2 py-0.5 text-[11px] font-medium bg-orange-50 text-orange-600 rounded">Pending</span>;
};

const Avatar = ({ name }: { name: string }) => {
  const initial = name.charAt(0).toUpperCase();
  const colors = ["bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700", "bg-pink-100 text-pink-700", "bg-amber-100 text-amber-700", "bg-emerald-100 text-emerald-700"];
  const color = colors[name.charCodeAt(0) % colors.length];
  
  return (
    <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold ${color}`}>
      {initial}
    </div>
  );
};

export default function MaintenancePage() {
  const [search, setSearch] = useState("");
  
  const [stats, setStats] = useState<MaintenanceStats | null>(null);
  const [cleaners, setCleaners] = useState<Cleaner[]>([]);
  const [schedules, setSchedules] = useState<CleaningSchedule[]>([]);
  const [roomData, setRoomData] = useState<MaintenanceTask[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Cleaner Modal State
  const [isAddCleanerOpen, setIsAddCleanerOpen] = useState(false);
  const [newCleanerName, setNewCleanerName] = useState("");
  const [newCleanerPhone, setNewCleanerPhone] = useState("");
  const [newCleanerBranch, setNewCleanerBranch] = useState("");
  const [newCleanerActive, setNewCleanerActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [statsData, cleanersData, schedulesData, tasksData, branchesData] = await Promise.all([
          getMaintenanceStats(),
          getCleaners(),
          getCleaningSchedule(),
          getMaintenanceTasks(),
          getBranches(0, 100)
        ]);
        setStats(statsData);
        setCleaners(cleanersData);
        setSchedules(schedulesData);
        setRoomData(tasksData);
        setBranches(branchesData.content);
      } catch (err) {
        console.error("Failed to fetch maintenance data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleAddCleaner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newCleaner = await createCleaner({
        name: newCleanerName,
        phone: newCleanerPhone,
        branchId: Number(newCleanerBranch),
        active: newCleanerActive
      });
      setCleaners((prev) => [newCleaner, ...prev]);
      setIsAddCleanerOpen(false);
      setNewCleanerName("");
      setNewCleanerPhone("");
      setNewCleanerBranch("");
      setNewCleanerActive(true);
    } catch (err) {
      console.error("Failed to create cleaner", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 text-sm">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" /> Loading data...
      </div>
    );
  }

  // Derive stats array for UI
  const statsArray = stats ? [
    { label: "Total Rooms", value: stats.totalRooms, sub: "All Rooms", icon: Building, color: "text-indigo-600", bg: "bg-indigo-50", ring: "ring-indigo-100" },
    { label: "Completed", value: stats.completed, sub: `${((stats.completed / (stats.totalRooms || 1)) * 100).toFixed(1)}%`, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50", ring: "ring-emerald-100" },
    { label: "Pending", value: stats.pending, sub: `${((stats.pending / (stats.totalRooms || 1)) * 100).toFixed(1)}%`, icon: Clock, color: "text-orange-600", bg: "bg-orange-50", ring: "ring-orange-100" },
    { label: "In Progress", value: stats.inProgress, sub: `${((stats.inProgress / (stats.totalRooms || 1)) * 100).toFixed(1)}%`, icon: Hourglass, color: "text-rose-600", bg: "bg-rose-50", ring: "ring-rose-100" },
    { label: "Cleaners", value: stats.cleaners, sub: "Active Cleaners", icon: Users, color: "text-blue-600", bg: "bg-blue-50", ring: "ring-blue-100" },
  ] : [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      
      {/* Date Picker Header Simulation */}
      {/* <div className="flex justify-end mb-2">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 shadow-sm text-sm font-medium text-gray-700">
          <Clock className="h-4 w-4 text-gray-400" />
          <span>20 May 2025</span>
          <ChevronDown className="h-4 w-4 text-gray-400 ml-2" />
        </div>
      </div> */}

      {/* TOP STATS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {statsArray.map((stat, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between hover:shadow-[0_4px_12px_rgba(16,24,40,0.06)] transition-all">
            <div className="flex items-start justify-between">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center ring-1 ${stat.bg} ${stat.color} ${stat.ring}`}>
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{stat.label}</p>
              <div className="flex items-end gap-2 mt-1">
                <p className="text-2xl font-bold text-gray-900 tabular-nums leading-none">{stat.value}</p>
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5 font-medium">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CLEANERS LIST */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">Cleaners</h2>
            <button onClick={() => setIsAddCleanerOpen(true)} className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors">
              <Plus className="h-3.5 w-3.5" />
              Add Cleaner
            </button>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm whitespace-normal break-words">
              <thead className="bg-gray-50/50 text-[10px] uppercase font-semibold text-gray-400">
                <tr>
                  <th className="px-5 py-3">Cleaner</th>
                  <th className="px-4 py-3">Phone Number</th>
                  <th className="px-4 py-3">Assigned Rooms</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {cleaners.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 flex items-center gap-2">
                      <Avatar name={c.name} />
                      <span className="font-medium text-gray-800 text-[13px]">{c.name}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-[12px]">{c.phone}</td>
                    <td className="px-4 py-3 text-blue-600 font-medium text-[12px]">{c.assigned}</td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-medium text-emerald-600">Active</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 transition-colors p-1.5 border border-blue-200 rounded-md bg-white shadow-sm">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
            <span className="text-[11px] text-gray-500 font-medium">Total Cleaners: {cleaners.length}</span>
            <button className="text-[12px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md transition-colors border border-blue-100">View All</button>
          </div>
        </div>

        {/* TODAY'S SCHEDULE */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">Today's Cleaning Schedule</h2>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm whitespace-normal break-words">
              <thead className="bg-gray-50/50 text-[10px] uppercase font-semibold text-gray-400">
                <tr>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-4 py-3">Floor</th>
                  <th className="px-4 py-3">Rooms</th>
                  <th className="px-4 py-3">Cleaner</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {schedules.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 font-medium text-gray-800 text-[13px]">{s.time}</td>
                    <td className="px-4 py-3 text-gray-500 text-[12px]">{s.floor}</td>
                    <td className="px-4 py-3 text-blue-600 font-medium text-[12px]">{s.rooms}</td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      <Avatar name={s.cleaner} />
                      <span className="font-medium text-gray-800 text-[13px]">{s.cleaner}</span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100 flex justify-center">
            <button className="text-[12px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 flex items-center gap-1.5 w-full justify-center py-2 rounded-lg border border-blue-200 transition-colors shadow-sm">
              <Eye className="h-4 w-4" />
              View Full Schedule
            </button>
          </div>
        </div>
      </div>

      {/* FILTER & MAIN TABLE */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        
        {/* Filters */}
        <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search room / bed..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            />
          </div>
          <div className="relative">
            <select className="appearance-none bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 min-w-[140px]">
              <option>All Floors</option>
              <option>1st Floor</option>
              <option>2nd Floor</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select className="appearance-none bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 min-w-[140px]">
              <option>All Status</option>
              <option>Completed</option>
              <option>Pending</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select className="appearance-none bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 min-w-[140px]">
              <option>All Cleaners</option>
              <option>Ramesh</option>
              <option>Selvi</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          </div>
          <button className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors shadow-sm">
            <RefreshCw className="h-4 w-4" />
            Clear Filters
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-hidden w-full">
          <table className="w-full text-left text-sm whitespace-normal break-words table-fixed">
            <thead className="bg-gray-50/50 text-[10px] uppercase font-semibold text-gray-400 border-b border-gray-100">
              <tr>
                <th className="px-5 py-3">Room No.</th>
                <th className="px-4 py-3">Floor</th>
                <th className="px-4 py-3">Room Type</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Cleaner</th>
                <th className="px-4 py-3">Cleaning Status</th>
                <th className="px-4 py-3">Completed On (Date)</th>
                <th className="px-4 py-3">Completed On (Time)</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {roomData.map((r, i) => (
                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3 font-semibold text-gray-900 text-[13px]">{r.id} <span className="text-gray-500 font-normal ml-1">- {r.bed}</span></td>
                  <td className="px-4 py-3 text-gray-500 text-[12px]">{r.floor}</td>
                  <td className="px-4 py-3 text-gray-500 text-[12px]">{r.type}</td>
                  <td className="px-4 py-3 font-medium text-gray-700 text-[12px]">{r.tenant}</td>
                  <td className="px-4 py-3 font-medium text-gray-700 text-[12px]">{r.cleaner}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-gray-500 text-[12px]">{r.date}</td>
                  <td className="px-4 py-3 text-gray-500 text-[12px]">{r.time}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button className="text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors p-1.5 border border-gray-200 hover:border-blue-200 rounded-md bg-white shadow-sm" title="View details">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button className="text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors p-1.5 border border-gray-200 hover:border-blue-200 rounded-md bg-white shadow-sm" title="Update status">
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination & Footer */}
        <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between bg-white rounded-b-2xl">
          <span className="text-[12px] text-gray-500">Showing 1 to 8 of 120 rooms</span>
          <div className="flex items-center gap-1">
            <button className="h-8 px-2 flex items-center justify-center gap-1 rounded border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium">
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <button className="h-8 w-8 flex items-center justify-center rounded bg-blue-600 text-white font-medium text-sm transition-colors">1</button>
            <button className="h-8 w-8 flex items-center justify-center rounded border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-sm transition-colors">2</button>
            <button className="h-8 w-8 flex items-center justify-center rounded border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-sm transition-colors">3</button>
            <span className="px-1 text-gray-400">...</span>
            <button className="h-8 w-8 flex items-center justify-center rounded border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-sm transition-colors">15</button>
            <button className="h-8 px-2 flex items-center justify-center gap-1 rounded border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium">
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Bottom Info Banner */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-blue-600 text-[12px]">
        <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Cleaning status is updated by the assigned cleaner. Please ensure rooms are inspected after cleaning.</span>
      </div>

      {/* ADD CLEANER MODAL */}
      {isAddCleanerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Add New Cleaner</h3>
              <button 
                onClick={() => setIsAddCleanerOpen(false)}
                className="text-gray-400 hover:bg-gray-100 hover:text-gray-600 p-1.5 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddCleaner} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                <input 
                  type="text" 
                  required
                  value={newCleanerName}
                  onChange={e => setNewCleanerName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  placeholder="e.g. Ramesh Kumar"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
                <input 
                  type="tel" 
                  required
                  value={newCleanerPhone}
                  onChange={e => setNewCleanerPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  placeholder="e.g. 9876543210"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Branch</label>
                <select
                  required
                  value={newCleanerBranch}
                  onChange={e => setNewCleanerBranch(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white"
                >
                  <option value="" disabled>Select a branch</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.unitName || b.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button 
                  type="button"
                  role="switch"
                  aria-checked={newCleanerActive}
                  onClick={() => setNewCleanerActive(!newCleanerActive)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${newCleanerActive ? 'bg-blue-600' : 'bg-gray-200'}`}
                >
                  <span aria-hidden="true" className={`pointer-events-none absolute left-0.5 inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${newCleanerActive ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
                <span className="text-sm font-medium text-gray-700">Active (Available for cleaning)</span>
              </div>

              <div className="pt-6 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsAddCleanerOpen(false)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Check className="h-4 w-4 mr-1.5" />
                  )}
                  {submitting ? 'Saving...' : 'Save Cleaner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}