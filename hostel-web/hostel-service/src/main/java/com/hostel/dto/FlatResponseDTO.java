package com.hostel.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class FlatResponseDTO {

    private Integer id;
    private String flatNumber;
    private Integer branchId;
    private String branchName;
}