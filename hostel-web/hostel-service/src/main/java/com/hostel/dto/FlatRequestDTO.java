package com.hostel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class FlatRequestDTO {

    @NotBlank(message = "Flat number is required")
    private String flatNumber;

    @NotNull(message = "Branch ID is required")
    private Integer branchId;
}