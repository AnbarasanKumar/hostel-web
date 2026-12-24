import { useEffect, useState } from "react";
import { getRentDueConfig } from "@/lib/store";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

/**
 * Add tenant: dropdown, only when the branch's hostel is set to "Both".
 * Edit tenant: the saved cycle, read-only.
 */
export default function RentCycleField({
  branchId,
  value,
  onChange,
  isEdit = false,
  savedMode,
}: {
  branchId: number | "";
  value: string;
  onChange: (v: string) => void;
  isEdit?: boolean;
  savedMode?: string | null;
}) {
  const [bothFor, setBothFor] = useState<number | null>(null);

  useEffect(() => {
    if (isEdit || !branchId) return;
    let stale = false;
    getRentDueConfig(branchId)
      .then((c) => {
        if (!stale) setBothFor(String(c.rentBillingMode) === "BOTH" ? branchId : null);
      })
      .catch(() => { if (!stale) setBothFor(null); });
    return () => { stale = true; };
  }, [branchId, isEdit]);

  if (isEdit ? !savedMode : !branchId || bothFor !== branchId) return null;

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Rent Cycle {!isEdit && <span className="text-red-600">*</span>}
        </label>
        {isEdit ? (
          <Input
            aria-label="Rent cycle"
            className="rounded-lg bg-muted"
            readOnly
            value={savedMode === "JOINING_DATE_CYCLE" ? "Joining-Date Cycle" : "Calendar Month"}
          />
        ) : (
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger aria-label="Rent cycle" className="rounded-lg">
              <SelectValue placeholder="Select Rent Cycle" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CALENDAR_MONTH">Calendar Month</SelectItem>
              <SelectItem value="JOINING_DATE_CYCLE">Joining-Date Cycle</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
      <div />
    </div>
  );
}