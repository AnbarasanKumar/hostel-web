package com.hostel.dto;

import com.hostel.entity.HostelStatus;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HostelResponse {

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
    // ── Bed capacity set at creation, subscription duration, and an
    // optional supporting document — distinct from totalBeds above,
    // which is the COUNT of actual beds under this hostel's rooms. ──
    private Integer capacityBeds;
    private Integer durationMonths;
    private String  documentUrl;
    // ── Price per bed (INR), set directly on the Hostel + Admin form —
    // independent of planId/planName above. The frontend computes
    // "Total Price" as capacityBeds * bedPrice. ──
    private Integer bedPrice;

    public HostelResponse(Integer id, String name, String address) {
        this.id = id;
        this.name = name;
        this.address = address;
        this.branchCount = 0L;
    }

    public HostelResponse(Integer id, String name, String address, Long branchCount) {
        this.id = id;
        this.name = name;
        this.address = address;
        this.branchCount = branchCount;
    }

    // Full projection constructor — used by findAllProjected / findByIdProjected.
    // NOTE: if these projection queries live in HostelRepository as JPQL
    // "new HostelResponse(...)" constructor expressions, add `h.bedPrice`
    // as the final constructor argument there to match this signature.
    public HostelResponse(Integer id, String name, String address, String city,
                           HostelStatus status, Long branchCount, Integer planId, String planName,
                           Long totalRooms, Long totalBeds, Long occupiedBeds,
                           Integer capacityBeds, Integer durationMonths, String documentUrl,
                           Integer bedPrice) {
        this.id = id;
        this.name = name;
        this.address = address;
        this.city = city;
        this.status = status != null ? status.name() : null;
        this.branchCount = branchCount;
        this.planId = planId;
        this.planName = planName;
        this.totalRooms = totalRooms;
        this.totalBeds = totalBeds;
        this.occupiedBeds = occupiedBeds;
        this.capacityBeds = capacityBeds;
        this.durationMonths = durationMonths;
        this.documentUrl = documentUrl;
        this.bedPrice = bedPrice;
    }
}