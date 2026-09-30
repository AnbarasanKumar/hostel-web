// import { useEffect, useMemo, useState } from "react";
// import { getHostels, getBranches, getBusinessModel, saveBusinessModel } from "@/lib/store";
// import { Hostel, Branch, BusinessModel, EbCalculationMode } from "@/lib/types";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
// import {
//   Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
// } from "@/components/ui/select";
// import { toast } from "sonner";
// import { Building, Zap, Loader2 } from "lucide-react";

// // NEW: Business Model — mode selector between the existing (Extract)
// // EB calculation and the new Approximate calculation, independently
// // for Room and Flat, per branch. See backend
// // EBReadingServiceImpl "APPROXIMATE (BUSINESS MODEL)" section.

// const EMPTY_MODEL = (branchId: number): BusinessModel => ({
//   branchId,
//   roomEbMode: "EXTRACT",
//   roomApproximateEbRate: null,
//   flatEbMode: "EXTRACT",
//   flatApproximateEbAmount: null,
// });

// export default function BusinessModelPage() {
//   const [hostels, setHostels] = useState<Hostel[]>([]);
//   const [branches, setBranches] = useState<Branch[]>([]);
//   const [hostelId, setHostelId] = useState<number | null>(null);
//   const [branchId, setBranchId] = useState<number | null>(null);

//   const [model, setModel] = useState<BusinessModel | null>(null);
//   const [loading, setLoading] = useState(false);
//   const [saving, setSaving] = useState(false);

//   useEffect(() => {
//     (async () => {
//       try {
//         const [h, b] = await Promise.all([
//           getHostels(0, 200),
//           getBranches(0, 500),
//         ]);
//         setHostels(h.content);
//         setBranches(b.content);
//       } catch {
//         toast.error("Failed to load hostels/branches");
//       }
//     })();
//   }, []);

//   const branchesForHostel = useMemo(
//     () => branches.filter((b) => Number(b.hostelId) === Number(hostelId)),
//     [branches, hostelId]
//   );

//   useEffect(() => {
//     setBranchId(null);
//     setModel(null);
//   }, [hostelId]);

//   useEffect(() => {
//     if (!branchId) return;
//     setLoading(true);
//     getBusinessModel(branchId)
//       .then((m) => setModel(m))
//       .catch(() => {
//         toast.error("Failed to load business model");
//         setModel(EMPTY_MODEL(branchId));
//       })
//       .finally(() => setLoading(false));
//   }, [branchId]);

//   const handleSave = async () => {
//     if (!model || !branchId) return;

//     if (model.roomEbMode === "APPROXIMATE" &&
//         (!model.roomApproximateEbRate || model.roomApproximateEbRate <= 0)) {
//       toast.error("Enter a valid EB rate for Approximate Room EB");
//       return;
//     }
//     if (model.flatEbMode === "APPROXIMATE" &&
//         (!model.flatApproximateEbAmount || model.flatApproximateEbAmount <= 0)) {
//       toast.error("Enter a valid fixed EB amount for Approximate Flat EB");
//       return;
//     }

//     setSaving(true);
//     try {
//       const saved = await saveBusinessModel({
//         branchId,
//         roomEbMode: model.roomEbMode,
//         roomApproximateEbRate: model.roomEbMode === "APPROXIMATE" ? model.roomApproximateEbRate : null,
//         flatEbMode: model.flatEbMode,
//         flatApproximateEbAmount: model.flatEbMode === "APPROXIMATE" ? model.flatApproximateEbAmount : null,
//       });
//       setModel(saved);
//       toast.success("Business model saved successfully");
//     } catch (e: any) {
//       toast.error(e?.response?.data?.message ?? "Failed to save business model");
//     } finally {
//       setSaving(false);
//     }
//   };

//   const setRoomMode = (mode: EbCalculationMode) =>
//     setModel((m) => (m ? { ...m, roomEbMode: mode } : m));

//   const setFlatMode = (mode: EbCalculationMode) =>
//     setModel((m) => (m ? { ...m, flatEbMode: mode } : m));

