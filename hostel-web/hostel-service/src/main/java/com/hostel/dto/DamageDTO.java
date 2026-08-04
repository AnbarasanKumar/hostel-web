package com.hostel.dto;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DamageDTO {

    private Integer id;

    @NotNull(message = "Hostel is required")
    private Integer hostelId;
    private String hostelName;

    @NotNull(message = "Branch is required")
    private Integer branchId;
    private String branchName;

    private List<Integer> roomIds;
    private List<String> roomNumbers;

    @NotBlank(message = "Damage title is required")
    private String title;

    private String description;

    @NotNull(message = "Damage date is required")
    private LocalDate damageDate;

    @NotNull(message = "Total damage amount is required")
    @DecimalMin(value = "0.01", message = "Total damage amount must be greater than zero")
    private Double totalAmount;

    /** PENDING / PAID / CANCELLED. Defaults to PENDING on create. */
    private String status;

    private String notes;

    /** Request: ids of every tenant responsible for this damage (>= 1 required). */
    @NotEmpty(message = "At least one responsible tenant must be selected")
    private List<Integer> tenantIds;

    /** Response: each tenant's calculated share + payment status. */
    private List<DamageTenantDTO> tenants;

    /** Response: web paths of uploaded evidence photos. */
    private List<String> photoUrls;

    private String createdByName;
    private String createdAt;
}