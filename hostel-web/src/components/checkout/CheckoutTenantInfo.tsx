import { Card, CardContent, CardHeader } from "@/components/ui/card";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-sm font-semibold leading-none tracking-tight">{children}</h2>
);

export default function CheckoutTenantInfo(props: any) {
  const {    selectedTenant,
    selectedRoom,
    isDailyStay,
    advanceEbCollected,
    dailyStayTotal,
    effectiveMonthlyRent,
    tenantPendingAmount,
    roomIsAcType,
    businessModelNote,
    ebModeLabel,
  } = props;

  return (
              <Card>
                <CardHeader className="pb-3">
                  <SectionTitle>Tenant Info</SectionTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-y-2 text-sm">
                  {[
                    ["Name",        selectedTenant.name],
                    [
                      "Flat Number",
                      selectedRoom?.flatName
                        ? selectedRoom.flatName
                        : selectedRoom?.flatId
                          ? `Flat-${selectedRoom.flatId}`
                          : "No Flat",
                    ],
                    ["Room",         selectedRoom?.roomNumber ?? "â€”"],
                    ["Phone",        selectedTenant.phone],
                    ["Check-in",     selectedTenant.checkInDate],
                    ["Stay Type",    isDailyStay ? "Daily" : "Monthly"],
                    ...(isDailyStay
                      ? ([
                          [
                            "Days Ã— Rate",
                            `${selectedTenant.noOfDays ?? 0} Ã— â‚¹${selectedTenant.amountPerDay ?? 0}`,
                          ],
                          ["Advance EB Amount", `â‚¹${advanceEbCollected.toLocaleString()}`],
                          ["Daily Stay Total",  `â‚¹${dailyStayTotal.toLocaleString()}`],
                        ] as [string, string][])
                      : ([
                          ["Monthly Rent", `â‚¹${effectiveMonthlyRent.toLocaleString()}`],
                        ] as [string, string][])),
                    ["Advance Paid", `â‚¹${selectedTenant.advance}`],
                    ["Pending Amount", `â‚¹${tenantPendingAmount.toLocaleString()}`],
                    ["Room Type",    roomIsAcType ? "AC" : "Non-AC"],
                    ["EB Mode",      businessModelNote ? `${ebModeLabel} (${businessModelNote})` : ebModeLabel],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <span className="text-slate-600">{label}: </span>
                      <span className="font-medium">{value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>  );
}
