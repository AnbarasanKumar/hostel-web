import { Input } from "@/components/ui/input";
import { Download, FileSpreadsheet, Loader2, UserPlus } from "lucide-react";
import AbscondedListButton from "@/components/AbscondedListButton";
import { toast } from "sonner";

export default function TenantPageToolbar(props: Record<string, any>) {
  const { excelInputRef, autoImportOnSelectRef, maxFileSize, setExcelFile, onStartExcelImport, exporting, onExport, importChecking, onImport, onCheckIn } = props;
  return (
        <div className="tn-main-header">
          <div className="tn-main-title">All Tenants</div>
 
          <div className="tn-controls">
            <Input ref={excelInputRef} type="file" accept=".xlsx,.xls" className="hidden"
              aria-label="Import tenants Excel file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                const wantsAutoImport = autoImportOnSelectRef.current;
                autoImportOnSelectRef.current = false;
                if (!file) return;
                if (file.size > maxFileSize) { toast.error("File size must be below 10 MB"); e.target.value = ""; return; }
                setExcelFile(file);
                if (wantsAutoImport) onStartExcelImport(file);
              }} />

            
            <AbscondedListButton />

            {/* Export the (filtered) tenant list as an .xlsx download */}
            <button className="tn-btn-outline" onClick={onExport} disabled={exporting}>
              {exporting
                ? <Loader2 size={16} className="shrink-0 animate-spin" aria-hidden="true" />
                : <FileSpreadsheet size={16} className="shrink-0" aria-hidden="true" />}
              {exporting ? "Exporting..." : "Export Excel"}
            </button>

            <button className="tn-btn-outline" onClick={onImport} disabled={importChecking}>
              {importChecking
                ? <Loader2 size={16} className="shrink-0 animate-spin" aria-hidden="true" />
                : <Download size={16} className="shrink-0" aria-hidden="true" />}
              {importChecking ? "Checking..." : "Import Excel"}
            </button>

            <button type="button" className="tn-btn-primary" onClick={onCheckIn}>
              <UserPlus size={16} className="shrink-0" aria-hidden="true" /> Check-In
            </button>

          </div>
        </div>
  );
}
