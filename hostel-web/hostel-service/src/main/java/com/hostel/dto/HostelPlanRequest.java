package com.hostel.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Payload for assigning/changing which Plan a Hostel is subscribed to. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HostelPlanRequest {

    @NotNull(message = "planId is required")
    private Integer planId;
}
