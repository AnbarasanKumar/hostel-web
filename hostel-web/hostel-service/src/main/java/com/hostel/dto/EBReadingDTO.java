package com.hostel.dto;

import com.hostel.entity.EBStatus;
import jakarta.validation.constraints.*;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EBReadingDTO {

    private Integer id;

//    @Min(value = 1, message = "flatId must be a valid id")
    private Integer flatId;

//    @Min(value = 1, message = "roomId must be a valid id")
    private Integer roomId;

    // ── NEW ──────────────────────────────────────────────────────────
    // branchId: optional on input (auto-derived server-side from the
    // room/flat if not supplied). branchName: output-only, populated by
    // toDTO() for display convenience so the frontend doesn't need a
    // separate branch lookup per row.
    @Min(value = 1, message = "branchId must be a valid id")
    private Integer branchId;
    private String  branchName;
    // ─────────────────────────────────────────────────────────────────

    @NotNull(message = "Month is required")
    @Min(value = 1, message = "Month must be between 1 and 12")
    @Max(value = 12, message = "Month must be between 1 and 12")
    private Integer month;

    @NotNull(message = "Year is required")
    @Min(value = 2000, message = "Year must be valid")
    private Integer year;

    @NotNull(message = "Previous reading is required")
    @Min(value = 0, message = "Previous reading cannot be negative")
    private Integer previousReading;

    @NotNull(message = "Current reading is required")
    @Min(value = 0, message = "Current reading cannot be negative")
    private Integer currentReading;

    @Min(value = 0, message = "AC previous reading cannot be negative")
    private Integer acPreviousReading;

    @Min(value = 0, message = "AC current reading cannot be negative")
    private Integer acCurrentReading;

    // Output-only — computed server-side, not client input.
    private Double unitsConsumed;
    private Double ebAmount;

    @Min(value = 0, message = "EB rate cannot be negative")
    private Double ebRate;

    private Double acUnits;

    private Boolean isCheckout = false;

    // Output-only — set server-side based on business logic.
    private EBStatus status;
}