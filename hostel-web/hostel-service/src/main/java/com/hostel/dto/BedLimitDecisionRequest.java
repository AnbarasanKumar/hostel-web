package com.hostel.dto;

import com.hostel.entity.BedLimitDecision;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Payload for SUPER_ADMIN approving or rejecting a BED_LIMIT_INCREASE
 * ticket. On APPROVED, `approvedBedLimit` (if provided) overrides the
 * admin's originally requested value; otherwise the requested value is
 * used as-is.
 */
@Data
public class BedLimitDecisionRequest {

    @NotNull(message = "Decision is required")
    private BedLimitDecision decision; // APPROVED or REJECTED

    @Min(value = 1, message = "Approved bed limit must be positive")
    private Integer approvedBedLimit;

    @Size(max = 500, message = "Remarks must be at most 500 characters")
    private String remarks;
}