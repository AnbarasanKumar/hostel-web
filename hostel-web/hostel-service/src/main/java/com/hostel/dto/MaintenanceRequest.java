package com.hostel.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import com.hostel.entity.CleaningStatus;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class MaintenanceRequest {

    @NotNull(message = "Branch is required")
//    @Min(value = 1, message = "branchId must be a valid id")
    private Integer branchId;

    @NotNull(message = "Room is required")
//    @Min(value = 1, message = "roomId must be a valid id")
    private Integer roomId;

    // Optional at creation time — a task can be raised before a cleaner
    // is assigned to it.
//    @Min(value = 1, message = "cleanerId must be a valid id")
    private Integer cleanerId;

    // Defaults to PENDING when omitted.
    private CleaningStatus status;

    @NotNull(message = "Scheduled date is required")
    @FutureOrPresent(message = "Scheduled date cannot be in the past")
    private LocalDate scheduledDate;

    private LocalTime scheduledTime;

    @Size(max = 500, message = "Notes must be at most 500 characters")
    private String notes;
}