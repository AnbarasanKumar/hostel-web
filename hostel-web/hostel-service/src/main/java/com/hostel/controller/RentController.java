package com.hostel.controller;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.PaymentDTO;
import com.hostel.dto.RentDTO;
import com.hostel.entity.Tenant;
import com.hostel.repository.TenantRepository;
import com.hostel.response.ApiResponse;
import com.hostel.service.RentService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/rents")
@RequiredArgsConstructor
public class RentController {

    private final RentService      rentService;
    private final TenantRepository tenantRepo;

    /* ---------------- GET ALL — ADMIN only ---------------- */
    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_RENTS')")
    public ResponseEntity<ApiResponse<Page<RentDTO>>> getAllRents(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            Principal principal) {

        Page<RentDTO> rents = rentService.getAllRents(page, size, principal.getName());

        return ResponseEntity.ok(
                ApiResponse.<Page<RentDTO>>builder()
                        .success(true)
                        .message("Rents fetched successfully")
                        .data(rents)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* ---------------- FILTER BY MONTH/YEAR — ADMIN only ---------------- */
    @GetMapping("/month/{month}/year/{year}")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_RENTS')")
    public ResponseEntity<ApiResponse<List<RentDTO>>> getRentsByMonthYear(
            @PathVariable("month") int month,
            @PathVariable("year") int year) {

        List<RentDTO> data = rentService.getRentsByMonthYear(month, year);
        return ResponseEntity.ok(
                ApiResponse.success("Filtered rents fetched", data));
    }

    /* ---------------- GENERATE RENT — ADMIN only ---------------- */
    @PostMapping("/generate")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_RENTS')")
    public ResponseEntity<ApiResponse<RentDTO>> generateRent(
            @Valid @RequestBody RentDTO rentDTO) {

        RentDTO saved = rentService.generateRent(rentDTO);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Rent generated successfully", saved));
    }

    /* ---------------- RECORD PAYMENT — ADMIN + WARDEN ---------------- */
    @PutMapping("/{id}/payment")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_RENTS')")
    public ResponseEntity<ApiResponse<RentDTO>> recordPayment(
            @PathVariable("id") Integer id,
            @Valid @RequestBody PaymentDTO dto) {

        RentDTO updated = rentService.recordPayment(
                id,
                dto.getPaymentMode(),
                dto.getAmount(),
                dto.getTransactionId());
        return ResponseEntity.ok(
                ApiResponse.success("Payment recorded successfully", updated));
    }

    /* ---------------- DELETE — ADMIN only ---------------- */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_RENTS')")
    public ResponseEntity<Void> deleteRent(@PathVariable("id") Integer id) {
        rentService.deleteRent(id);
        return ResponseEntity.noContent().build();
    }

    /* ---------------- GET RENTS BY TENANT ID — ADMIN + WARDEN + TENANT ---------------- */
    // FIX (RBAC): TENANT keeps read access to their own rent records;
    // ADMIN/WARDEN now additionally require MANAGE_RENTS.
    @GetMapping("/tenant/{tenantId}")
    @PreAuthorize("hasRole('TENANT') or (hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_RENTS'))")
    public ResponseEntity<ApiResponse<List<RentDTO>>> getRentsByTenant(
            @PathVariable("tenantId") Integer tenantId,
            Authentication authentication) {

        boolean isTenant = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_TENANT"));

        if (isTenant) {
            String email = authentication.getName();
            Tenant loggedInTenant = tenantRepo.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("Tenant not found: " + email));

            if (!loggedInTenant.getId().equals(tenantId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("Access denied: you can only view your own records"));
            }
        }

        List<RentDTO> data = rentService.getRentsByTenantId(tenantId);
        return ResponseEntity.ok(
                ApiResponse.success("Tenant rents fetched", data));
    }
}