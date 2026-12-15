import type { Dispatch, SetStateAction } from "react";
import type { Branch, Room } from "@/lib/types";
import type { SearchableOption } from "@/components/eb/ebHelpers";
import { naturalCompare } from "@/components/eb/ebHelpers";
import SearchableSelect from "@/components/eb/EbSearchableSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X, Zap } from "lucide-react";

interface FlatAcRow {
  roomId: number;
  roomNumber: string;
  acPreviousReading: string;
  acCurrentReading: string;
}

interface EBReadingAddDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
  saving: boolean;
  isFlatMode: boolean;
  isRoomMode: boolean;
  canPickBranch: boolean;
  branches: Branch[];
  branchId: string;
  onBranchChange: (value: string) => void;
  flatId: string;
  onFlatChange: (value: string) => void;
  flatOptions: SearchableOption[];
  flatCount: number;
  roomId: string;
  onRoomChange: (value: string) => void;
  roomOptions: SearchableOption[];
  standaloneRoomCount: number;
  roomsInFlat: Room[];
  sharedPrevious: string;
  sharedCurrent: string;
  onSharedCurrentChange: (value: string) => void;
  flatAcRows: FlatAcRow[];
  onFlatAcRowChange: (roomId: number, value: string) => void;
  previousReading: string;
  currentReading: string;
  onCurrentReadingChange: (value: string) => void;
  acPreviousReading: string;
  acCurrentReading: string;
  onAcCurrentReadingChange: (value: string) => void;
  selectedRoom?: Room;
  manualMode: boolean;
  onManualModeChange: (manual: boolean) => void;
  roomManualRates: Record<string, number>;
  onRoomManualRatesChange: Dispatch<SetStateAction<Record<string, number>>>;
  manualRate: number | "";
  onManualRateChange: (rate: number) => void;
}

