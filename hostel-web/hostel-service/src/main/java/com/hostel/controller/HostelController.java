package com.hostel.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.hostel.dto.HostelRequest;
import com.hostel.dto.HostelResponse;
import com.hostel.response.ApiResponse;
import com.hostel.service.HostelService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/hostels")
@RequiredArgsConstructor
public class HostelController {

    private final HostelService hostelService;

    // =========================
    // CREATE HOSTEL
    // =========================
    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<HostelResponse>> createHostel(
            @Valid @RequestBody HostelRequest request) {

        HostelResponse response = hostelService.createHostel(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Hostel created successfully", response));
    }

    // =========================
    // GET ALL HOSTELS
    // =========================
    @GetMapping
//    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN')")
    public ResponseEntity<ApiResponse<Page<HostelResponse>>> getAllHostels(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {

        Page<HostelResponse> hostels =
                hostelService.getAllHostels(page, size).getData();

        return ResponseEntity.ok(
                ApiResponse.success("Hostels fetched successfully", hostels));
    }

    // =========================
    // GET HOSTEL BY ID
    // =========================
    @GetMapping("/{id}")
//    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN')")
    public ResponseEntity<ApiResponse<HostelResponse>> getHostelById(
            @PathVariable("id") Integer id) {

        HostelResponse hostel = hostelService.getHostelById(id);

        return ResponseEntity.ok(
                ApiResponse.success("Hostel fetched successfully", hostel));
    }

    // =========================
    // UPDATE HOSTEL
    // =========================
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<HostelResponse>> updateHostel(
            @PathVariable("id") Integer id,
            @Valid @RequestBody HostelRequest request) {

        HostelResponse updated = hostelService.updateHostel(id, request);

        return ResponseEntity.ok(
                ApiResponse.success("Hostel updated successfully", updated));
    }

    // =========================
    // DELETE HOSTEL
    // =========================
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Void> deleteHostel(
            @PathVariable("id") Integer id) {

        hostelService.deleteHostel(id);

        return ResponseEntity.noContent().build();
    }
}
