import { Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface EBReadingsActionsProps {
  hasAccess: boolean;
  isFlatMode: boolean;
  onExport: () => void;
  onAdd: () => void;
  onUpload: () => void;
}

export default function EBReadingsActions({
  hasAccess,
  isFlatMode,
  onExport,
  onAdd,
  onUpload,
}: EBReadingsActionsProps) {
  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={onExport} className="h-8">
        <Download size={14} className="mr-2" aria-hidden="true" /> Export
      </Button>
      {hasAccess && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="h-8 bg-[#5200FF] hover:bg-[#4200cc] text-white">
              <Plus size={14} className="mr-2" aria-hidden="true" /> Add EB Reading
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onAdd}>
              {isFlatMode ? "Single Flat Reading" : "Single Room Reading"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onUpload}>
              {isFlatMode ? "Upload Bulk Flat Reading" : "Upload Bulk Room Reading"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
