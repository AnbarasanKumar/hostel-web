package com.hostel.controller;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.hostel.dto.EBReadingDTO;
import com.hostel.dto.TenantEBBillDTO;
import com.hostel.response.ApiResponse;
import com.hostel.service.EBReadingService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/eb-readings")
@RequiredArgsConstructor
public class EBReadingController {

    private final EBReadingService service;

    /* ---------------- GET ALL — ADMIN + WARDEN ---------------- */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<ApiResponse<Page<EBReadingDTO>>> getAll(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size
    ) {
        Page<EBReadingDTO> data = service.getAllReadings(page, size);

        return ResponseEntity.ok(
                ApiResponse.success("EB readings fetched successfully", data)
        );
    }

    /* ---------------- ADD — ADMIN only ---------------- */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<ApiResponse<EBReadingDTO>> add(
            @Valid @RequestBody EBReadingDTO dto
    ) {
        EBReadingDTO saved = service.addReading(dto);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(
                        ApiResponse.success("EB reading added successfully", saved)
                );
    }

    /* ---------------- UPDATE — ADMIN only ---------------- */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<ApiResponse<EBReadingDTO>> update(
            @PathVariable("id") Integer id,
            @Valid @RequestBody EBReadingDTO dto
    ) {
        EBReadingDTO updated = service.updateReading(id, dto);

        return ResponseEntity.ok(
                ApiResponse.success("EB reading updated successfully", updated)
        );
    }

    /* ---------------- DELETE — ADMIN only ---------------- */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<Void> delete(
            @PathVariable("id") Integer id
    ) {
        service.deleteReading(id);

        return ResponseEntity.noContent().build();
    }

    /* ---------------- TENANT BILL BY FLAT — ADMIN + WARDEN ---------------- */
    @GetMapping("/tenant-wise-bill/flat")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<ApiResponse<List<TenantEBBillDTO>>> getByFlat(
            @RequestParam(name = "flatId") Integer flatId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success("Flat EB bill calculated",
                        service.calculateTenantWiseBillByFlat(flatId))
        );
    }

    /* ---------------- TENANT BILL BY ROOM — ADMIN + WARDEN ---------------- */
    @GetMapping("/tenant-wise-bill/room")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<ApiResponse<List<TenantEBBillDTO>>> getByRoom(
            @RequestParam(name = "roomId") Integer roomId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success("Room EB bill calculated",
                        service.calculateTenantWiseBillByRoom(roomId))
        );
    }

    /* ---------------- DELETE BY FLAT — ADMIN only ---------------- */
    @DeleteMapping("/by-flat")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<Void> deleteByFlat(@RequestParam(name = "flatId") Integer flatId) {
        service.deleteReadingsByFlat(flatId);
        return ResponseEntity.noContent().build();
    }

    /* ---------------- DELETE BY ROOM — ADMIN only ---------------- */
    @DeleteMapping("/by-room")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_EB_READINGS')")
    public ResponseEntity<Void> deleteByRoom(@RequestParam(name = "roomId") Integer roomId) {
        service.deleteReadingsByRoom(roomId);
        return ResponseEntity.noContent().build();
    }
}