package com.hostel.controller;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.hostel.dto.TenantEBBillDTO;
import com.hostel.entity.Room;
import com.hostel.entity.Tenant;
import com.hostel.repository.RoomRepository;
import com.hostel.repository.TenantRepository;
import com.hostel.response.ApiResponse;
import com.hostel.service.EBReadingService;
import com.hostel.service.WhatsAppService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/whatsapp")
@RequiredArgsConstructor
public class WhatsAppController {

    private final EBReadingService billingService;
    private final WhatsAppService  whatsAppService;
    private final TenantRepository tenantRepository;
    private final RoomRepository   roomRepository;

    /* ============================================================
       SEND EB BILL
       ─────────────────────────────────────────────────────────────
       Frontend sends: { "roomNumber": "F1-HALL" }

       Logic:
         1. Find room by roomNumber
         2. If room belongs to a flat  → flat-wise bill
            (calculateTenantWiseBillByFlat)
         3. If room is standalone      → room-wise bill
            (calculateTenantWiseBill / calculateTenantWiseBillByRoom)
    ============================================================ */
    @PostMapping("/send-eb-bill")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<ApiResponse<Void>> sendEBBill(
            @RequestBody Map<String, String> body) {

        String roomNumber = body.get("roomNumber");
        String flatIdStr  = body.get("flatId");

        // ── CASE 1: flatId provided directly (future use) ─────────────────────
        if (flatIdStr != null && !flatIdStr.isBlank()) {
            return sendFlatBill(Integer.parseInt(flatIdStr), null);
        }

        // ── CASE 2: roomNumber provided ───────────────────────────────────────
        if (roomNumber == null || roomNumber.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Provide roomNumber or flatId"));
        }

        Room room = roomRepository.findByRoomNumber(roomNumber).orElse(null);

        if (room == null) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Room not found: " + roomNumber));
        }

        // ── FLAT ROOM: resolve flat and send flat-wise bill ───────────────────
        if (room.getFlat() != null) {
            return sendFlatBill(room.getFlat().getId(),
                                room.getFlat().getFlatNumber());
        }

