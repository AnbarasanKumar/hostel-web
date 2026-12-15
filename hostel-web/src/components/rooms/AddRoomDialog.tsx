import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, RefreshCw } from "lucide-react";
import type { HostelType } from "@/lib/types";
import { BedCountPicker, Field, RoomEntryRow, EMPTY_FLAT_ASSIGNMENT, FlatAssignmentField } from "@/components/rooms/RoomFormFields";

export default function AddRoomDialog(props: Record<string, any>) {
  const { isAdmin, addOpen, setAddOpen, resetAddForm, isFlatMode, flatAssign, branches, branchesLoading, unitId, setUnitId, setFlatAssign, loadBranches, isWarden, wardenBranchName, isRoomMode, effectiveUnitId, flatsByBranch, handleRenameFlat, handleDeleteFlat, roomNumber, setRoomNumber, hostelType, setHostelType, totalBeds, setTotalBeds, rentPerBed, setRentPerBed, flatRoomEntries, addFlatLabel, updateRoomEntry, removeRoomEntry, addRoomEntry, handleAdd } = props;
  return (
    <>
                {isAdmin && (
                  <Dialog open={addOpen} onOpenChange={(v) => { setAddOpen(v); if (!v) resetAddForm(); }}>
                    <DialogTrigger asChild>
                      <button type="button" className="rm-btn-primary"><Plus size={16} aria-hidden="true" /> {isFlatMode ? "Add Flat" : "Add Room"}</button>
                    </DialogTrigger>
                    <DialogContent className="rounded-2xl overflow-hidden rm-dialog-landscape rm-dialog-compact mobile-form-dialog">
                      <DialogHeader>
                        <DialogTitle>{isFlatMode ? "Add Flat" : flatAssign.mode === "flat" ? "Add Rooms under a Flat" : "Add Room"}</DialogTitle>
                        <DialogDescription>
                          {isFlatMode
                            ? "Create a flat (or pick an existing one) and add the rooms and beds inside it."
                            : flatAssign.mode === "flat"
                              ? "Create one or more rooms together under the same flat/floor."
                              : "Create a new room and map it to a branch."}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="rm-dialog-grid max-h-[65vh] overflow-y-auto pr-1">
                        <div className="rm-span-3">
                          {isWarden ? (
                            <Field label="Branch">
                              <Input aria-label="Branch" value={wardenBranchName} disabled className="bg-slate-50 rounded-lg" />
                            </Field>
                          ) : (
                            <Field label="Branch" required>
                              <div className="space-y-1">
                                <Select
                                  key={branches.length}
                                  value={unitId}
                                  onValueChange={(v) => { setUnitId(v); setFlatAssign(EMPTY_FLAT_ASSIGNMENT); }}
                                >
                                  <SelectTrigger className="rounded-lg" aria-label="Branch">
                                    <SelectValue placeholder={branchesLoading ? "Loading branches..." : "Select Branch"} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {branchesLoading ? (
                                      <div className="p-2 text-xs text-muted-foreground text-center">Loading branchesâ€¦</div>
                                    ) : branches.length > 0 ? (
                                      branches
                                        .filter(b => b && b.id != null)
                                        .map(b => (
                                          <SelectItem key={String(b.id)} value={String(b.id)}>
                                            {b.unitName || `Branch ${b.id}`}
                                          </SelectItem>
                                        ))
                                    ) : (
                                      <div className="p-2 text-xs text-muted-foreground text-center">
                                        No branches found
                                      </div>
                                    )}
                                  </SelectContent>
                                </Select>
                                {!branchesLoading && branches.length === 0 && (
                                  <button
                                    type="button"
                                    onClick={() => loadBranches()}
                                    className="text-[11px] font-medium text-[#5200FF] hover:underline flex items-center gap-1"
                                  >
                                    <RefreshCw size={11} aria-hidden="true" /> Retry loading branches
                                  </button>
                                )}
                              </div>
                            </Field>
                          )}
                        </div>
                        {!isRoomMode && (
                          <div className="rm-span-3">
                            <FlatAssignmentField
                              unitId={effectiveUnitId}
                              flatsForBranch={flatsByBranch}
                              value={flatAssign}
                              onChange={setFlatAssign}
                              allowDirect={!isFlatMode}
                              onRenameFlat={handleRenameFlat}
                              onDeleteFlat={handleDeleteFlat}
                            />
                          </div>
                        )}

                        {flatAssign.mode === "direct" ? (
                          <>
                            <Field label="Room Number" required>
                              <Input aria-label="Room number" placeholder="e.g. 101" value={roomNumber} className="rounded-lg" onChange={e => setRoomNumber(e.target.value)} />
                            </Field>

                            <Field label="Room Type" required>
                              <Select value={hostelType} onValueChange={(v) => setHostelType(v as HostelType)}>
                                <SelectTrigger className="rounded-lg" aria-label="Room type"><SelectValue placeholder="Select Type" /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="AC">AC</SelectItem>
                                  <SelectItem value="NON_AC">Non-AC</SelectItem>
                                </SelectContent>
                              </Select>
                            </Field>

                            {/* Bed count â€” plain number input, shared with Edit. */}
                            <Field label="Total Beds" required>
                              <BedCountPicker value={totalBeds} onChange={setTotalBeds} />
                            </Field>

                            <Field label="Rent per Bed (Monthly)">
                              <Input type="number" aria-label="Rent per bed, monthly" placeholder="e.g. 4500" value={rentPerBed} className="rounded-lg" onChange={e => setRentPerBed(e.target.value)} />
                            </Field>
                          </>
                        ) : (
                          <div className="rm-span-3" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            <div className="rm-entry-grid">
                              {flatRoomEntries.map((entry, idx) => (
                                <RoomEntryRow
                                  key={entry.key}
                                  index={idx}
                                  entry={entry}
                                  flatLabel={addFlatLabel}
                                  onChange={(patch) => updateRoomEntry(entry.key, patch)}
                                  onRemove={() => removeRoomEntry(entry.key)}
                                  canRemove={flatRoomEntries.length > 1}
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={addRoomEntry}
                              style={{
                                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                                width: "100%", padding: "8px 0", borderRadius: 8,
                                border: "1.5px dashed #cbd5e1", background: "#fff",
                                fontSize: 12.5, fontWeight: 600, color: "#5200FF", cursor: "pointer",
                              }}
                            >
                              <Plus size={14} aria-hidden="true" /> Add Another Room
                            </button>
                          </div>
                        )}
                      </div>
                      <DialogFooter>
                        <DialogClose asChild><Button variant="outline" className="rounded-lg">Cancel</Button></DialogClose>
                        <Button onClick={handleAdd} className="bg-[#5200FF] hover:bg-[#4200cc] rounded-lg">
                          {isFlatMode ? "Save Flat" : flatAssign.mode === "flat"
                            ? (() => {
                                const n = flatRoomEntries.filter(e => e.suffix.trim()).length;
                                return n > 0 ? `Save ${n} Room${n === 1 ? "" : "s"}` : "Save Rooms";
                              })()
                            : "Save Room"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
    </>
  );
}
