import type { Tenant } from "@/lib/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-sm font-semibold leading-none tracking-tight">{children}</h2>
);

type CheckoutEBReadingCardProps = {
  finalPrev: string;
  finalCurr: string;
  setFinalCurr: (value: string) => void;
  isAcRoom: boolean;
  acPrev: string;
  acCurr: string;
  setAcCurr: (value: string) => void;
  acInvalid: boolean;
  ebInputLabel: string;
  isFixedMode: boolean;
  ebInputValue: string;
  setFixedOverride: (value: string) => void;
  isRateApprox: boolean;
  setApproxRateOverride: (value: string | null) => void;
  setEbRate: (value: string) => void;
  ebInputHint: string;
  approxRateApplied: number;
  approxBaseRate: number;
  fixedApplied: number;
  fixedBase: number;
  businessModelNote: string | null;
  ebModeLabel: string;
  hasFinalReading: boolean;
  displayUnits: number;
  totalEBAmount: number;
  approxWindowStart: number;
  finalEBAmount: number;
  selectedTenant: Tenant | null;
  ebSegments: any[];
  acSegments: any[];
  finalEBBilledUnits: number;
  appliedEBRate: number;
  approx: any;
  isApproxFlat: boolean;
  acShare: any;
  acShareAmount: number;
  acApplies: boolean;
  hasAcReading: boolean;
  acUnits: number;
  isDailyStay: boolean;
  advanceEbCollected: number;
  ebPayableAfterAdvance: number;
  ebMode: string;
};

