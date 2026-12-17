import { EbBillDialog, EbConfirmDialog, EbUploadDialog } from "@/components/eb/EbDialogs";

interface EBReadingDialogsProps {
  billOpen: boolean;
  onBillOpenChange: (open: boolean) => void;
  billRoom: string;
  tenantBills: any[];
  uploadOpen: boolean;
  onUploadOpenChange: (open: boolean) => void;
  isFlatMode: boolean;
  isRoomMode: boolean;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  confirmState: {
    title: string;
    description?: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null;
  onConfirmClose: () => void;
}

export default function EBReadingDialogs({
  billOpen,
  onBillOpenChange,
  billRoom,
  tenantBills,
  uploadOpen,
  onUploadOpenChange,
  isFlatMode,
  isRoomMode,
  onFileUpload,
  confirmState,
  onConfirmClose,
}: EBReadingDialogsProps) {
  return (
    <>
      <EbBillDialog open={billOpen} onOpenChange={onBillOpenChange} billRoom={billRoom} tenantBills={tenantBills} />
      <EbUploadDialog
        open={uploadOpen}
        onOpenChange={onUploadOpenChange}
        isFlatMode={isFlatMode}
        isRoomMode={isRoomMode}
        onFileUpload={onFileUpload}
      />
      <EbConfirmDialog state={confirmState} onClose={onConfirmClose} />
    </>
  );
}
