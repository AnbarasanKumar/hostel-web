import { useCallback } from "react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { addEBReading, fetchAllPages, getEBReadings, sendEBBillWhatsApp } from "@/lib/store";
import type { EBReading, Room } from "@/lib/types";
import { naturalCompare, PAGE_ALL } from "@/components/eb/ebHelpers";

interface UseEBReadingFileActionsOptions {
  filteredRooms: Room[];
  exportRooms: Room[];
  isRoomMode: boolean;
  formFlatId: string;
  selectedRoomId: string;
  month: number;
  year: number;
  getRateForRoom: (roomId: string | number) => number;
  defaultRate: number | "";
  onUploadComplete: () => void;
}

export function useEBReadingFileActions({
  filteredRooms,
  exportRooms,
  isRoomMode,
  formFlatId,
  selectedRoomId,
  month,
  year,
  getRateForRoom,
  defaultRate,
  onUploadComplete,
}: UseEBReadingFileActionsOptions) {
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;
      const workbook = XLSX.read(await file.arrayBuffer());
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData: any[] = XLSX.utils.sheet_to_json(sheet);
      let savedCount = 0;
      let skippedCount = 0;
      const savedRoomNumbers = new Set<string>();

      for (const row of jsonData) {
        const room = filteredRooms.find(r => r.roomNumber === String(row.RoomNumber));
        if (!room) { skippedCount++; continue; }
        const prev = Number(row.Previous ?? 0);
        const curr = Number(row.Current ?? 0);
        const acPrev = Number(row.AcPrevious ?? 0);
        const acCurr = Number(row.AcCurrent ?? 0);
        const rowRate = Number(row.EbRate);
        const ebRate = !isNaN(rowRate) && rowRate > 0 ? rowRate : getRateForRoom(room.id);
        if (curr < prev) { toast.error(`Invalid reading for Room ${row.RoomNumber}`); skippedCount++; continue; }
        if (!row.Current && row.Current !== 0) { skippedCount++; continue; }

        const rowIsAc = !isRoomMode && room.hostelType === "AC";
        await addEBReading({
          roomId: room.id,
          flatId: formFlatId && formFlatId !== "all" ? Number(formFlatId) : undefined,
          branchId: room.unitId != null ? Number(room.unitId) : undefined,
          month,
          year,
          previousReading: prev,
          currentReading: curr,
          acPreviousReading: rowIsAc ? acPrev : 0,
          acCurrentReading: rowIsAc ? acCurr : 0,
          ebRate,
          isCheckout: false,
        });
        savedCount++;
        savedRoomNumbers.add(room.roomNumber);
      }

      if (savedCount > 0) {
        toast.success(`${savedCount} reading${savedCount > 1 ? "s" : ""} saved` +
          (skippedCount > 0 ? ` (${skippedCount} skipped)` : "") +
          " — sending WhatsApp bills...");
        let sentCount = 0;
        const failedRooms: string[] = [];
        for (const roomNumber of savedRoomNumbers) {
          try {
            await sendEBBillWhatsApp(roomNumber);
            sentCount++;
          } catch (err: any) {
            const msg = err?.response?.data?.error || err?.message || "";
            failedRooms.push(msg.includes("Channel not found")
              ? `${roomNumber} (not joined sandbox)`
              : roomNumber);
          }
        }
        if (sentCount > 0) toast.success(`WhatsApp sent to ${sentCount} room${sentCount > 1 ? "s" : ""}`);
        if (failedRooms.length > 0) toast.warning(`WhatsApp failed for: ${failedRooms.join(", ")}`);
      } else {
        toast.warning("No valid readings found in the file");
      }
      onUploadComplete();
      e.currentTarget.value = "";
    } catch (err) {
      console.error(err);
      toast.error("Failed to process Excel");
    }
  }, [filteredRooms, formFlatId, getRateForRoom, isRoomMode, month, onUploadComplete, year]);

  const handleDownloadExcel = useCallback(async () => {
    try {
      const latestReadings = await fetchAllPages<EBReading>(getEBReadings, PAGE_ALL);
      const roomsToExport = exportRooms
        .filter(r => selectedRoomId === "all" || String(r.id) === String(selectedRoomId))
        .sort((a, b) => naturalCompare(a.roomNumber, b.roomNumber));
      const data = roomsToExport.map(room => {
        let lastReading: EBReading | undefined;
        const roomReadings = latestReadings
          .filter(r => r.roomId === room.id)
          .sort((a, b) => b.year !== a.year ? b.year - a.year : b.month - a.month);
        if (roomReadings.length > 0) {
          lastReading = roomReadings.reduce((max, r) =>
            Number(r.currentReading ?? 0) > Number(max.currentReading ?? 0) ? r : max);
        } else if (room.flatId) {
          const flatReadings = latestReadings
            .filter(r => r.flatId === room.flatId)
            .sort((a, b) => b.year !== a.year ? b.year - a.year : b.month - a.month);
          if (flatReadings.length > 0) {
            lastReading = flatReadings.reduce((max, r) =>
              Number(r.currentReading ?? 0) > Number(max.currentReading ?? 0) ? r : max);
          }
        }
        const lastRate = lastReading?.ebRate ?? (typeof defaultRate === "number" ? defaultRate : 13);
        const base = { RoomNumber: room.roomNumber, Previous: lastReading?.currentReading ?? 0, Current: "" };
        if (isRoomMode) return { ...base, EbRate: lastRate };
        return {
          ...base,
          AcPrevious: room.hostelType === "AC" ? (lastReading?.acCurrentReading ?? 0) : "-",
          AcCurrent: room.hostelType === "AC" ? "" : "-",
          EbRate: lastRate,
        };
      });
      const worksheet = XLSX.utils.json_to_sheet(data);
      worksheet["!cols"] = isRoomMode
        ? [{ wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 10 }]
        : [{ wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 10 }];
      const output = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(output, worksheet, "EB Readings");
      XLSX.writeFile(output, `EB_Readings_${month}_${year}.xlsx`);
      toast.success("Excel downloaded");
    } catch {
      toast.error("Failed to download Excel");
    }
  }, [defaultRate, exportRooms, isRoomMode, month, selectedRoomId, year]);

  return { handleFileUpload, handleDownloadExcel };
}
