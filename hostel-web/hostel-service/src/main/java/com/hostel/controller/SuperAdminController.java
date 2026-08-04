package com.hostel.controller;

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

import com.hostel.dto.AdminRequest;
import com.hostel.dto.AdminResponse;
import com.hostel.dto.HostelAdminRequest;
import com.hostel.dto.HostelAdminResponse;
import com.hostel.dto.SuperAdminDashboardResponse;
import com.hostel.entity.HostelStatus;
import com.hostel.response.ApiResponse;
import com.hostel.service.SuperAdminService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * All endpoints here are restricted to SUPER_ADMIN only.
 */
@RestController
@RequestMapping("/api/super-admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class SuperAdminController {

    private final SuperAdminService superAdminService;

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<SuperAdminDashboardResponse>> getDashboard() {
        return ResponseEntity.ok(superAdminService.getDashboard());
    }

    @PostMapping("/admins")
    public ResponseEntity<ApiResponse<AdminResponse>> createAdmin(
            @Valid @RequestBody AdminRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(superAdminService.createAdmin(request));
    }

    @GetMapping("/admins")
    public ResponseEntity<ApiResponse<Page<AdminResponse>>> getAllAdmins(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {

        return ResponseEntity.ok(superAdminService.getAllAdmins(page, size));
    }

    @GetMapping("/admins/{id}")
    public ResponseEntity<ApiResponse<AdminResponse>> getAdminById(
            @PathVariable("id") Integer id) {

        return ResponseEntity.ok(superAdminService.getAdminById(id));
    }

    @PutMapping("/admins/{id}")
    public ResponseEntity<ApiResponse<AdminResponse>> updateAdmin(
            @PathVariable("id") Integer id,
            @Valid @RequestBody AdminRequest request) {

        return ResponseEntity.ok(superAdminService.updateAdmin(id, request));
    }

    @DeleteMapping("/admins/{id}")
    public ResponseEntity<ApiResponse<?>> deleteAdmin(
            @PathVariable("id") Integer id) {

        return ResponseEntity.ok(superAdminService.deleteAdmin(id));
    }

    @PutMapping("/admins/{id}/activate")
    public ResponseEntity<ApiResponse<AdminResponse>> activateAdmin(
            @PathVariable("id") Integer id) {

        return ResponseEntity.ok(superAdminService.activateAdmin(id));
    }

    @PutMapping("/admins/{id}/deactivate")
    public ResponseEntity<ApiResponse<AdminResponse>> deactivateAdmin(
            @PathVariable("id") Integer id) {

        return ResponseEntity.ok(superAdminService.deactivateAdmin(id));
    }

    @PutMapping("/admins/{id}/assign-hostel")
    public ResponseEntity<ApiResponse<AdminResponse>> assignHostel(
            @PathVariable("id") Integer id,
            @RequestParam("hostelId") Integer hostelId) {

        return ResponseEntity.ok(superAdminService.assignHostel(id, hostelId));
    }

    @PostMapping(value = "/hostels", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<HostelAdminResponse>> createHostelWithAdmin(
            @Valid @RequestBody HostelAdminRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(superAdminService.createHostelWithAdmin(request));
    }

    @PostMapping(value = "/hostels", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<HostelAdminResponse>> createHostelWithAdminMultipart(
            @Valid @ModelAttribute HostelAdminRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(superAdminService.createHostelWithAdmin(request));
    }

    @GetMapping("/hostels")
    public ResponseEntity<ApiResponse<Page<HostelAdminResponse>>> getAllHostelsWithAdmins(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "50") int size) {

        return ResponseEntity.ok(superAdminService.getAllHostelsWithAdmins(page, size));
    }

    @GetMapping("/hostels/{id}")
    public ResponseEntity<ApiResponse<HostelAdminResponse>> getHostelWithAdminById(
            @PathVariable("id") Integer id) {

        return ResponseEntity.ok(superAdminService.getHostelWithAdminById(id));
    }

    @PutMapping(value = "/hostels/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<HostelAdminResponse>> updateHostelWithAdmin(
            @PathVariable("id") Integer id,
            @Valid @RequestBody HostelAdminRequest request) {

        return ResponseEntity.ok(superAdminService.updateHostelWithAdmin(id, request));
    }

    @PutMapping(value = "/hostels/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<HostelAdminResponse>> updateHostelWithAdminMultipart(
            @PathVariable("id") Integer id,
            @Valid @ModelAttribute HostelAdminRequest request) {

        return ResponseEntity.ok(superAdminService.updateHostelWithAdmin(id, request));
    }

    @DeleteMapping("/hostels/{id}")
    public ResponseEntity<ApiResponse<?>> deleteHostelWithAdmin(
            @PathVariable("id") Integer id) {

        return ResponseEntity.ok(superAdminService.deleteHostelWithAdmin(id));
    }

    // ═════════════════════════════════════════════════════════════════
    // NEW: dedicated status-change endpoint.
    // PUT /api/super-admin/hostels/{id}/status?status=ACTIVE|INACTIVE|SUSPENDED
    // Fixes the 404 (NoResourceFoundException on /api/hostels/{id}/status)
    // caused by the frontend previously calling the wrong base path/verb.
    // ═════════════════════════════════════════════════════════════════
    @PutMapping("/hostels/{id}/status")
    public ResponseEntity<ApiResponse<HostelAdminResponse>> updateHostelStatus(
            @PathVariable("id") Integer id,
            @RequestParam("status") HostelStatus status) {

        return ResponseEntity.ok(superAdminService.updateHostelStatus(id, status));
    }
}