//   return (
//     <div className="p-4 md:p-6 space-y-6 max-w-3xl mx-auto">
//       <div className="flex items-center gap-3">
//         <div className="h-10 w-10 rounded-full bg-violet-50 flex items-center justify-center">
//           <Zap className="h-5 w-5 text-violet-600" />
//         </div>
//         <div>
//           <h1 className="text-xl font-bold leading-none">Business Model</h1>
//           <p className="text-sm text-muted-foreground mt-1">EB calculation configuration</p>
//         </div>
//       </div>

//       <Card>
//         <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
//           <div className="space-y-1.5">
//             <Label>Hostel</Label>
//             <Select
//               value={hostelId != null ? String(hostelId) : undefined}
//               onValueChange={(v) => setHostelId(Number(v))}
//             >
//               <SelectTrigger>
//                 <SelectValue placeholder="Select hostel" />
//               </SelectTrigger>
//               <SelectContent>
//                 {hostels.map((h) => (
//                   <SelectItem key={h.id} value={String(h.id)}>{h.name}</SelectItem>
//                 ))}
//               </SelectContent>
//             </Select>
//           </div>

//           <div className="space-y-1.5">
//             <Label>Branch</Label>
//             <Select
//               value={branchId != null ? String(branchId) : undefined}
//               onValueChange={(v) => setBranchId(Number(v))}
//               disabled={!hostelId}
//             >
//               <SelectTrigger>
//                 <SelectValue placeholder={hostelId ? "Select branch" : "Select hostel first"} />
//               </SelectTrigger>
//               <SelectContent>
//                 {branchesForHostel.map((b) => (
//                   <SelectItem key={b.id} value={String(b.id)}>{b.unitName}</SelectItem>
//                 ))}
//               </SelectContent>
//             </Select>
//           </div>
//         </CardContent>
//       </Card>

//       {loading && (
//         <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
//           <Loader2 className="h-4 w-4 animate-spin" /> Loading…
//         </div>
//       )}

//       {!loading && model && (
//         <>
//           <Card>
//             <CardHeader className="pb-3">
//               <CardTitle className="text-base flex items-center gap-2">
//                 <Building className="h-4 w-4 text-indigo-500" /> Room EB Model
//               </CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-4">
//               <RadioGroup value={model.roomEbMode} onValueChange={(v) => setRoomMode(v as EbCalculationMode)}>
//                 <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
//                   <RadioGroupItem value="EXTRACT" id="room-extract" className="mt-1" />
//                   <div>
//                     <div className="font-medium text-sm">Extract Room EB</div>
//                     <div className="text-xs text-muted-foreground">
//                       Use actual/existing EB reading calculation
//                     </div>
//                   </div>
//                 </label>
//                 <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
//                   <RadioGroupItem value="APPROXIMATE" id="room-approx" className="mt-1" />
//                   <div>
//                     <div className="font-medium text-sm">Approximate Room EB</div>
//                     <div className="text-xs text-muted-foreground">
//                       Calculate EB based on tenant occupancy days
//                     </div>
//                   </div>
//                 </label>
//               </RadioGroup>

//               {model.roomEbMode === "APPROXIMATE" && (
//                 <div className="space-y-1.5 max-w-xs">
//                   <Label>EB Rate (₹ / unit)</Label>
//                   <Input
//                     type="number"
//                     min="0"
//                     step="0.01"
//                     value={model.roomApproximateEbRate ?? ""}
//                     onChange={(e) =>
//                       setModel((m) => (m ? { ...m, roomApproximateEbRate: e.target.value === "" ? null : Number(e.target.value) } : m))
//                     }
//                     placeholder="e.g. 13.00"
//                   />
//                 </div>
//               )}
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="pb-3">
//               <CardTitle className="text-base flex items-center gap-2">
//                 <Building className="h-4 w-4 text-teal-500" /> Flat EB Model
//               </CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-4">
//               <RadioGroup value={model.flatEbMode} onValueChange={(v) => setFlatMode(v as EbCalculationMode)}>
//                 <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
//                   <RadioGroupItem value="EXTRACT" id="flat-extract" className="mt-1" />
//                   <div>
//                     <div className="font-medium text-sm">Extract Flat EB</div>
//                     <div className="text-xs text-muted-foreground">
//                       Use actual/existing Flat EB reading calculation
//                     </div>
//                   </div>
//                 </label>
//                 <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
//                   <RadioGroupItem value="APPROXIMATE" id="flat-approx" className="mt-1" />
//                   <div>
//                     <div className="font-medium text-sm">Approximate Flat EB</div>
//                     <div className="text-xs text-muted-foreground">
//                       Apply configured fixed EB amount
//                     </div>
//                   </div>
//                 </label>
//               </RadioGroup>

