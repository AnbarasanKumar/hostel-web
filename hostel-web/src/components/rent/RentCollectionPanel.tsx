import type { ComponentProps } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MONTHS } from "@/lib/types";
import RentFilterBar from "@/components/rent/RentFilterBar";
import RentPagination from "@/components/rent/RentPagination";
import RentTable from "@/components/rent/RentTable";

interface RentCollectionPanelProps {
  month: number;
  year: number;
  exporting: boolean;
  hasAccess: boolean;
  isLoadingData: boolean;
  isRefreshing: boolean;
  rowCount: number;
  onDownloadReport: () => void;
  onGenerateAll: () => void;
  filters: ComponentProps<typeof RentFilterBar>;
  table: ComponentProps<typeof RentTable>;
  pagination: ComponentProps<typeof RentPagination>;
}

export default function RentCollectionPanel({
  month,
  year,
  exporting,
  hasAccess,
  isLoadingData,
  isRefreshing,
  rowCount,
  onDownloadReport,
  onGenerateAll,
  filters,
  table,
  pagination,
}: RentCollectionPanelProps) {
  return (
    <div className="rt-panel">
      <div className="rt-panel-header">
        <h2 className="rt-panel-title">Rent Collection</h2>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed"
            onClick={onDownloadReport}
            disabled={exporting || isLoadingData || rowCount === 0}
            aria-label={`Download rent report for ${MONTHS[month - 1]} ${year} as Excel`}
            title={rowCount === 0 ? "No records to export" : "Download room-wise report as Excel"}
          >
            <Download size={14} aria-hidden="true" />
            {exporting ? "Preparing…" : "Download Report"}
          </Button>
          {hasAccess && (
            <Button size="sm" className="h-8 bg-[#5200FF] hover:bg-[#4200cc] text-white" onClick={onGenerateAll}>
              ALL Generation
            </Button>
          )}
        </div>
      </div>

      {isRefreshing && rowCount > 0 && (
        <div className="rt-refresh-bar" role="progressbar" aria-label="Refreshing rent data" />
      )}

      <RentFilterBar {...filters} />
      <RentTable {...table} />
      <RentPagination {...pagination} />
    </div>
  );
}
