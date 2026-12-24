import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { RentBillingMode } from "@/lib/rentCycle";

const CHOICES: { value: RentBillingMode; label: string; description: string }[] = [
  {
    value: "CALENDAR_MONTH",
    label: "Calendar month",
    description: "The joining month is charged by days stayed, then the full rent each month.",
  },
  {
    value: "JOINING_DATE_CYCLE",
    label: "Joining-date cycle",
    description: "The full rent for each cycle, counted from the joining date (15 Sep to 14 Oct).",
  },
];

/** Asked at check-in when the hostel's rent cycle is set to "Both". */
export default function RentCycleChoiceDialog({
  open,
  tenantName,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  tenantName: string;
  onCancel: () => void;
  onConfirm: (cycle: RentBillingMode) => void;
}) {
  const [cycle, setCycle] = useState<RentBillingMode | "">("");

  /* Never carry one tenant's choice over to the next. */
  useEffect(() => {
    if (open) setCycle("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onCancel(); }}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Choose a rent cycle</DialogTitle>
          <DialogDescription>
            How should {tenantName.trim() || "this tenant"} be billed?
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2">
          <legend className="sr-only">Rent cycle</legend>
          {CHOICES.map((c) => (
            <label
              key={c.value}
              className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${
                cycle === c.value ? "border-blue-600 bg-blue-50" : "border-input"
              }`}
            >
              <input
                type="radio"
                name="tenant-rent-cycle"
                className="mt-1"
                checked={cycle === c.value}
                onChange={() => setCycle(c.value)}
              />
              <span>
                <span className="block text-sm font-semibold">{c.label}</span>
                <span className="block text-xs text-muted-foreground">{c.description}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>Back</Button>
          <Button type="button" disabled={!cycle} onClick={() => cycle && onConfirm(cycle)}>
            Check in
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
