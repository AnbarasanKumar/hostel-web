package com.hostel.controller;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.hostel.dto.CheckoutRequest;
import com.hostel.dto.FraudCheckResponse;
import com.hostel.dto.TenantRequest;
import com.hostel.dto.TenantResponse;
import com.hostel.entity.User;
import com.hostel.repository.UserRepository;
import com.hostel.response.ApiResponse;
import com.hostel.service.TenantService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tenants")
@RequiredArgsConstructor
public class TenantController {

    private final TenantService tenantService;
    private final UserRepository userRepository;

    /* =====================================================
       GET LOGGED-IN TENANT PROFILE
       ===================================================== */
    @GetMapping("/me")
    @PreAuthorize("hasRole('TENANT')")
    public ResponseEntity<ApiResponse<TenantResponse>> getMyTenantProfile(Principal principal) {
        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("Authenticated user not found"));

        TenantResponse tenant = tenantService.getTenantByUserId(user.getId());

        return ResponseEntity.ok(
                ApiResponse.<TenantResponse>builder()
                        .success(true)
                        .message("Tenant profile fetched successfully")
                        .data(tenant)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       GET ALL TENANTS
       ===================================================== */
    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    public ResponseEntity<ApiResponse<Page<TenantResponse>>> getAllTenants(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "unitId", required = false) Integer unitId,
            Principal principal) {

        Page<TenantResponse> tenants = tenantService.getAllTenants(page, size, unitId, principal.getName());

        return ResponseEntity.ok(
                ApiResponse.<Page<TenantResponse>>builder()
                        .success(true)
                        .message("Tenants fetched successfully")
                        .data(tenants)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       GET PENDING TENANTS (dedicated, filter-free)
       ─────────────────────────────────────────────────────
       NEW: guaranteed list of every PENDING tenant, independent of the
       branch/admin scoping logic in getAllTenants(). Use this to power
       an "Pending Approvals" screen so PENDING registrations are never
       accidentally hidden by a join/filter edge case on the main list.
       ===================================================== */
    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    public ResponseEntity<ApiResponse<List<TenantResponse>>> getPendingTenants() {

        List<TenantResponse> pending = tenantService.getPendingTenants();

        return ResponseEntity.ok(
                ApiResponse.<List<TenantResponse>>builder()
                        .success(true)
                        .message("Pending tenants fetched successfully")
                        .data(pending)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       ADD TENANT (MULTIPART FORM DATA)
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> addTenant(
            @ModelAttribute TenantRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(tenantService.addTenant(request));
    }

    /* =====================================================
       PUBLIC PRE-REGISTRATION (NO AUTHENTICATION REQUIRED)
       ===================================================== */
    @PostMapping(value = "/public-register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<TenantResponse>> publicRegister(
            @ModelAttribute TenantRequest request) {

        request.setStatus("PENDING");
        TenantResponse response = tenantService.addTenant(request);

        // Don't leak another branch's fraud/defaulter history
        response.setFraudCheck(null);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.<TenantResponse>builder()
                        .success(true)
                        .message("Pre-registration submitted successfully. Your application is under admin review.")
                        .data(response)
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    /* =====================================================
       APPROVE & ALLOCATE TENANT (ADMIN/WARDEN ONLY)
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @PutMapping("/{id}/approve")
    public ResponseEntity<ApiResponse<TenantResponse>> approveTenant(
            @PathVariable("id") Integer id,
            @RequestParam("roomId") Integer roomId,
            @RequestParam("bedId") Integer bedId,
            @RequestParam(name = "advance", defaultValue = "0") Integer advance,
            @RequestParam(name = "monthlyRent", defaultValue = "0") Integer monthlyRent,
            @RequestParam(name = "joinReading", defaultValue = "0") Integer joinReading,
            @RequestParam(name = "acJoinReading", required = false) Integer acJoinReading) {

        TenantResponse tenant = tenantService.approveAndAllocateTenant(
                id, roomId, bedId, advance, monthlyRent, joinReading, acJoinReading);

        return ResponseEntity.ok(
                ApiResponse.<TenantResponse>builder()
                        .success(true)
                        .message("Tenant approved and room allocated successfully")
                        .data(tenant)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       CHECKOUT TENANT
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @PutMapping("/{id}/checkout")
    public ResponseEntity<ApiResponse<TenantResponse>> checkoutTenant(
            @PathVariable("id") Integer id,
            @RequestBody CheckoutRequest request) {

        TenantResponse tenant = tenantService.checkoutTenant(id, request);

        return ResponseEntity.ok(
                ApiResponse.<TenantResponse>builder()
                        .success(true)
                        .message("Tenant checked out successfully")
                        .data(tenant)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       MARK TENANT ABSCONDED
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @PutMapping("/{id}/mark-absconded")
    public ResponseEntity<ApiResponse<TenantResponse>> markAbsconded(
            @PathVariable("id") Integer id,
            @RequestParam(name = "reason", required = false) String reason,
            Principal principal) {

        TenantResponse tenant = tenantService.markAbsconded(id, reason, principal.getName());

        return ResponseEntity.ok(
                ApiResponse.<TenantResponse>builder()
                        .success(true)
                        .message("Tenant marked as absconded")
                        .data(tenant)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       FRAUD CHECK
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @GetMapping("/fraud-check")
    public ResponseEntity<ApiResponse<FraudCheckResponse>> fraudCheck(
            @RequestParam(name = "phone", required = false) String phone,
            @RequestParam(name = "idProofNumber", required = false) String idProofNumber) {

        FraudCheckResponse result = tenantService.checkFraud(phone, idProofNumber);

        return ResponseEntity.ok(
                ApiResponse.<FraudCheckResponse>builder()
                        .success(true)
                        .message(result.isFraud()
                                ? "Possible defaulter history found"
                                : "No defaulter history found")
                        .data(result)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       UPDATE TENANT (MULTIPART FORM DATA)
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateTenant(
            @PathVariable("id") Integer id,
            @ModelAttribute TenantRequest request) {
        return ResponseEntity.ok(tenantService.updateTenant(id, request));
    }

    /* =====================================================
       IMPORT TENANTS (EXCEL)
       ===================================================== */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<String>> importExcel(
            @RequestParam("file") MultipartFile file) {
        try {
            tenantService.importTenantsFromExcel(file);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.<String>builder()
                            .success(true)
                            .message("Tenants imported successfully")
                            .data("Import completed")
                            .timestamp(LocalDateTime.now())
                            .build());
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                    .body(ApiResponse.<String>builder()
                            .success(false)
                            .message(e.getMessage())
                            .data("Partial import")
                            .timestamp(LocalDateTime.now())
                            .build());
        }
    }

    /* =====================================================
       DELETE TENANT
       ===================================================== */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_TENANTS')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTenant(@PathVariable("id") Integer id) {
        tenantService.deleteTenant(id);
        return ResponseEntity.noContent().build();
    }
}