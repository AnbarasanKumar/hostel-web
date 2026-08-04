package com.hostel.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.ComplaintRequest;
import com.hostel.dto.ComplaintResponse;
import com.hostel.entity.ComplaintStatus;
import com.hostel.service.ComplaintService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintService complaintService;

    // Tenant
    @PreAuthorize("hasRole('TENANT') and hasAuthority('PERM_MANAGE_COMPLAINTS')")
    @PostMapping
    public ResponseEntity<ComplaintResponse> createComplaint(
            @RequestBody ComplaintRequest request) {

        return ResponseEntity.ok(complaintService.createComplaint(request));
    }

    // Tenant — CHANGED: paginated, defaults to page=0, size=10 when omitted
    @PreAuthorize("hasRole('TENANT') and hasAuthority('PERM_MANAGE_COMPLAINTS')")
    @GetMapping("/my")
    public ResponseEntity<Page<ComplaintResponse>> getMyComplaints(
            @PageableDefault(page = 0, size = 10) Pageable pageable) {
        return ResponseEntity.ok(complaintService.getMyComplaints(pageable));
    }

    // CHANGED: paginated, defaults to page=0, size=10 when omitted
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_COMPLAINTS')")
    @GetMapping
    public ResponseEntity<Page<ComplaintResponse>> getAllComplaints(
            @PageableDefault(page = 0, size = 10) Pageable pageable) {
        return ResponseEntity.ok(complaintService.getAllComplaints(pageable));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_COMPLAINTS')")
    @PutMapping("/{id}/status")
    public ResponseEntity<ComplaintResponse> updateStatus(
            @PathVariable("id") Integer id,
            @RequestParam(name = "status") ComplaintStatus status) {

        return ResponseEntity.ok(
                complaintService.updateStatus(id, status)
        );
    }
}