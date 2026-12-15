import type { Room, Tenant } from "@/lib/types";
import { Building2, Search } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface CheckoutTenantSelectorProps {
  isAdmin: boolean;
  selectedBranch: string;
  onBranchChange: (value: string) => void;
  branchOptions: { id: string | number; name: string }[];
  ownBranchName: string;
  search: string;
  onSearchChange: (value: string) => void;
  tenants: Tenant[];
  rooms: Room[];
  selectedTenantId: string;
  onSelectTenant: (tenantId: string) => void;
}

export default function CheckoutTenantSelector({
  isAdmin,
  selectedBranch,
  onBranchChange,
  branchOptions,
  ownBranchName,
  search,
  onSearchChange,
  tenants,
  rooms,
  selectedTenantId,
  onSelectTenant,
}: CheckoutTenantSelectorProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <h2 className="text-sm font-semibold leading-none tracking-tight">Select Tenant</h2>
      </CardHeader>
      <CardContent>
        {isAdmin ? (
          <Select value={selectedBranch} onValueChange={onBranchChange}>
            <SelectTrigger aria-label="Filter by branch" className="mb-3">
              <SelectValue placeholder="Select Branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branchOptions.map((branch) => (
                <SelectItem key={branch.id} value={String(branch.id)}>{branch.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="mb-3 flex items-center gap-2 rounded-md border bg-muted px-3 py-2 text-sm font-medium text-foreground">
            <Building2 className="h-4 w-4 text-slate-600 shrink-0" aria-hidden="true" />
            {ownBranchName}
          </div>
        )}

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" aria-hidden="true" />
          <Input
            className="pl-9"
            aria-label="Search tenant"
            placeholder="Search Tenant..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        <div className="space-y-1.5 max-h-[50vh] overflow-y-auto">
          {tenants.map((tenant) => {
            const room = rooms.find((item) => Number(item.id) === Number(tenant.roomId));
            return (
              <button
                key={tenant.id.toString()}
                type="button"
                onClick={() => onSelectTenant(tenant.id.toString())}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-all border ${
                  Number(selectedTenantId) === Number(tenant.id)
                    ? "bg-blue-100 text-blue-700 border-blue-300"
                    : "bg-white text-gray-800 border-transparent hover:bg-gray-100"
                }`}
              >
                <div className="font-medium">
                  {tenant.name}
                  {tenant.tenantStay === "DAILY" && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">Daily</span>
                  )}
                </div>
                <div className="text-xs text-slate-600">{room?.roomNumber} · {tenant.phone}</div>
              </button>
            );
          })}
          {tenants.length === 0 && <p className="text-xs text-slate-600 text-center py-4">No active tenants</p>}
        </div>
      </CardContent>
    </Card>
  );
}
