package com.hostel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CleanerWorkSummaryDTO {

    private Integer cleanerId;
    private String cleanerName;
    private String branchName;

    private long roomsCleanedToday;
    private long roomsCleanedThisWeek;
    private long roomsCleanedThisMonth;

    private long totalAssignedActive; // PENDING + IN_PROGRESS currently on this cleaner
}