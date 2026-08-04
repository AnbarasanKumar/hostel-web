package com.hostel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BranchCleaningSummaryDTO {

    private Integer branchId;
    private String branchName;

    private long totalRooms;
    private long cleaned;
    private long pending;
    private long inProgress;

    // Percentage (0-100) of rooms currently marked CLEANED.
    private double progressPercent;
}