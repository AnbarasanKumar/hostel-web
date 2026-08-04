package com.hostel.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DamageTenantDTO {

    private Integer id;

    private Integer tenantId;
    private String tenantName;
    private String tenantPhone;

    private Double shareAmount;
    private Double paidAmount;
    private Double pendingAmount;

    private String paymentStatus;

    /** Rent id this share has been billed into, if any (null = not yet billed). */
    private Integer rentId;
}