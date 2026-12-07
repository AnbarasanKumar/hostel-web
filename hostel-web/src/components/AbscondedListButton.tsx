import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose,
} from "@/components/ui/dialog";
import { ShieldX, X } from "lucide-react";
import AbscondedListPanel from "@/components/AbscondedListPanel";

const AbscondedListButton = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="tn-btn-outline" onClick={() => setOpen(true)}>
        <ShieldX size={16} className="shrink-0" aria-hidden="true" /> Absconded List
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[1040px] w-[calc(100vw-24px)] max-h-[82vh] overflow-hidden rounded-xl p-0 [&>button]:hidden">
          <div className="relative max-h-[82vh] overflow-y-auto p-4">
            <DialogClose asChild>
              <button
                type="button"
                aria-label="Close"
                className="absolute right-3 top-3 z-10 rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4 shrink-0" />
              </button>
            </DialogClose>

            <AbscondedListPanel
              active={open}
              renderHeader={(total) => (
                <DialogHeader className="space-y-0.5 pr-8">
                  <DialogTitle className="flex items-center gap-2 text-base text-orange-700">
                    <ShieldX className="h-4 w-4 shrink-0" /> Absconded Tenants
                    <span className="text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200 rounded-full px-2 py-0.5">
                      {total}
                    </span>
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Absconded tenants across all hostel admins and branches.
                  </DialogDescription>
                </DialogHeader>
              )}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AbscondedListButton;
