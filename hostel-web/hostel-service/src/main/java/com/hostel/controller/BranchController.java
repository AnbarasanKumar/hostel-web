package com.hostel.controller;

import java.security.Principal;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.hostel.dto.BranchRequest;
import com.hostel.dto.BranchResponse;
import com.hostel.response.ApiResponse;
import com.hostel.service.BranchService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/units")
@RequiredArgsConstructor
public class BranchController {

    private final BranchService unitService;

    // FIX (RBAC): role-only check let an ADMIN with permissions: [] create
    // branches. Require the MANAGE_BRANCHES permission as well.
    @PostMapping
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_BRANCHES')")
    public ResponseEntity<ApiResponse<BranchResponse>> createUnit(
            @Valid @RequestBody BranchRequest request,
            Principal principal) {

        BranchResponse response =
                unitService.createUnit(request, principal.getName());

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Unit created successfully", response));
    }

    // FIX (RBAC): SUPER_ADMIN and TENANT are unaffected (TENANT has no
    // "manage branches" concept, it's just reading their own context).
    // ADMIN/WARDEN now additionally need MANAGE_BRANCHES, closing the gap
    // where an ADMIN with permissions: [] could still list every branch.
    @GetMapping
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasRole('TENANT') or " +
            "(hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_BRANCHES'))")
    public ResponseEntity<ApiResponse<Page<BranchResponse>>> getAllUnits(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            Principal principal) {

        Page<BranchResponse> units =
                unitService.getAllUnits(page, size, principal.getName()).getData();

        return ResponseEntity.ok(
                ApiResponse.success("Units fetched successfully", units));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN') or " +
            "(hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_BRANCHES'))")
    public ResponseEntity<ApiResponse<BranchResponse>> getUnitById(
            @PathVariable("id") Integer id,
            Principal principal) {

        BranchResponse unit = unitService.getUnitById(id, principal.getName());

        return ResponseEntity.ok(
                ApiResponse.success("Unit fetched successfully", unit));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_BRANCHES')")
    public ResponseEntity<ApiResponse<BranchResponse>> updateUnit(
            @PathVariable("id") Integer id,
            @Valid @RequestBody BranchRequest request,
            Principal principal) {

        BranchResponse updated =
                unitService.updateUnit(id, request, principal.getName());

        return ResponseEntity.ok(
                ApiResponse.success("Unit updated successfully", updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_BRANCHES')")
    public ResponseEntity<Void> deleteUnit(
            @PathVariable("id") Integer id,
            Principal principal) {

        unitService.deleteUnit(id, principal.getName());

        return ResponseEntity.noContent().build();
    }
}