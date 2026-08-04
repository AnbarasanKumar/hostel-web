package com.hostel.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FoodTimetableDto {

    private Integer id;

    @Min(value = 1, message = "branchId must be a valid id")
    private Integer branchId;

    @NotBlank(message = "Day name is required")
    @Pattern(
        regexp = "^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY)$",
        message = "Day name must be a valid day of the week"
    )
    private String dayName;

    @NotBlank(message = "Breakfast menu is required")
    private String breakfast;

    @NotBlank(message = "Lunch menu is required")
    private String lunch;

    @NotBlank(message = "Dinner menu is required")
    private String dinner;
}