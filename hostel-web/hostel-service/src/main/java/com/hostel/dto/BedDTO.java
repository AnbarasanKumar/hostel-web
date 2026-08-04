package com.hostel.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BedDTO {

    private Integer id;

    @NotNull(message = "Bed number is required")
    @Min(value = 1, message = "Bed number must be positive")
    private Integer bedNumber;

    @NotNull(message = "Occupied status is required")
    private Boolean isOccupied;

    @NotNull(message = "Room is required")
    private Integer roomId;
}