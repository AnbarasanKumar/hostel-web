import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ChevronRight } from "lucide-react";
import { EB_MODE_SHORT } from "@/components/checkout/checkoutHelpers";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-sm font-semibold leading-none tracking-tight">{children}</h2>
);

export default function CheckoutSettlementSummary(props: any) {
  const {
    summary,
    setPendingRentDialogOpen,
    tenantEBDue,
    tenantPendingAmount,
    maintenanceCharge,
    setMaintenanceCharge,
    usedMonthLabel,
    extraDays,
    setExtraDays,
    extraDaysEdited,
    setExtraDaysEdited,
    dateForCalc,
    usedDaysInMonth,
    daysInMonth,
    useManualRent,
    setUseManualRent,
    selectedTenant,
    rentPerDay,
    setRentPerDay,
    autoRentPerDay,
    extraRent,
    isApproximate,
    EB_MODE_SHORT,
    ebMode,
    isApproxFlat,
    isAcRoom,
    hasAcReading,
    finalEBAmount,
    isDailyStay,
    advanceEbCollected,
    hasFinalReading,
    ebPayableAfterAdvance,
    registrationFees,
    calculatedNetPayable,
  } = props;

  return (
              <Card>
                <CardHeader className="pb-3">
                  <SectionTitle>Settlement Summary</SectionTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">
                      Pending Rent Records
                    </span>
                    {/* Real <button> so it is keyboard-focusable and announced. */}
                    <button
                      type="button"
                      aria-label={`View ${summary?.pendingRents?.length ?? 0} pending rent records`}
                      onClick={() => setPendingRentDialogOpen(true)}
                      className="rounded-md"
                    >
                      <Badge
                        className="cursor-pointer bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors rounded-md px-2 py-1 flex items-center gap-1"
                      >
                        {summary?.pendingRents?.length ?? 0}
                        <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      </Badge>
                    </button>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Total Pending Rent Due
                    </span>
                    <span className="font-medium">
                      â‚¹{Math.round(summary?.totalRentDue ?? 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Total Pending EB Due
                    </span>
                    <span className="font-medium">
                      â‚¹{Math.round(tenantEBDue).toLocaleString()}
                    </span>
                  </div>

                  {/* Pending Amount entered on the tenant at check-in. It is
                      added to the Balance to Pay below. */}
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Pending Amount
                    </span>
                    <span className="font-medium">
                      â‚¹{Math.round(tenantPendingAmount).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <Label htmlFor="maintenance" className="text-sm font-normal text-slate-600">Maintenance</Label>
                    <div className="w-32">
                      <Input
                        id="maintenance"
                        type="number"
                        value={maintenanceCharge}
                        onChange={(e) => setMaintenanceCharge(Number(e.target.value) || 0)}
                        className="h-8 text-right"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="extra-days" className="text-xs">{usedMonthLabel} Rent Days</Label>
                    <Input
                      id="extra-days"
                      type="number"
                      placeholder={`${usedMonthLabel} Rent Days`}
                      value={extraDays}
                      onChange={(e) => {
                        setExtraDays(e.target.value);
                        setExtraDaysEdited(true);
                      }}
                    />
                    <p className="text-[11px] text-slate-600">
                      Days used in {usedMonthLabel} {dateForCalc.getFullYear()} in this room: {usedDaysInMonth} of {daysInMonth}
                      {extraDaysEdited && String(usedDaysInMonth) !== extraDays && (
                        <button
                          type="button"
                          className="ml-2 underline"
                          onClick={() => {
                            setExtraDaysEdited(false);
                            setExtraDays(usedDaysInMonth > 0 ? String(usedDaysInMonth) : "");
                          }}
                        >
                          Reset to {usedDaysInMonth} days
                        </button>
                      )}
                    </p>

                    <div className="flex items-center gap-2">
                      <input
                        id="rent-auto"
                        type="radio"
                        name="extra-rent-mode"
                        checked={!useManualRent}
                        onChange={() => setUseManualRent(false)}
                      />
                      <label htmlFor="rent-auto" className="text-xs">
                        Auto Calculate
                        {isDailyStay && Number(selectedTenant.amountPerDay ?? 0) > 0 && (
                          <span className="text-slate-600">
                            {" "}(â‚¹{selectedTenant.amountPerDay}/day from check-in)
                          </span>
                        )}
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        id="rent-manual"
                        type="radio"
                        name="extra-rent-mode"
                        checked={useManualRent}
                        onChange={() => setUseManualRent(true)}
                      />
                      <label htmlFor="rent-manual" className="text-xs">Daily Basic Tenant Manual Rent Per Day</label>
                    </div>

                    {useManualRent && (
                      <div className="grid gap-1">
                        <Label htmlFor="rent-per-day" className="text-xs">Daily Basic Tenant Rent Per Day</Label>
                        <Input
                          id="rent-per-day"
                          type="number"
                          placeholder="Enter Daily Basic Tenant rent per day"
                          value={rentPerDay}
                          onChange={(e) => setRentPerDay(e.target.value)}
                        />
                      </div>
                    )}

                    {!useManualRent && extraDays && autoRentPerDay === 0 && (
                      <p className="text-[11px] text-amber-700">
                        No rent per day found for this tenant, room, or roommates â€”
                        switch to "Daily Basic Tenant Manual Rent Per Day" or set a rent amount to
                        auto-calculate extra rent.
                      </p>
                    )}

                    {extraDays && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">After Checkout Extra Rent</span>
                        <span className="font-medium text-success">
                          â‚¹{Math.round(extraRent).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      After Checkout EB Value
                      {isApproximate && (
                        <span className="text-[11px]">
                          {" "}({EB_MODE_SHORT[ebMode]}
                          {isApproxFlat && isAcRoom && hasAcReading ? " + AC" : ""})
                        </span>
                      )}
                      {!isApproximate && isAcRoom && hasAcReading && (
                        <span className="text-[11px]"> (main meter + AC)</span>
                      )}
                    </span>
                    <span className="font-medium">
                      â‚¹{Math.round(finalEBAmount).toLocaleString()}
                    </span>
                  </div>

                  {isDailyStay && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-600">
                          Advance EB Amount (paid at check-in)
                        </span>
                        <span className="font-medium text-success">
                          â‚¹{advanceEbCollected.toLocaleString()}
                        </span>
                      </div>

                      {hasFinalReading ? (
                        <div className="flex justify-between">
                          <span className="text-slate-600">
                            {ebPayableAfterAdvance > 0
                              ? "EB Balance to Pay"
                              : "EB Refund"}
                          </span>
                          <span
                            className={
                              ebPayableAfterAdvance > 0
                                ? "font-medium text-destructive"
                                : "font-medium text-success"
                            }
                          >
                            â‚¹{Math.round(Math.abs(ebPayableAfterAdvance)).toLocaleString()}
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-between">
                          <span className="text-slate-600">
                            EB Balance / Refund
                          </span>
                          <span className="text-xs italic text-slate-600">
                            Pending reading entry
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  <Separator />

                  <div className="flex justify-between">
                    <span className="text-slate-600">Advance Paid</span>
                    <span className="font-medium text-success">
                      â‚¹{(summary?.advancePaid ?? selectedTenant.advance ?? 0).toLocaleString()}
                    </span>
                  </div>


                  <div className="flex justify-between">
                    <span className="text-slate-600">Registration Fees</span>
                    <span className="font-medium text-success">
                      â‚¹{registrationFees.toLocaleString()}
                    </span>
                  </div>

                  <Separator />

                  <div className="flex justify-between text-base">
                    <span className="font-semibold">
                      {calculatedNetPayable > 0 ? "Balance to Pay" : "Refund Due"}
                    </span>
                    <span
                      className={`font-bold ${
                        calculatedNetPayable > 0
                          ? "text-destructive"
                          : "text-success"
                      }`}
                    >
                      â‚¹{Math.round(Math.abs(calculatedNetPayable)).toLocaleString()}
                    </span>
                  </div>
                </CardContent>
              </Card>

  );
}
