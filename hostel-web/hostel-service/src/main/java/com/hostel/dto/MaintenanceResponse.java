package com.hostel.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import com.hostel.entity.CleaningStatus;

import lombok.Data;

@Data
public class MaintenanceResponse {

    private Integer id;

    private Integer roomId;
    private String roomNumber;

    private Integer branchId;
    private String branchName;

    private Integer cleanerId;
    private String cleanerName;

    private CleaningStatus status;

    private LocalDate scheduledDate;
    private LocalTime scheduledTime;
    private LocalDateTime completedAt;

    private String notes;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}