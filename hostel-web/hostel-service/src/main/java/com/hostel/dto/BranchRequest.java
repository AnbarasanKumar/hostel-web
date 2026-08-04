package com.hostel.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BranchRequest {

    @NotBlank(message = "Unit name is required")
    @Size(min = 2, max = 100, message = "Unit name must be between 2 and 100 characters")
    private String unitName;

    @NotBlank(message = "Location is required")
    @Size(min = 2, max = 150, message = "Location must be between 2 and 150 characters")
    private String location;

    @Pattern(regexp = "^[6-9]\\d{9}$", message = "Phone must be a 10-digit number")
    private String phone;             

    @NotNull(message = "Hostel is required")
    @Min(value = 1, message = "hostelId must be a valid id")
    private Integer hostelId;         

    @Min(value = 0, message = "Capacity beds cannot be negative")
    private Integer capacityBeds;
}