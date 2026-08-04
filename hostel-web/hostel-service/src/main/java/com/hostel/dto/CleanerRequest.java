package com.hostel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class CleanerRequest {

    @NotBlank(message = "Cleaner name is required")
    private String name;

    @Pattern(regexp = "^[6-9]\\d{9}$", message = "Phone must be a 10-digit number")
    private String phone;

    @Email(message = "Invalid email format")
    private String email;

    @NotNull(message = "Branch is required")
    @Min(value = 1, message = "branchId must be a valid id")
    private Integer branchId;

    private Boolean active;
}