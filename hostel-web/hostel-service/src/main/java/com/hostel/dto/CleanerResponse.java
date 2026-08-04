package com.hostel.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class CleanerResponse {

    private Integer id;
    private String name;
    private String phone;
    private String email;

    private Integer branchId;
    private String branchName;

    private boolean active;

    private LocalDateTime createdAt;

    // ── Workload glance alongside the roster ────────────────────────────
    /** Rooms marked CLEANED for this cleaner today. */
    private long roomsCleanedToday;
    /** Rooms currently assigned to this cleaner and still PENDING. */
    private long pendingAssignments;
    /** Rooms currently assigned to this cleaner that are not yet CLEANED
     *  (PENDING + IN_PROGRESS) — this is what the "Assigned Rooms" column
     *  in the Maintenance UI displays. */
    private long assignedRooms;
}