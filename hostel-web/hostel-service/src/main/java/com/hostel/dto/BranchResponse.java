package com.hostel.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
public class BranchResponse {

    private Integer id;
    private String  unitName;
    private String  location;
    private String  phone;            // ← branch contact number
    private Integer hostelId;         // ← parent hostel id
    private String  hostelName;       // ← parent hostel name

    // ─── NEW: this branch's share of the parent hostel's total
    // capacityBeds (null = no individual cap set for this branch —
    // see Branch.capacityBeds / BranchServiceImpl for the validation
    // that keeps every branch's allocation within the hostel total). ──
    private Integer capacityBeds;

    // ─── NEW: live counts, so the Branches screen can show e.g.
    // "18/20 beds used" against this branch's capacityBeds (or against
    // the hostel's total, when this branch has no individual cap). ──
    private Long roomCount;
    private Long bedCount;
    // ─── NEW: of those bedCount beds, how many are currently occupied —
    // reuses BedRepository.occupiedBedsByBranch's counting logic as a
    // subquery, same pattern as bedCount above. ──────────────────────
    private Long occupiedBedCount;
    // ─────────────────────────────────────────────────────────

    // Convenience constructor used by JPQL projections (without hostel info)
    public BranchResponse(Integer id, String unitName, String location, String phone) {
        this.id = id;
        this.unitName = unitName;
        this.location = location;
        this.phone = phone;
    }

    // Convenience constructor — with hostel info, no capacity/counts (kept
    // for any call site not yet updated to the full projection below).
    public BranchResponse(Integer id, String unitName, String location, String phone,
                           Integer hostelId, String hostelName) {
        this.id = id;
        this.unitName = unitName;
        this.location = location;
        this.phone = phone;
        this.hostelId = hostelId;
        this.hostelName = hostelName;
    }

    // Full projection constructor — hostel info + capacityBeds + live
    // room/bed/occupied counts. Used by BranchRepository's *Projected queries.
    public BranchResponse(Integer id, String unitName, String location, String phone,
                           Integer hostelId, String hostelName, Integer capacityBeds,
                           Long roomCount, Long bedCount, Long occupiedBedCount) {
        this.id = id;
        this.unitName = unitName;
        this.location = location;
        this.phone = phone;
        this.hostelId = hostelId;
        this.hostelName = hostelName;
        this.capacityBeds = capacityBeds;
        this.roomCount = roomCount;
        this.bedCount = bedCount;
        this.occupiedBedCount = occupiedBedCount;
    }
}