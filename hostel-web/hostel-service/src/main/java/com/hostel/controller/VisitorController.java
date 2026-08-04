package com.hostel.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.hostel.dto.VisitorRequest;
import com.hostel.dto.VisitorResponse;
import com.hostel.service.VisitorService;

@RestController
@RequestMapping("/api/visitor")
public class VisitorController {

    @Autowired
    private VisitorService visitorService;

    // Save Visitor Request (Tenant)
    @PostMapping("/save")
    @PreAuthorize("hasRole('TENANT')")
    public ResponseEntity<VisitorResponse> saveVisitor(@RequestBody VisitorRequest request, Authentication authentication) {
        VisitorResponse response = visitorService.saveVisitor(request, authentication.getName());
        return ResponseEntity.ok(response);
    }

    // Get Visitors Scoped by User Role
    // - TENANT -> see their requests
    // - WARDEN -> see assigned branch requests
    // - ADMIN / SUPER_ADMIN -> see all requests (with optional branchId filter)
    @GetMapping("/getAll")
    @PreAuthorize("hasAnyRole('TENANT', 'WARDEN', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<VisitorResponse>> getAllVisitors(
            @RequestParam(required = false) Integer branchId,
            Authentication authentication) {
        List<VisitorResponse> list = visitorService.getVisitorsForCurrentUser(authentication.getName(), branchId);
        return ResponseEntity.ok(list);
    }

    // Get Visitor By Id
    @GetMapping("/get/{id}")
    @PreAuthorize("hasAnyRole('TENANT', 'WARDEN', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<VisitorResponse> getVisitorById(@PathVariable Integer id, Authentication authentication) {
        VisitorResponse response = visitorService.getVisitorById(id, authentication.getName());
        return ResponseEntity.ok(response);
    }

    // Approve / Reject Visitor Status (Warden & Admin)
    @PutMapping("/status/{id}")
    @PreAuthorize("hasAnyRole('WARDEN', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<VisitorResponse> approveOrRejectVisitor(
            @PathVariable Integer id,
            @RequestParam String status,
            Authentication authentication) {
        VisitorResponse response = visitorService.approveOrRejectVisitor(id, status, authentication.getName());
        return ResponseEntity.ok(response);
    }

    // Update Visitor Details
    @PutMapping("/update/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<VisitorResponse> updateVisitor(@PathVariable Integer id,
                                                         @RequestBody VisitorRequest request) {
        VisitorResponse response = visitorService.updateVisitor(id, request);
        return ResponseEntity.ok(response);
    }

    // Delete Visitor
    @DeleteMapping("/delete/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<String> deleteVisitor(@PathVariable Integer id) {
        String result = visitorService.deleteVisitor(id);
        return ResponseEntity.ok(result);
    }
}