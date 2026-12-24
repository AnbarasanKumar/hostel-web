// Run from the frontend root:  node add-rent-cycle-field.mjs
// Adds the Rent Cycle dropdown to the Check-In form. Writes nothing unless every edit matches.
import fs from "node:fs";
import path from "node:path";

const walk = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

const dir = "src/components/tenants";
const fieldFile = `${dir}/RentCycleField.tsx`;
const field = `import { useEffect, useState } from "react";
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
`;

const out = new Map();
const problems = [];
const read = (f) => fs.readFileSync(f, "utf8");

function edit(file, find, replace) {
  if (!file || !fs.existsSync(file)) return problems.push(`File not found: ${file ?? "Tenants page"}`);
  if (!out.has(file)) {
    const raw = read(file);
    out.set(file, { text: raw.replace(/\r\n/g, "\n"), crlf: raw.includes("\r\n") });
  }
  const f = out.get(file);
  const found = f.text.split(find).length - 1;
  if (found !== 1) return problems.push(`${file}: expected 1 of ${JSON.stringify(find)}, found ${found}`);
  f.text = f.text.replace(find, () => replace);
}

if (fs.existsSync(fieldFile)) {
  console.log("Already applied. Nothing to do.");
  process.exit(0);
}

const form = `${dir}/TenantForm.tsx`;
edit(form, `import FraudCard from "@/components/tenants/TenantFraudCard";\n`,
  `import FraudCard from "@/components/tenants/TenantFraudCard";
import RentCycleField from "@/components/tenants/RentCycleField";
`);
edit(form, `              set("bedId")("");\n              setRoomSearch("");\n`,
  `              set("bedId")("");
              set("rentBillingMode")("");
              setRoomSearch("");
`);
const roomRow = `      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Room <span`;
edit(form, roomRow,
  `      {!editTenant && isMonthly && (
        <RentCycleField
          branchId={form.branchId}
          value={form.rentBillingMode}
          onChange={set("rentBillingMode")}
        />
      )}

` + roomRow);

const helpers = `${dir}/tenantHelpers.ts`;
edit(helpers, `  checkInDate: string;\n  idProofDoc: File | null;\n`,
  `  checkInDate: string;
  rentBillingMode: "CALENDAR_MONTH" | "JOINING_DATE_CYCLE" | "";
  idProofDoc: File | null;
`);
edit(helpers, `  checkInDate: "",\n  idProofDoc: null,\n`,
  `  checkInDate: "",
  rentBillingMode: "",
  idProofDoc: null,
`);

const page = walk("src").find(
  (f) => f.endsWith(".tsx") && read(f).includes("const TenantsPage = () =>"));
const pageText = page ? read(page) : "";

if (pageText.includes("confirmCycleChoice")) {
  // The first script was run: send the dropdown value, and keep the popup only as a backup.
  edit(page, `    if (rentCycle)          fd.append("rentBillingMode", rentCycle);\n`,
    `    const cycle = rentCycle ?? (form.tenantStay === "MONTHLY" ? form.rentBillingMode : "");
    if (cycle)              fd.append("rentBillingMode", cycle);
`);
  edit(page, `config.rentBillingMode === "BOTH"`, `config.rentBillingMode === "BOTH" && !form.rentBillingMode`);
} else {
  edit(page, `    if (form.checkInDate)   fd.append("checkInDate", form.checkInDate);\n`,
    `    if (form.tenantStay === "MONTHLY" && form.rentBillingMode) {
      fd.append("rentBillingMode", form.rentBillingMode);
    }
    if (form.checkInDate)   fd.append("checkInDate", form.checkInDate);
`);
}

if (problems.length) {
  console.error("Nothing was changed:\n" + problems.join("\n"));
  process.exit(1);
}
fs.writeFileSync(fieldFile, field);
console.log("created", fieldFile);
for (const [file, f] of out) {
  fs.writeFileSync(file, f.crlf ? f.text.replace(/\n/g, "\r\n") : f.text);
  console.log("updated", file);
}