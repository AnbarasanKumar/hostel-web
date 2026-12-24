import { useEffect, useState } from "react";
import { getRentDueConfig } from "@/lib/store";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

/** Shown only when the selected branch's hostel is set to "Both". */
export default function RentCycleField({
  branchId,
  value,
  onChange,
}: {
  branchId: number | "";
  value: string;
  onChange: (v: string) => void;
}) {
  const [bothFor, setBothFor] = useState<number | null>(null);

  useEffect(() => {
    if (!branchId) return;
    let stale = false;
    getRentDueConfig(branchId)
      .then((c) => {
        if (!stale) setBothFor(String(c.rentBillingMode) === "BOTH" ? branchId : null);
      })
      .catch(() => { if (!stale) setBothFor(null); });
    return () => { stale = true; };
  }, [branchId]);

  if (!branchId || bothFor !== branchId) return null;

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Rent Cycle <span className="text-red-600">*</span>
        </label>
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger aria-label="Rent cycle" className="rounded-lg">
            <SelectValue placeholder="Select Rent Cycle" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="CALENDAR_MONTH">Calendar Month</SelectItem>
            <SelectItem value="JOINING_DATE_CYCLE">Joining-Date Cycle</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div />
    </div>
  );
}
