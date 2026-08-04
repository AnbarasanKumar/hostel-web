package com.hostel.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CheckoutRequest {

    @NotNull(message = "Final reading is required")
    @Min(value = 0, message = "Final reading cannot be negative")
    private Integer finalReading;

    // Optional — only applicable for rooms/beds with AC metering.
    @Min(value = 0, message = "AC final reading cannot be negative")
    private Integer acFinalReading;
}