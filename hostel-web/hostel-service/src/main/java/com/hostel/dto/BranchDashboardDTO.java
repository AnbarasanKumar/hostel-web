package com.hostel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class BranchDashboardDTO {

    private Integer branchId;
    private String branchName;

    private Integer rooms;
    private Integer beds;
    private Integer activeTenants;

    private Double ebUnits;
    private Double collected;
    private Double pending;
}