import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import TenantForm from "@/components/tenants/TenantForm";
import FraudCard from "@/components/tenants/TenantFraudCard";

export default function TenantFormDialogs(props: any) {
  const {    addOpen,
    setAddOpen,
    editOpen,
    setEditOpen,
    dispatch,
    setLiveFraud,
    setAddResultFraud,
    addResultFraud,
    form,
    liveFraud,
    rooms,
    beds,
    formBranches,
    isWarden,
    formErrors,
    setFormErrors,
    clearFormError,
    bedsLoading,
    showAcReadings,
    handleAdd,
    editTenant,
    handleEdit,
  } = props;

  return (
    <>
            <Dialog open={addOpen} onOpenChange={(open) => {
              setAddOpen(open);
              if (!open) { dispatch({ type: "reset" }); setLiveFraud(null); setAddResultFraud(null); setFormErrors({}); }
            }}>
              <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden mobile-form-dialog">
                <div className="relative max-h-[90vh] overflow-y-auto p-6">
                  <DialogClose asChild>
                    <button
                      type="button"
                      aria-label="Close"
                      className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
                      onClick={() => { setAddResultFraud(null); setLiveFraud(null); }}
                    >
                      <X className="h-4 w-4 shrink-0" />
                    </button>
                  </DialogClose>
                  <DialogHeader>
                    <DialogTitle>Add Tenant</DialogTitle>
                    <DialogDescription>
                      Enter tenant details and assign an available room and bed. Choose a Monthly or Daily stay type, and fill in Email to also create a login — the password will be generated automatically and emailed to the tenant.
                    </DialogDescription>
                  </DialogHeader>
                  {addResultFraud && (
                    <FraudCard fraud={addResultFraud} tenantName={form.name} tenantPhone={form.phone} />
                  )}
                  {!addResultFraud && (
                    <TenantForm
                      form={form} dispatch={dispatch} rooms={rooms} beds={beds}
                      branches={formBranches} branchLocked={isWarden} fraudResult={liveFraud}
                      errors={formErrors} clearError={clearFormError} bedsLoading={bedsLoading}
                      showAc={showAcReadings}
                    />
                  )}
                  <DialogFooter className="mt-6">
                    <DialogClose asChild>
                      <Button variant="outline" className="rounded-lg" onClick={() => { setAddResultFraud(null); setLiveFraud(null); }}>
                        {addResultFraud ? "Close" : "Cancel"}
                      </Button>
                    </DialogClose>
                    {!addResultFraud && <Button className="rounded-lg bg-[#5200FF] hover:bg-[#4200cc]" onClick={handleAdd}>Check-In</Button>}
                  </DialogFooter>
                </div>
              </DialogContent>
            </Dialog>

      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { dispatch({ type: "reset" }); setFormErrors({}); } }}>
        <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden mobile-form-dialog">
          <div className="relative max-h-[90vh] overflow-y-auto p-6">
            <DialogClose asChild>
              <button
                type="button"
                aria-label="Close"
                className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4 shrink-0" />
              </button>
            </DialogClose>
            <DialogHeader>
              <DialogTitle>Edit Tenant</DialogTitle>
              <DialogDescription>Update tenant information and save your changes.</DialogDescription>
            </DialogHeader>
            <TenantForm
              form={form} dispatch={dispatch} rooms={rooms} beds={beds}
              branches={formBranches} branchLocked={isWarden}
              editTenant={editTenant}
              existingDoc={editTenant?.idProofDocument}
              existingPhoto={editTenant?.tenantPhoto}
              errors={formErrors} clearError={clearFormError} bedsLoading={bedsLoading}
              showAc={showAcReadings}
            />
            <DialogFooter className="mt-6">
              <Button variant="outline" className="rounded-lg" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button className="rounded-lg" onClick={handleEdit}>Update Tenant</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