export default function CheckoutEBReadingCard(props: CheckoutEBReadingCardProps) {
  const {
    finalPrev,
    finalCurr,
    setFinalCurr,
    isAcRoom,
    acPrev,
    acCurr,
    setAcCurr,
    acInvalid,
    ebInputLabel,
    isFixedMode,
    ebInputValue,
    setFixedOverride,
    isRateApprox,
    setApproxRateOverride,
    setEbRate,
    ebInputHint,
    approxRateApplied,
    approxBaseRate,
    fixedApplied,
    fixedBase,
    businessModelNote,
    ebModeLabel,
    hasFinalReading,
    displayUnits,
    totalEBAmount,
    approxWindowStart,
    finalEBAmount,
    selectedTenant,
    ebSegments,
    acSegments,
    finalEBBilledUnits,
    appliedEBRate,
    approx,
    isApproxFlat,
    acShare,
    acShareAmount,
    acApplies,
    hasAcReading,
    acUnits,
    isDailyStay,
    advanceEbCollected,
    ebPayableAfterAdvance,
    ebMode,
  } = props;

  return (
              <Card>
                <CardHeader className="pb-3">
                  <SectionTitle>Final EB Reading</SectionTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-1.5">
                      <Label htmlFor="eb-prev" className="text-xs">Previous Reading</Label>
                      <Input
                        id="eb-prev"
                        type="number"
                        value={finalPrev}
                        readOnly
                        className="bg-muted"
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="eb-curr" className="text-xs">Current Reading</Label>
                      <Input
                        id="eb-curr"
                        type="number"
                        value={finalCurr}
                        required
                        onChange={(e) => setFinalCurr(e.target.value)}
                        placeholder="0"
                      />
                    </div>

                    {/* â”€â”€ AC SUB-METER (AC rooms only, never in a ROOM property) â”€â”€
                        AC units are metered per ROOM, even inside a flat
                        whose main meter is shared. */}
                    {isAcRoom && (
                      <>
                        <div className="grid gap-1.5">
                          <Label htmlFor="ac-prev" className="text-xs">AC Previous Reading</Label>
                          <Input
                            id="ac-prev"
                            type="number"
                            value={acPrev}
                            readOnly
                            className="bg-muted"
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor="ac-curr" className="text-xs">AC Current Reading</Label>
                          <Input
                            id="ac-curr"
                            type="number"
                            value={acCurr}
                            required
                            onChange={(e) => setAcCurr(e.target.value)}
                            placeholder="0"
                            className={acInvalid ? "border-destructive" : undefined}
                          />
                          {acInvalid && (
                            <p className="text-[11px] text-destructive">
                              AC current reading cannot be less than AC previous reading.
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    {/* â”€â”€ EB RATE (Extract / Approximate)  or  FIXED EB AMOUNT (Fixed Room / Flat) â”€â”€
                        Both are editable for this check-out. */}
                    <div className="grid gap-1.5 mt-4">
                      <Label htmlFor="eb-rate" className="text-xs">
                        {ebInputLabel}
                      </Label>
                      <Input
                        id="eb-rate"
                        type="number"
                        min="0"
                        step={isFixedMode ? "1" : "0.01"}
                        value={ebInputValue}
                        onChange={(e) => {
                          if (isFixedMode) setFixedOverride(e.target.value);
                          else if (isRateApprox) setApproxRateOverride(e.target.value);
                          else setEbRate(e.target.value);
                        }}
                        placeholder={isFixedMode ? "Enter Fixed EB Amount" : "Enter EB Rate"}
                      />
                      <p className="text-[11px] text-slate-600">
                        {ebInputHint}
                        {isRateApprox && approxRateApplied !== approxBaseRate && (
                          <button
                            type="button"
                            className="ml-1 underline"
                            onClick={() => setApproxRateOverride(null)}
                          >
                            Reset to â‚¹{approxBaseRate}
                          </button>
                        )}
                        {isFixedMode && fixedApplied !== fixedBase && (
                          <button
                            type="button"
                            className="ml-1 underline"
                            onClick={() => setFixedOverride(null)}
                          >
                            Reset to â‚¹{fixedBase.toLocaleString()}
                          </button>
                        )}
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] mt-3">
                    <span className="text-slate-600">EB Mode: </span>
                    <span className="font-medium">{ebModeLabel}</span>
                  </p>

                  {businessModelNote && (
                    <p className="text-[11px] mt-1 text-amber-700">
                      {businessModelNote}
                    </p>
                  )}

                  {/* Extract & Approximate (Room / Flat): need a final reading for units */}
                  {hasFinalReading && !isFixedMode && (
                    <p className="text-xs text-slate-600 mt-2">
                      Total Units: {displayUnits} Â· Total
                      Amount: â‚¹{totalEBAmount.toLocaleString()}
                      {isRateApprox && approxWindowStart !== (Number(finalPrev) || 0) && (
                        <> (month window starts at {approxWindowStart})</>
                      )}
                      {ebSegments.length > 0 && (
                        <>
                          {" "}
                          Â· {selectedTenant?.name ?? "This tenant"}'s share: â‚¹
                          {Math.round(finalEBAmount).toLocaleString()}{" "}
                          (
                          {ebSegments
                            .map((s) => `${s.units}uÃ·${s.count}`)
                            .join(" + ")}
                          {acSegments.length > 0 && (
                            <>
                              {" "}+ AC{" "}
                              {acSegments
                                .map((s) => `${s.units}uÃ·${s.count}`)
                                .join(" + ")}
                            </>
                          )}
                          {" "}= {Math.round(finalEBBilledUnits * 100) / 100} units Ã— â‚¹{appliedEBRate}
                          )
                        </>
                      )}
                      {approx && (
                        <>
                          {" "}
                          Â· {selectedTenant?.name ?? "This tenant"}'s share: â‚¹
                          {Math.round(finalEBAmount).toLocaleString()}{" "}
                          ({approx.myDays} days Â· {approx.breakdown}, {approx.monthLabel}
                          {isApproxFlat && acShare.units > 0 && (
                            <>
                              {" "}+ AC{" "}
                              {Math.round(acShare.units * 100) / 100} units Ã— â‚¹{appliedEBRate} = â‚¹
                              {Math.round(acShareAmount).toLocaleString()}
                            </>
                          )}
                          )
                        </>
                      )}
                    </p>
                  )}

                  {/* AC sub-meter units for this room (Extract and Approximate Flat) */}
                  {isAcRoom && hasAcReading && acApplies && (
                    <p className="text-xs text-slate-600 mt-1">
                      AC Units: {acUnits} ({acPrev} â†’ {acCurr}) Â· added on top of the{" "}
                      {approx ? "flat's approximate share" : "main-meter units"} Â·{" "}
                      {selectedTenant?.name ?? "This tenant"}'s AC share:{" "}
                      {Math.round(acShare.units * 100) / 100} units = â‚¹
                      {Math.round(acShareAmount).toLocaleString()}
                      {acSegments.length > 0 && (
                        <>
                          {" "}(
                          {acSegments
                            .map((s) => `${s.units}uÃ·${s.count}`)
                            .join(" + ")}
                          )
                        </>
                      )}
                    </p>
                  )}

                  {/* Fixed Room / Fixed Flat: fixed amount, doesn't depend on the reading */}
                  {isFixedMode && approx && (
                    <p className="text-xs text-slate-600 mt-2">
                      {ebMode === "FIXED_FLAT" ? "Flat EB" : "Room EB"}: â‚¹{fixedApplied.toLocaleString()} Â·{" "}
                      {selectedTenant?.name ?? "This tenant"}'s share: â‚¹
                      {Math.round(finalEBAmount).toLocaleString()}{" "}
                      ({approx.myDays} days Â· {approx.breakdown}, {approx.monthLabel})
                    </p>
                  )}

                  {isRateApprox && !hasFinalReading && (
                    <p className="text-xs text-slate-600 italic mt-2">
                      Enter the current reading to calculate the {ebMode === "APPROX_FLAT" ? "flat's" : "room's"} EB units.
                    </p>
                  )}

                  {isDailyStay && (
                    <p className="text-xs mt-1">
                      <span className="text-slate-600">
                        Advance EB collected at check-in: â‚¹
                        {advanceEbCollected.toLocaleString()} Â·{" "}
                      </span>
                      {hasFinalReading ? (
                        <span
                          className={
                            ebPayableAfterAdvance > 0
                              ? "font-medium text-destructive"
                              : "font-medium text-success"
                          }
                        >
                          {ebPayableAfterAdvance > 0
                            ? `EB still to pay: â‚¹${Math.round(ebPayableAfterAdvance).toLocaleString()}`
                            : `EB refundable: â‚¹${Math.round(Math.abs(ebPayableAfterAdvance)).toLocaleString()}`}
                        </span>
                      ) : (
                        <span className="text-slate-600 italic">
                          Enter current reading to calculate
                        </span>
                      )}
                    </p>
                  )}
                </CardContent>
              </Card>

  );
}