//               {model.flatEbMode === "APPROXIMATE" && (
//                 <div className="space-y-1.5 max-w-xs">
//                   <Label>Fixed EB Amount (₹)</Label>
//                   <Input
//                     type="number"
//                     min="0"
//                     step="0.01"
//                     value={model.flatApproximateEbAmount ?? ""}
//                     onChange={(e) =>
//                       setModel((m) => (m ? { ...m, flatApproximateEbAmount: e.target.value === "" ? null : Number(e.target.value) } : m))
//                     }
//                     placeholder="e.g. 500.00"
//                   />
//                 </div>
//               )}
//             </CardContent>
//           </Card>

//           <div className="flex justify-end">
//             <Button onClick={handleSave} disabled={saving}>
//               {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
//               Save Business Model
//             </Button>
//           </div>
//         </>
//       )}
//     </div>
//   );
// }











































































import { useEffect, useState } from "react";
import { getHostels, getBusinessModel, saveBusinessModel } from "@/lib/store";
import { Hostel, BusinessModel, EbCalculationMode } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Building, Zap, Loader2 } from "lucide-react";

// NEW: Business Model — mode selector between the existing (Extract)
// EB calculation and the new Approximate calculation, independently
// for Room and Flat, per HOSTEL (applies across all of that hostel's
// branches). See backend EBReadingServiceImpl "APPROXIMATE (BUSINESS
// MODEL)" section.

const EMPTY_MODEL = (hostelId: number): BusinessModel => ({
  hostelId,
  roomEbMode: "EXTRACT",
  roomApproximateEbRate: null,
  flatEbMode: "EXTRACT",
  flatApproximateEbAmount: null,
});

