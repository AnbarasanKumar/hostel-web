package com.hostel.controller;

import java.security.Principal;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.hostel.dto.PaymentRejectRequest;
import com.hostel.dto.PaymentTransactionDTO;
import com.hostel.entity.Tenant;
import com.hostel.repository.TenantRepository;
import com.hostel.response.ApiResponse;
import com.hostel.service.PaymentTransactionService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentTransactionController {

    private final PaymentTransactionService paymentTransactionService;
    private final TenantRepository tenantRepository;

    /* ---------------- TENANT: submit a payment with proof document ---------------- */
    @PostMapping(value = "/submit", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('TENANT') and hasAnyAuthority('PERM_MANAGE_PAYMENTS','PERM_VIEW_PAYMENTS')")
    public ResponseEntity<ApiResponse<PaymentTransactionDTO>> submitPayment(
            @RequestParam("rentId") Integer rentId,
            @RequestParam("amount") Double amount,
            @RequestParam("paymentMode") String paymentMode,
            @RequestParam(value = "transactionId", required = false) String transactionId,
            @RequestParam("proof") MultipartFile proof,
            Principal principal) {

        PaymentTransactionDTO dto = paymentTransactionService.submitPayment(
                principal.getName(), rentId, amount, paymentMode, transactionId, proof);

        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.success("Payment submitted. It will reflect once verified by your warden/admin.", dto));
    }

    /* ---------------- ADMIN + WARDEN: pending verification queue ---------------- */
    @GetMapping("/pending/page")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_PAYMENTS','PERM_VIEW_PAYMENTS')")
    public ResponseEntity<ApiResponse<Page<PaymentTransactionDTO>>> getPendingPaged(
            @PageableDefault(size = 10, sort = "submittedAt", direction = Sort.Direction.ASC) Pageable pageable,
            Principal principal) {
        Page<PaymentTransactionDTO> data = paymentTransactionService.getPendingForApprover(principal.getName(), pageable);
        return ResponseEntity.ok(ApiResponse.success("Pending payments fetched", data));
    }

    /* ---------------- ADMIN + WARDEN: full transaction history in scope ---------------- */
    @GetMapping("/page")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_PAYMENTS','PERM_VIEW_PAYMENTS')")
    public ResponseEntity<ApiResponse<Page<PaymentTransactionDTO>>> getAllPaged(
            @PageableDefault(size = 10, sort = "submittedAt", direction = Sort.Direction.DESC) Pageable pageable,
            Principal principal) {
        Page<PaymentTransactionDTO> data = paymentTransactionService.getAllForApprover(principal.getName(), pageable);
        return ResponseEntity.ok(ApiResponse.success("Payment transactions fetched", data));
    }

    /* ---------------- ADMIN + WARDEN: approve ---------------- */
    // Approve/reject are mutating actions — VIEW_PAYMENTS alone (read-only)
    // is not enough; require MANAGE_PAYMENTS specifically.
    @PutMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_PAYMENTS')")
    public ResponseEntity<ApiResponse<PaymentTransactionDTO>> approve(
            @PathVariable("id") Integer id, Principal principal) {
        PaymentTransactionDTO dto = paymentTransactionService.approve(id, principal.getName());
        return ResponseEntity.ok(ApiResponse.success("Payment approved and applied to rent", dto));
    }

    /* ---------------- ADMIN + WARDEN: reject ---------------- */
    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_PAYMENTS')")
    public ResponseEntity<ApiResponse<PaymentTransactionDTO>> reject(
            @PathVariable("id") Integer id,
            @RequestBody(required = false) PaymentRejectRequest body,
            Principal principal) {
        String remarks = body != null ? body.getRemarks() : null;
        PaymentTransactionDTO dto = paymentTransactionService.reject(id, principal.getName(), remarks);
        return ResponseEntity.ok(ApiResponse.success("Payment rejected", dto));
    }

    /* ---------------- ADMIN + WARDEN + TENANT(self): history for one tenant ---------------- */
    // TENANT keeps read access to their own payment history;
    // ADMIN/WARDEN additionally require MANAGE_PAYMENTS or VIEW_PAYMENTS.
    @GetMapping("/tenant/{tenantId}/page")
    @PreAuthorize("hasRole('TENANT') or (hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_PAYMENTS','PERM_VIEW_PAYMENTS'))")
    public ResponseEntity<ApiResponse<Page<PaymentTransactionDTO>>> getHistoryForTenantPaged(
            @PathVariable("tenantId") Integer tenantId,
            @PageableDefault(size = 10, sort = "submittedAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {

        boolean isTenant = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_TENANT"));

        if (isTenant) {
            String email = authentication.getName();
            Tenant loggedInTenant = tenantRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("Tenant not found: " + email));

            if (!loggedInTenant.getId().equals(tenantId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("Access denied: you can only view your own payment history"));
            }
        }

        Page<PaymentTransactionDTO> data = paymentTransactionService.getHistoryForTenant(tenantId, pageable);
        return ResponseEntity.ok(ApiResponse.success("Payment history fetched", data));
    }
}