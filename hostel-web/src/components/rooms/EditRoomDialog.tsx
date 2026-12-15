import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { HostelType } from "@/lib/types";
import { BedCountPicker, Field, FlatAssignmentField, EMPTY_FLAT_ASSIGNMENT } from "@/components/rooms/RoomFormFields";

export default function EditRoomDialog(props: Record<string, any>) {
  const { isAdmin, editOpen, setEditOpen, setEditRoomData, editRoomData, setEditFlatAssign, isFlatMode, branches, isRoomMode, flatsByEditBranch, editFlatAssign, handleRenameFlat, handleDeleteFlat, handleEdit } = props;
  return (
    <>
        {isAdmin && (
          <Dialog open={editOpen} onOpenChange={(v) => { setEditOpen(v); if (!v) { setEditRoomData(null); setEditFlatAssign(EMPTY_FLAT_ASSIGNMENT); } }}>

            <DialogContent className="rounded-2xl overflow-hidden rm-dialog-landscape rm-dialog-compact mobile-form-dialog">
              <DialogHeader>
                <DialogTitle>{isFlatMode ? "Edit Flat" : "Edit Room"}</DialogTitle>
                <DialogDescription>Update room details.</DialogDescription>
              </DialogHeader>
              {editRoomData && (
                <div className="rm-dialog-grid max-h-[65vh] overflow-y-auto pr-1">
                  {/* Step 1 â€” Branch first */}
                  <div className="rm-span-3">
                    <Field label="Branch" required>
                      <Select
                        value={String(editRoomData.unitId)}
                        onValueChange={v => {
                          setEditRoomData({ ...editRoomData, unitId: Number(v) });
                          setEditFlatAssign(EMPTY_FLAT_ASSIGNMENT); // branch changed â€” flat choice no longer valid
                        }}
                      >
                        <SelectTrigger className="rounded-lg" aria-label="Branch"><SelectValue placeholder="Select Branch" /></SelectTrigger>
                        <SelectContent>
                          {branches.map(b => (
                            <SelectItem key={b.id} value={String(b.id)}>{b.unitName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>

                  {/* Step 2 â€” Direct Room vs Assign to Flat */}
                  {!isRoomMode && (
                    <div className="rm-span-3">
                      <FlatAssignmentField
                        unitId={editRoomData.unitId ? String(editRoomData.unitId) : ""}
                        flatsForBranch={flatsByEditBranch}
                        value={editFlatAssign}
                        onChange={setEditFlatAssign}
                        allowDirect={!isFlatMode}
                        onRenameFlat={handleRenameFlat}
                        onDeleteFlat={handleDeleteFlat}
                      />
                    </div>
                  )}

                  {/* Step 3 â€” Room Number, Room Type, Beds and Rent laid
                      out across the 3-column landscape grid. */}
                  <Field label="Room Number" required>
                    <Input aria-label="Room number" placeholder="e.g. 101" value={editRoomData.roomNumber} className="rounded-lg" onChange={e => setEditRoomData({ ...editRoomData, roomNumber: e.target.value })} />
                  </Field>

                  <Field label="Room Type" required>
                    <Select value={editRoomData.hostelType || ""} onValueChange={(v) => setEditRoomData({ ...editRoomData, hostelType: v as HostelType })}>
                      <SelectTrigger className="rounded-lg" aria-label="Room type"><SelectValue placeholder="Select Type" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="AC">AC</SelectItem>
                        <SelectItem value="NON_AC">Non-AC</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field label="Total Beds" required>
                    <BedCountPicker
                      value={String(editRoomData.totalBeds ?? "")}
                      onChange={(v) => setEditRoomData({ ...editRoomData, totalBeds: Number(v) || 0 })}
                    />
                  </Field>

                  <Field label="Rent per Bed (Monthly)">
                    <Input type="number" aria-label="Rent per bed, monthly" placeholder="e.g. 4500" value={String(editRoomData.rentPerBed ?? 0)} className="rounded-lg" onChange={e => setEditRoomData({ ...editRoomData, rentPerBed: Number(e.target.value) })} />
                  </Field>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" className="rounded-lg" onClick={() => setEditOpen(false)}>Cancel</Button>
                <Button onClick={handleEdit} className="bg-[#5200FF] hover:bg-[#4200cc] rounded-lg">Save Changes</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
    </>
  );
}