export default function BusinessModelPage() {
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [hostelId, setHostelId] = useState<number | null>(null);

  const [model, setModel] = useState<BusinessModel | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const h = await getHostels(0, 200);
        setHostels(h.content);
      } catch {
        toast.error("Failed to load hostels");
      }
    })();
  }, []);

  useEffect(() => {
    if (!hostelId) {
      setModel(null);
      return;
    }
    setLoading(true);
    getBusinessModel(hostelId)
      .then((m) => setModel(m))
      .catch(() => {
        toast.error("Failed to load business model");
        setModel(EMPTY_MODEL(hostelId));
      })
      .finally(() => setLoading(false));
  }, [hostelId]);

  const handleSave = async () => {
    if (!model || !hostelId) return;

    if (model.roomEbMode === "APPROXIMATE" &&
        (!model.roomApproximateEbRate || model.roomApproximateEbRate <= 0)) {
      toast.error("Enter a valid EB rate for Approximate Room EB");
      return;
    }
    if (model.flatEbMode === "APPROXIMATE" &&
        (!model.flatApproximateEbAmount || model.flatApproximateEbAmount <= 0)) {
      toast.error("Enter a valid fixed EB amount for Approximate Flat EB");
      return;
    }

    setSaving(true);
    try {
      const saved = await saveBusinessModel({
        hostelId,
        roomEbMode: model.roomEbMode,
        roomApproximateEbRate: model.roomEbMode === "APPROXIMATE" ? model.roomApproximateEbRate : null,
        flatEbMode: model.flatEbMode,
        flatApproximateEbAmount: model.flatEbMode === "APPROXIMATE" ? model.flatApproximateEbAmount : null,
      });
      setModel(saved);
      toast.success("Business model saved successfully");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to save business model");
    } finally {
      setSaving(false);
    }
  };

  const setRoomMode = (mode: EbCalculationMode) =>
    setModel((m) => (m ? { ...m, roomEbMode: mode } : m));

  const setFlatMode = (mode: EbCalculationMode) =>
    setModel((m) => (m ? { ...m, flatEbMode: mode } : m));

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-violet-50 flex items-center justify-center">
          <Zap className="h-5 w-5 text-violet-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold leading-none">Business Model</h1>
          <p className="text-sm text-muted-foreground mt-1">EB calculation configuration</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 space-y-1.5 max-w-sm">
          <Label>Hostel</Label>
          <Select
            value={hostelId != null ? String(hostelId) : undefined}
            onValueChange={(v) => setHostelId(Number(v))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select hostel" />
            </SelectTrigger>
            <SelectContent>
              {hostels.map((h) => (
                <SelectItem key={h.id} value={String(h.id)}>{h.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground pt-1">
            This configuration applies to every branch under the selected hostel.
          </p>
        </CardContent>
      </Card>

      {loading && (
        <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      )}

      {!loading && model && (
        <>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Building className="h-4 w-4 text-indigo-500" /> Room EB Model
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <RadioGroup value={model.roomEbMode} onValueChange={(v) => setRoomMode(v as EbCalculationMode)}>
                <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                  <RadioGroupItem value="EXTRACT" id="room-extract" className="mt-1" />
                  <div>
                    <div className="font-medium text-sm">Extract Room EB</div>
                    <div className="text-xs text-muted-foreground">
                      Use actual/existing EB reading calculation
                    </div>
                  </div>
                </label>
                <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                  <RadioGroupItem value="APPROXIMATE" id="room-approx" className="mt-1" />
                  <div>
                    <div className="font-medium text-sm">Approximate Room EB</div>
                    <div className="text-xs text-muted-foreground">
                      Calculate EB based on tenant occupancy days
                    </div>
                  </div>
                </label>
              </RadioGroup>

              {model.roomEbMode === "APPROXIMATE" && (
                <div className="space-y-1.5 max-w-xs">
                  <Label>EB Rate (₹ / unit)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={model.roomApproximateEbRate ?? ""}
                    onChange={(e) =>
                      setModel((m) => (m ? { ...m, roomApproximateEbRate: e.target.value === "" ? null : Number(e.target.value) } : m))
                    }
                    placeholder="e.g. 13.00"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Building className="h-4 w-4 text-teal-500" /> Flat EB Model
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <RadioGroup value={model.flatEbMode} onValueChange={(v) => setFlatMode(v as EbCalculationMode)}>
                <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                  <RadioGroupItem value="EXTRACT" id="flat-extract" className="mt-1" />
                  <div>
                    <div className="font-medium text-sm">Extract Flat EB</div>
                    <div className="text-xs text-muted-foreground">
                      Use actual/existing Flat EB reading calculation
                    </div>
                  </div>
                </label>
                <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                  <RadioGroupItem value="APPROXIMATE" id="flat-approx" className="mt-1" />
                  <div>
                    <div className="font-medium text-sm">Approximate Flat EB</div>
                    <div className="text-xs text-muted-foreground">
                      Apply configured fixed EB amount
                    </div>
                  </div>
                </label>
              </RadioGroup>

              {model.flatEbMode === "APPROXIMATE" && (
                <div className="space-y-1.5 max-w-xs">
                  <Label>Fixed EB Amount (₹)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={model.flatApproximateEbAmount ?? ""}
                    onChange={(e) =>
                      setModel((m) => (m ? { ...m, flatApproximateEbAmount: e.target.value === "" ? null : Number(e.target.value) } : m))
                    }
                    placeholder="e.g. 500.00"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Business Model
            </Button>
          </div>
        </>
      )}
    </div>
  );
}