import TenantFormDialogs from "@/components/tenants/TenantFormDialogs";
import {
  ApproveAllocateDialog, ChangeAbscondedStatusDialog, ConfirmActionDialog, ExcelImportConfirmDialog,
  MarkAbscondedDialog, TransferHistoryDialog, TransferRoomDialog, ViewTenantDialog,
} from "@/components/tenants/TenantDialogs";
import RentCycleChoiceDialog from "@/components/tenants/RentCycleChoiceDialog";

export default function TenantOverlayDialogs(props: Record<string, any>) {
  const { addOpen, setAddOpen, editOpen, setEditOpen, dispatch, setLiveFraud, setAddResultFraud, addResultFraud, form, liveFraud, rooms, beds, formBranches, isWarden, formErrors, setFormErrors, clearFormError, bedsLoading, showAcReadings, handleAdd, editTenant, handleEdit, viewOpen, setViewOpen, viewTenant, allRooms, branchName, roomNo, bedNo, statusLabel, stayLabel, abscondOpen, setAbscondOpen, abscondTarget, setAbscondTarget, abscondReason, setAbscondReason, handleMarkAbsconded, resolveOpen, setResolveOpen, resolveTarget, setResolveTarget, resolveStatus, setResolveStatus, resolveNote, setResolveNote, resolving, handleResolveAbsconded, approveOpen, setApproveOpen, approveTarget, setApproveTarget, approveForm, setApproveForm, EMPTY_APPROVE_FORM, roomHasFreeBed, approveRoomHostelType, handleApprove, transferOpen, setTransferOpen, transferTarget, setTransferTarget, transferForm, setTransferForm, EMPTY_TRANSFER_FORM, transferErrors, setTransferErrors, transferRoomSearch, setTransferRoomSearch, transferRoomOptions, transferRoomHostelType, transferSubmitting, handleTransfer, historyOpen, setHistoryOpen, historyTarget, setHistoryTarget, historyList, setHistoryList, historyLoading, importDupOpen, importDupList, cancelExcelImport, confirmExcelImport, confirmState, setConfirmState, cycleChoiceOpen, cancelCycleChoice, confirmCycleChoice } = props;
  return (
    <>
      <TenantFormDialogs
        {...{
          addOpen, setAddOpen, editOpen, setEditOpen, dispatch, setLiveFraud,
          setAddResultFraud, addResultFraud, form, liveFraud, rooms, beds,
          formBranches, isWarden, formErrors, setFormErrors, clearFormError,
          bedsLoading, showAcReadings, handleAdd, editTenant, handleEdit,
        }}
      />

      <RentCycleChoiceDialog
        open={cycleChoiceOpen}
        tenantName={form.name}
        onCancel={cancelCycleChoice}
        onConfirm={confirmCycleChoice}
      />

      <ViewTenantDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        tenant={viewTenant}
        allRooms={allRooms}
        showAcReadings={showAcReadings}
        branchName={branchName}
        roomNo={roomNo}
        bedNo={bedNo}
        statusLabel={statusLabel}
        stayLabel={stayLabel}
      />

      <MarkAbscondedDialog
        open={abscondOpen}
        onOpenChange={(open) => {
          setAbscondOpen(open);
          if (!open) { setAbscondTarget(null); setAbscondReason(""); }
        }}
        target={abscondTarget}
        reason={abscondReason}
        onReasonChange={setAbscondReason}
        roomNo={roomNo}
        bedNo={bedNo}
        onConfirm={handleMarkAbsconded}
      />

      <ChangeAbscondedStatusDialog
        open={resolveOpen}
        onOpenChange={(open) => {
          setResolveOpen(open);
          if (!open) { setResolveTarget(null); setResolveStatus(""); setResolveNote(""); }
        }}
        target={resolveTarget}
        status={resolveStatus}
        onStatusChange={setResolveStatus}
        note={resolveNote}
        onNoteChange={setResolveNote}
        resolving={resolving}
        roomNo={roomNo}
        bedNo={bedNo}
        onConfirm={handleResolveAbsconded}
      />

      <ApproveAllocateDialog
        open={approveOpen}
        onOpenChange={(open) => {
          setApproveOpen(open);
          if (!open) { setApproveTarget(null); setApproveForm(EMPTY_APPROVE_FORM); }
        }}
        target={approveTarget}
        form={approveForm}
        setForm={setApproveForm}
        isWarden={isWarden}
        formBranches={formBranches}
        rooms={rooms}
        beds={beds}
        bedsLoading={bedsLoading}
        roomHasFreeBed={roomHasFreeBed}
        approveRoomHostelType={approveRoomHostelType}
        onConfirm={handleApprove}
      />

      <TransferRoomDialog
        open={transferOpen}
        onOpenChange={(open) => {
          setTransferOpen(open);
          if (!open) {
            setTransferTarget(null);
            setTransferForm(EMPTY_TRANSFER_FORM);
            setTransferErrors({});
            setTransferRoomSearch("");
          }
        }}
        target={transferTarget}
        form={transferForm}
        setForm={setTransferForm}
        errors={transferErrors}
        setErrors={setTransferErrors}
        roomSearch={transferRoomSearch}
        setRoomSearch={setTransferRoomSearch}
        roomOptions={transferRoomOptions}
        allRooms={allRooms}
        beds={beds}
        bedsLoading={bedsLoading}
        transferRoomHostelType={transferRoomHostelType}
        submitting={transferSubmitting}
        onConfirm={handleTransfer}
      />

      <TransferHistoryDialog
        open={historyOpen}
        onOpenChange={(open) => {
          setHistoryOpen(open);
          if (!open) { setHistoryTarget(null); setHistoryList([]); }
        }}
        target={historyTarget}
        loading={historyLoading}
        list={historyList}
      />

      <ExcelImportConfirmDialog
        open={importDupOpen}
        dupList={importDupList}
        onCancel={cancelExcelImport}
        onConfirm={confirmExcelImport}
      />

      <ConfirmActionDialog
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />

    </>
  );
}
