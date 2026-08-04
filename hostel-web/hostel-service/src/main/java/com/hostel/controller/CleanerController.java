package com.hostel.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.CleanerRequest;
import com.hostel.dto.CleanerResponse;
import com.hostel.response.ApiResponse;
import com.hostel.service.CleanerService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Housekeeping / maintenance staff roster.
 * WARDEN: full CRUD (their own branch only).
 * ADMIN / SUPER_ADMIN: read-only, for maintenance reporting context.
 * TENANT: no access.
 *
 * NOTE: role-only checks here, matching MaintenanceController's task
 * endpoints — no extra hasAuthority(...) requirement. Cleaners are part
 * of the same Maintenance module as tasks, so anyone who can manage
 * tasks (ADMIN/WARDEN) can manage the cleaner roster those tasks assign.
 */
@RestController
@RequestMapping("/api/maintenance/cleaners")
@RequiredArgsConstructor
public class CleanerController {

    private final CleanerService cleanerService;

    @PreAuthorize("hasAnyRole('WARDEN', 'ADMIN')")
    @PostMapping
    public ResponseEntity<ApiResponse<CleanerResponse>> addCleaner(
            @Valid @RequestBody CleanerRequest request) {

        CleanerResponse cleaner = cleanerService.addCleaner(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Cleaner added successfully", cleaner));
    }

    @PreAuthorize("hasAnyRole('WARDEN', 'ADMIN')")
    @PutMapping("/{cleanerId}")
    public ResponseEntity<ApiResponse<CleanerResponse>> updateCleaner(
            @PathVariable("cleanerId") Integer cleanerId,
            @Valid @RequestBody CleanerRequest request) {

        CleanerResponse cleaner = cleanerService.updateCleaner(cleanerId, request);
        return ResponseEntity.ok(ApiResponse.success("Cleaner updated successfully", cleaner));
    }

    @PreAuthorize("hasAnyRole('WARDEN', 'ADMIN')")
    @DeleteMapping("/{cleanerId}")
    public ResponseEntity<Void> deleteCleaner(@PathVariable("cleanerId") Integer cleanerId) {
        cleanerService.deleteCleaner(cleanerId);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasAnyRole('WARDEN', 'ADMIN')")
    @GetMapping("/{cleanerId}")
    public ResponseEntity<ApiResponse<CleanerResponse>> getCleaner(
            @PathVariable("cleanerId") Integer cleanerId) {

        return ResponseEntity.ok(
                ApiResponse.success("Cleaner fetched successfully", cleanerService.getCleaner(cleanerId)));
    }

    // CHANGED: now paginated. page/size default to 0/10 when the client
    // omits them, via @PageableDefault.
    @PreAuthorize("hasAnyRole('WARDEN', 'ADMIN')")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<CleanerResponse>>> getAllCleaners(
            @PageableDefault(page = 0, size = 10) Pageable pageable) {
        return ResponseEntity.ok(
                ApiResponse.success("Cleaners fetched successfully", cleanerService.getAllCleaners(pageable)));
    }
}