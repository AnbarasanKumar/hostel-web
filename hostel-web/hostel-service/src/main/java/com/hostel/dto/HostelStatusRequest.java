package com.hostel.dto;

import com.hostel.entity.HostelStatus;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HostelStatusRequest {

    @NotNull(message = "Status is required")
    private HostelStatus status;
}
