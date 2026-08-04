package com.hostel.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaintenanceDashboardResponse {

    private long totalRooms;
    private long totalCleaned;
    private long totalPending;
    private long totalInProgress;

    private List<BranchCleaningSummaryDTO> branchWiseStatus;
    private List<CleanerWorkSummaryDTO> cleanerWiseSummary;
    private List<RoomLastCleanedDTO> lastCleaningPerRoom;
}