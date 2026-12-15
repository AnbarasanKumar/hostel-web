import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/hostel-admin/HostelAdminBadges";
import {
  EnrichedHostel,
  formatINR,
  resolveDocumentUrl,
} from "@/components/hostel-admin/hostelAdminUtils";

interface ViewHostelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hostel: EnrichedHostel | null;
}

/** Read-only summary modal showing hostel capacity, billing projection, admin and document link. */
export default function ViewHostelDialog({
  open,
  onOpenChange,
  hostel,
}: ViewHostelDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md h-modal-rounded rounded-[24px]">
        <DialogHeader>
          <DialogTitle>{hostel?.name}</DialogTitle>
          <DialogDescription>
            {hostel?.address}, {hostel?.city}
          </DialogDescription>
        </DialogHeader>

        {hostel && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, margin: "12px 0" }}>
            <div className="h-view-row">
              <span className="h-view-label">Status</span>
              <StatusBadge status={hostel.status} />
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Price Per Bed</span>
              <span className="h-view-value price">{formatINR(hostel.bedPrice)}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Plan Duration</span>
              <span className="h-view-value">{hostel.durationMonths} Months</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Bed Capacity / Occupied</span>
              <span className="h-view-value">
                {hostel.occupiedBeds} / {hostel.capacityBeds}
              </span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Branches</span>
              <span className="h-view-value">{hostel.branchCount}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Active Tenants</span>
              <span className="h-view-value">{hostel.activeTenantCount}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Total Projection</span>
              <span className="h-view-value">{formatINR(hostel.totalPrice)}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Assigned Admin</span>
              <span className="h-view-value">
                {hostel.adminName || "None"} ({hostel.adminEmail || "N/A"})
              </span>
            </div>
            {hostel.documentUrl && (
              <div className="h-view-row">
                <span className="h-view-label">Registration Document</span>
                <a
                  href={resolveDocumentUrl(hostel.documentUrl) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="h-view-doc-link"
                >
                  <FileText size={14} aria-hidden="true" /> View File
                </a>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="rounded-full">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}