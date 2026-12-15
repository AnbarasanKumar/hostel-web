import type { Tenant, Room } from "@/lib/types";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface CheckoutConfirmActionProps {
  tenant: Tenant;
  room?: Room;
  checkoutDate: string;
  confirmOpen: boolean;
  onConfirmOpenChange: (open: boolean) => void;
  overrideNoticePeriod: boolean;
  onOverrideNoticePeriodChange: (override: boolean) => void;
  onConfirmCheckout: () => void;
}

export default function CheckoutConfirmAction({
  tenant,
  room,
  checkoutDate,
  confirmOpen,
  onConfirmOpenChange,
  overrideNoticePeriod,
  onOverrideNoticePeriodChange,
  onConfirmCheckout,
}: CheckoutConfirmActionProps) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="grid gap-4">
          <AlertDialog open={confirmOpen} onOpenChange={onConfirmOpenChange}>
            <Button variant="destructive" onClick={() => onConfirmOpenChange(true)}>
              <LogOut className="h-4 w-4 mr-2" aria-hidden="true" /> Proceed to Check-Out
            </Button>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirm Check-Out</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to check out {tenant.name} from room {room?.roomNumber} on {checkoutDate}? This will mark the tenant as Checked-Out and free up the bed.
                </AlertDialogDescription>
              </AlertDialogHeader>

              {tenant.checkoutStatus !== "NOTICE_COMPLETED" && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 space-y-2">
                  <p>
                    {tenant.checkoutStatus === "NOTICE_ACTIVE"
                      ? `This tenant is still within their one-month notice period${tenant.remainingNoticeDays != null ? ` (${tenant.remainingNoticeDays} day(s) remaining)` : ""}.`
                      : "This tenant has not submitted a checkout notice yet."} Final checkout will be blocked unless you override it below.
                  </p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={overrideNoticePeriod}
                      onChange={(event) => onOverrideNoticePeriodChange(event.target.checked)}
                    />
                    <span>Override notice period and check out immediately</span>
                  </label>
                </div>
              )}

              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onConfirmCheckout}
                  disabled={tenant.checkoutStatus !== "NOTICE_COMPLETED" && !overrideNoticePeriod}
                >
                  Confirm Check-Out
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}
