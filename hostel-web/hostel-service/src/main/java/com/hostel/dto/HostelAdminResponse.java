package com.hostel.dto;

import java.util.Set;

import lombok.Data;

/**
 * Combined view of a Hostel + its assigned Admin, used by the merged
 * SuperAdmin "Hostels" screen (replaces the separate Hostels and Admins
 * pages/routes).
 */
@Data
public class HostelAdminResponse {

    // ── Hostel fields ────────────────────────────────────────────────
    private Integer id;
    private String  name;
    private String  address;
    private String  city;
    private String  status;
    private Long    branchCount;
    private Integer planId;
    private String  planName;
    private Long    totalRooms;
    private Long    totalBeds;
    private Long    occupiedBeds;
    /** Bed capacity set at creation time (distinct from totalBeds, which is the actual room/bed count). */
    private Integer capacityBeds;
    /** Subscription duration in months — 1, 3, or 12. */
    private Integer durationMonths;
    /** URL of the uploaded supporting document (registration certificate, agreement, etc.), if any. */
    private String  documentUrl;
    /**
     * Price per bed (INR), set directly by SUPER_ADMIN on this screen —
     * independent of planId/planName above. Frontend computes
     * "Total Price" as capacityBeds * bedPrice.
     */
    private Integer bedPrice;

    // ── Admin fields (null if this hostel has no admin assigned yet) ──
    private Integer adminId;
    private String  adminName;
    private String  adminPhone;
    private String  adminEmail;
    private boolean adminActive;
    private Set<String> permissions;

    public static HostelAdminResponse fromHostel(HostelResponse h) {
        HostelAdminResponse dto = new HostelAdminResponse();
        dto.setId(h.getId());
        dto.setName(h.getName());
        dto.setAddress(h.getAddress());
        dto.setCity(h.getCity());
        dto.setStatus(h.getStatus());
        dto.setBranchCount(h.getBranchCount());
        dto.setPlanId(h.getPlanId());
        dto.setPlanName(h.getPlanName());
        dto.setTotalRooms(h.getTotalRooms());
        dto.setTotalBeds(h.getTotalBeds());
        dto.setOccupiedBeds(h.getOccupiedBeds());
        dto.setCapacityBeds(h.getCapacityBeds());
        dto.setDurationMonths(h.getDurationMonths());
        dto.setDocumentUrl(h.getDocumentUrl());
        dto.setBedPrice(h.getBedPrice());
        return dto;
    }
}