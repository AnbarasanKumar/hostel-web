package com.hostel.controller;

import java.security.Principal;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.response.ApiResponse;
import com.hostel.dto.DashboardResponse;
import com.hostel.dto.TenantDashboardResponse;
import com.hostel.service.DashboardService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    /**
     * ADMIN + WARDEN — management dashboard.
     * FIX: Added WARDEN so they can view their operational dashboard.
     */
    // FIX (RBAC): role alone is no longer sufficient. An ADMIN/WARDEN with
    // no explicit permissions (permissions: []) must NOT be able to read
    // dashboard data — require the VIEW_DASHBOARD permission too.
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_VIEW_DASHBOARD')")
    public ResponseEntity<ApiResponse<DashboardResponse>> getDashboard(
            Principal principal) {                          // ← ADD Principal
        DashboardResponse data = dashboardService.getDashboard(principal.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Dashboard data fetched successfully", data)
        );
    }

    /**
     * TENANT — personal dashboard (own room + bed + rent info).
     * Spring Security principal holds the logged-in tenant's email.
     */
    // FIX (RBAC): same rule applies to TENANT — an empty permission set
    // must block the tenant's own dashboard too, per the required RBAC
    // behavior (Admin/Warden/Tenant are all treated consistently).
    @GetMapping("/tenant")
    @PreAuthorize("hasRole('TENANT') and hasAuthority('PERM_VIEW_DASHBOARD')")
    public ResponseEntity<ApiResponse<TenantDashboardResponse>> getTenantDashboard(
            Principal principal) {

        TenantDashboardResponse data =
                dashboardService.getTenantDashboard(principal.getName());

        return ResponseEntity.ok(
                ApiResponse.success("Tenant dashboard fetched successfully", data)
        );
    }
}