        // ── STANDALONE ROOM: send room-wise bill ──────────────────────────────
        return sendRoomBill(room, roomNumber);
    }

    /* ============================================================
       FLAT-WISE BILL
    ============================================================ */
    private ResponseEntity<ApiResponse<Void>> sendFlatBill(
            Integer flatId, String flatNumber) {

        List<TenantEBBillDTO> tenantBills =
                billingService.calculateTenantWiseBillByFlat(flatId);

        if (tenantBills.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(
                            "No tenants or EB reading found for flat " +
                            (flatNumber != null ? flatNumber : "ID=" + flatId)));
        }

        // Resolve flatNumber from bills if not passed in
        if (flatNumber == null || flatNumber.isBlank()) {
            flatNumber = tenantBills.stream()
                    .map(TenantEBBillDTO::getFlatNumber)
                    .filter(f -> f != null && !f.isBlank())
                    .findFirst()
                    .orElse("Flat " + flatId);
        }

        double flatPrevReading      = tenantBills.stream().mapToDouble(TenantEBBillDTO::getPreviousReading).min().orElse(0.0);
        double flatCurrReading      = tenantBills.stream().mapToDouble(TenantEBBillDTO::getCurrentReading).max().orElse(0.0);
        double totalUnitsAllTenants = tenantBills.stream().mapToDouble(TenantEBBillDTO::getTotalUnits).sum();
        double totalAmount          = tenantBills.stream().mapToDouble(TenantEBBillDTO::getAmount).sum();

        // Group by room for multi-room flats
        Map<String, List<TenantEBBillDTO>> byRoom = tenantBills.stream()
                .collect(Collectors.groupingBy(
                        b -> b.getRoomNumber() != null ? b.getRoomNumber() : "Unknown",
                        Collectors.toList()));

        StringBuilder tenantShareText = new StringBuilder();

        for (Map.Entry<String, List<TenantEBBillDTO>> entry : byRoom.entrySet()) {
            String                roomNum   = entry.getKey();
            List<TenantEBBillDTO> roomBills = entry.getValue();

            if (byRoom.size() > 1) {
                tenantShareText.append("📍 *").append(roomNum).append("*\n");
            }

            for (TenantEBBillDTO bill : roomBills) {
                Tenant tenant = tenantRepository.findById(bill.getTenantId()).orElse(null);
                String name   = (tenant != null) ? tenant.getName() : "Tenant " + bill.getTenantId();

                tenantShareText
                        .append("  👤 ").append(name).append("\n")
                        .append("     Meter  : ").append(whole(bill.getPreviousReading()))
                        .append(" → ").append(whole(bill.getCurrentReading())).append("\n");

                if (bill.getAcUnits() > 0) {
                    tenantShareText
                            .append("     Normal : ").append(whole(bill.getNormalUnits())).append(" units")
                            .append("  |  AC : ").append(whole(bill.getAcUnits())).append(" units\n");
                } else {
                    tenantShareText
                            .append("     Units  : ").append(whole(bill.getTotalUnits())).append("\n");
                }

                tenantShareText
                        .append("     *Amount : ₹").append(whole(bill.getAmount())).append("*\n\n");
            }
        }

        String message =
                "*EB BILL DETAILS*\n\n" +
                "🏠 Flat           : " + flatNumber + "\n\n" +
                "Previous Reading    : " + whole(flatPrevReading)      + "\n" +
                "Current Reading : " + whole(flatCurrReading)      + "\n" +
                "Total Units     : " + whole(totalUnitsAllTenants) + "\n" +
                "Total Amount    : ₹" + whole(totalAmount)         + "\n\n" +
                "*Tenant-wise Share:*\n" +
                tenantShareText +
                "✅ Please pay on time.\n" +
                "Thank you 🙏";

        return sendToAll(tenantBills, message, flatNumber);
    }

    /* ============================================================
       ROOM-WISE BILL  (standalone room, no flat)
    ============================================================ */
    private ResponseEntity<ApiResponse<Void>> sendRoomBill(
            Room room, String roomNumber) {

        List<TenantEBBillDTO> tenantBills =
                billingService.calculateTenantWiseBillByRoom(room.getId());

        if (tenantBills.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(
                            "No tenants or EB reading found for room " + roomNumber));
        }

        double roomPrevReading = tenantBills.stream().mapToDouble(TenantEBBillDTO::getPreviousReading).min().orElse(0.0);
        double roomCurrReading = tenantBills.stream().mapToDouble(TenantEBBillDTO::getCurrentReading).max().orElse(0.0);
        double totalUnits      = tenantBills.stream().mapToDouble(TenantEBBillDTO::getTotalUnits).sum();
        double totalAmount     = tenantBills.stream().mapToDouble(TenantEBBillDTO::getAmount).sum();

        StringBuilder tenantShareText = new StringBuilder();

        for (TenantEBBillDTO bill : tenantBills) {
            Tenant tenant = tenantRepository.findById(bill.getTenantId()).orElse(null);
            String name   = (tenant != null) ? tenant.getName() : "Tenant " + bill.getTenantId();

            tenantShareText
                    .append("  👤 ").append(name).append("\n")
                    .append("     Meter  : ").append(whole(bill.getPreviousReading()))
                    .append(" → ").append(whole(bill.getCurrentReading())).append("\n");

            if (bill.getAcUnits() > 0) {
                tenantShareText
                        .append("     Normal : ").append(whole(bill.getNormalUnits())).append(" units")
                        .append("  |  AC : ").append(whole(bill.getAcUnits())).append(" units\n");
            } else {
                tenantShareText
                        .append("     Units  : ").append(whole(bill.getTotalUnits())).append("\n");
            }

            tenantShareText
                    .append("     *Amount : ₹").append(whole(bill.getAmount())).append("*\n\n");
        }

        String message =
                "*EB BILL DETAILS*\n\n" +
                "🏠 Room           : " + roomNumber + "\n\n" +
                "Last Reading    : " + whole(roomPrevReading) + "\n" +
                "Current Reading : " + whole(roomCurrReading) + "\n" +
                "Total Units     : " + whole(totalUnits)      + "\n" +
                "Total Amount    : ₹" + whole(totalAmount)    + "\n\n" +
                "*Tenant-wise Share:*\n" +
                tenantShareText +
                "✅ Please pay on time.\n" +
                "Thank you 🙏";

        return sendToAll(tenantBills, message, roomNumber);
    }

    /* ============================================================
       COMMON — send message to all tenants in the bill list
    ============================================================ */
    private ResponseEntity<ApiResponse<Void>> sendToAll(
            List<TenantEBBillDTO> bills, String message, String label) {

        int sentCount = 0;

        for (TenantEBBillDTO bill : bills) {
            Tenant tenant = tenantRepository.findById(bill.getTenantId()).orElse(null);

            if (tenant == null || tenant.getPhone() == null || tenant.getPhone().isBlank())
                continue;

            whatsAppService.sendMessage(tenant.getPhone(), message);
            sentCount++;
        }

        if (sentCount == 0) {
            return ResponseEntity.ok(
                    ApiResponse.success(
                            "Bills calculated but no phone numbers found for " + label));
        }

        return ResponseEntity.ok(
                ApiResponse.success(
                        "WhatsApp EB bills sent to " + sentCount + " tenant(s) in " + label));
    }

    /* ============================================================
       UTILITY — whole number string, no decimals
         185.77 → "186"
         14.29  → "14"
         325.0  → "325"
    ============================================================ */
    private String whole(double val) {
        return String.valueOf(Math.round(val));
    }
}