export default function EBReadingAddDialog({
  open, onOpenChange, onSave, saving, isFlatMode, isRoomMode, canPickBranch,
  branches, branchId, onBranchChange, flatId, onFlatChange, flatOptions, flatCount,
  roomId, onRoomChange, roomOptions, standaloneRoomCount, roomsInFlat,
  sharedPrevious, sharedCurrent, onSharedCurrentChange, flatAcRows, onFlatAcRowChange,
  previousReading, currentReading, onCurrentReadingChange, acPreviousReading,
  acCurrentReading, onAcCurrentReadingChange, selectedRoom, manualMode,
  onManualModeChange, roomManualRates, onRoomManualRatesChange, manualRate,
  onManualRateChange,
}: EBReadingAddDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onOpenAutoFocus={(event) => event.preventDefault()} className="eb-add-mobile-dialog sm:max-w-[760px] rounded-2xl p-0 [&>button]:hidden">
        <div className="eb-add-mobile-scroll relative p-6">
          <DialogClose asChild>
            <button type="button" aria-label="Close" className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700">
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </DialogClose>

          <DialogHeader className="space-y-0">
            <div className="eb-dlg-head">
              <div className="eb-dlg-icon"><Zap className="h-5 w-5" aria-hidden="true" /></div>
              <div>
                <DialogTitle className="eb-dlg-title">Add EB Reading</DialogTitle>
                <DialogDescription className="eb-dlg-sub">
                  {isFlatMode ? "Enter the shared meter reading for a flat." : isRoomMode ? "Enter the meter reading for a room." : "Enter the electricity meter readings for this month."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div>
            <div className="eb-dlg-section">
              <div className="eb-dlg-section-title"><span className="eb-dlg-step">1</span>{isRoomMode ? "Branch" : "Branch & Flat"}</div>
              <div className={isRoomMode ? "grid grid-cols-1 gap-4" : "eb-dlg-grid-2"}>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">Branch</Label>
                  {canPickBranch ? (
                    <Select value={branchId} onValueChange={onBranchChange}>
                      <SelectTrigger aria-label="Branch" className="rounded-lg"><SelectValue placeholder="Select Branch" /></SelectTrigger>
                      <SelectContent>{branches.map((branch) => <SelectItem key={branch.id} value={String(branch.id)}>{branch.unitName}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <div className="flex items-center px-3 py-2 rounded-lg border bg-muted text-sm font-medium text-muted-foreground h-9">
                      <span className="text-foreground font-semibold">{branches.find((branch) => Number(branch.id) === Number(branchId))?.unitName ?? "Unit"}</span>
                    </div>
                  )}
                </div>
                <div className={isRoomMode ? "hidden" : "space-y-1.5"}>
                  <Label className="text-xs font-medium text-muted-foreground">Flat</Label>
                  <SearchableSelect ariaLabel="Flat" noun="flat" value={flatId === "all" ? "" : flatId} onChange={(value) => onFlatChange(value || "all")} options={flatOptions} disabled={canPickBranch && !branchId} placeholder={canPickBranch && !branchId ? "Select branch first" : "Select Flat"} searchPlaceholder="Search flat..." emptyText={flatCount === 0 ? "No flat available" : "No flat found"} />
                </div>
              </div>
            </div>

            <div className="eb-dlg-section">
              <div className="eb-dlg-section-title"><span className="eb-dlg-step">2</span>Meter reading</div>
              {flatId && flatId !== "all" ? (
                <div className="eb-dlg-meter-stack">
                  <div className="eb-dlg-meter">
                    <div className="eb-flat-room-title">Shared Flat Meter{roomsInFlat.length > 0 && <span className="font-normal text-muted-foreground">{" "}— applies to {roomsInFlat.map((room) => room.roomNumber).join(", ")}</span>}</div>
                    <div className="eb-dlg-grid-2">
                      <div className="space-y-1.5"><Label htmlFor="eb-flat-prev" className="text-xs font-medium text-muted-foreground">Previous</Label><Input id="eb-flat-prev" className="rounded-lg bg-white" value={sharedPrevious} readOnly /></div>
                      <div className="space-y-1.5"><Label htmlFor="eb-flat-curr" className="text-xs font-medium text-muted-foreground">Current</Label><Input id="eb-flat-curr" className="rounded-lg bg-white" inputMode="decimal" placeholder="Enter current reading" value={sharedCurrent} onChange={(event) => onSharedCurrentChange(event.target.value)} /></div>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-2">This flat has one shared EB meter, so this reading is saved for every room in the flat.</p>
                  </div>
                  {[...flatAcRows].sort((a, b) => naturalCompare(a.roomNumber, b.roomNumber)).map((row) => (
                    <div key={row.roomId} className="eb-dlg-meter">
                      <div className="eb-flat-room-title">Room {row.roomNumber} — AC Meter</div>
                      <div className="eb-dlg-grid-2">
                        <div className="space-y-1.5"><Label htmlFor={`eb-ac-prev-${row.roomId}`} className="text-xs font-medium text-muted-foreground">AC Previous</Label><Input id={`eb-ac-prev-${row.roomId}`} className="rounded-lg bg-white" value={row.acPreviousReading} readOnly /></div>
                        <div className="space-y-1.5"><Label htmlFor={`eb-ac-curr-${row.roomId}`} className="text-xs font-medium text-muted-foreground">AC Current</Label><Input id={`eb-ac-curr-${row.roomId}`} className="rounded-lg bg-white" inputMode="decimal" placeholder="Enter AC current reading" value={row.acCurrentReading} onChange={(event) => onFlatAcRowChange(row.roomId, event.target.value)} /></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : isFlatMode ? (
                <div className="eb-dlg-empty">Select a flat above to enter its shared meter reading.</div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Room</Label>
                    <SearchableSelect ariaLabel="Room" noun="room" value={roomId} onChange={onRoomChange} options={roomOptions} disabled={canPickBranch && !branchId} placeholder={canPickBranch && !branchId ? "Select branch first" : "Select room"} searchPlaceholder="Search room..." emptyText={standaloneRoomCount === 0 ? "No standalone rooms in this branch — select a flat above instead" : "No room found"} />
                  </div>
                  <div className="eb-dlg-grid-2" style={{ marginTop: 14 }}>
                    <div className="space-y-1.5"><Label htmlFor="eb-room-prev" className="text-xs font-medium text-muted-foreground">Previous</Label><Input id="eb-room-prev" className="rounded-lg" placeholder="Previous" value={previousReading} readOnly /></div>
                    <div className="space-y-1.5"><Label htmlFor="eb-room-curr" className="text-xs font-medium text-muted-foreground">Current</Label><Input id="eb-room-curr" className="rounded-lg" inputMode="decimal" placeholder="Current" value={currentReading} onChange={(event) => onCurrentReadingChange(event.target.value)} /></div>
                  </div>
                  {!isRoomMode && selectedRoom?.hostelType === "AC" && (
                    <div className="eb-dlg-grid-2" style={{ marginTop: 14 }}>
                      <div className="space-y-1.5"><Label htmlFor="eb-room-ac-prev" className="text-xs font-medium text-muted-foreground">AC Previous</Label><Input id="eb-room-ac-prev" className="rounded-lg" type="number" placeholder="Previous" value={acPreviousReading} readOnly /></div>
                      <div className="space-y-1.5"><Label htmlFor="eb-room-ac-curr" className="text-xs font-medium text-muted-foreground">AC Current</Label><Input id="eb-room-ac-curr" className="rounded-lg" type="number" placeholder="Current" value={acCurrentReading} onChange={(event) => onAcCurrentReadingChange(event.target.value)} /></div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="eb-dlg-section">
              <div className="eb-dlg-section-title"><span className="eb-dlg-step">3</span>Unit rate</div>
              <div className="eb-dlg-seg" role="group" aria-label="Rate mode">
                <button type="button" aria-pressed={!manualMode} onClick={() => onManualModeChange(false)}>Automatic</button>
                <button type="button" aria-pressed={manualMode} onClick={() => onManualModeChange(true)}>Manual</button>
              </div>
              {manualMode && (
                <div className="space-y-2 mt-3">
                  <Label htmlFor="eb-unit-rate" className="text-xs font-medium text-muted-foreground">Unit Rate (₹)</Label>
                  {(!flatId || flatId === "all") ? (
                    <Input id="eb-unit-rate" className="rounded-lg" type="number" value={roomManualRates[roomId] ?? ""} onChange={(event) => onRoomManualRatesChange((previous) => ({ ...previous, [roomId]: Number(event.target.value) }))} placeholder="Enter rate for this room" />
                  ) : (
                    <Input id="eb-unit-rate" className="rounded-lg" type="number" value={manualRate} onChange={(event) => onManualRateChange(Number(event.target.value))} placeholder="Enter unit rate for this flat's shared meter" />
                  )}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="mt-4">
            <DialogClose asChild><Button variant="outline" className="rounded-lg">Cancel</Button></DialogClose>
            <Button className="rounded-lg bg-[#5200FF] text-white hover:bg-[#4200cc]" onClick={onSave} disabled={saving}>{saving ? "Saving..." : "Save Reading"}</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
