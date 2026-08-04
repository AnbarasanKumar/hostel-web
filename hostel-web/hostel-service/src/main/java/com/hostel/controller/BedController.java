package com.hostel.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.BedDTO;
import com.hostel.response.ApiResponse;
import com.hostel.service.BedService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/beds")
@RequiredArgsConstructor
public class BedController {

    private final BedService bedService;

    /* =====================================================
       CREATE BED — ADMIN only
       ===================================================== */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_ROOMS')")
    @PostMapping("/room/{roomId}")
    public ResponseEntity<ApiResponse<BedDTO>> createBed(
            @PathVariable("roomId") Integer roomId) {

        BedDTO bed = bedService.createBed(roomId);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(
                        ApiResponse.<BedDTO>builder()
                                .success(true)
                                .message("Bed created successfully")
                                .data(bed)
                                .timestamp(LocalDateTime.now())
                                .build()
                );
    }

    /* =====================================================
       UPDATE BED STATUS — ADMIN + WARDEN
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ROOMS')")
    @PutMapping("/{bedId}")
    public ResponseEntity<ApiResponse<BedDTO>> updateBedStatus(
            @PathVariable("bedId") Integer bedId,
            @RequestBody BedDTO bedDTO) {

        BedDTO updated = bedService.updateBedStatus(bedId, bedDTO.getIsOccupied());

        return ResponseEntity.ok(
                ApiResponse.<BedDTO>builder()
                        .success(true)
                        .message("Bed status updated successfully")
                        .data(updated)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    /* =====================================================
       DELETE BED — ADMIN only
       ===================================================== */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_ROOMS')")
    @DeleteMapping("/{bedId}")
    public ResponseEntity<Void> deleteBed(
            @PathVariable("bedId") Integer bedId) {

        bedService.deleteBed(bedId);

        return ResponseEntity.noContent().build();
    }

    /* =====================================================
       GET ALL BEDS — ADMIN + WARDEN
       FIX: empty page is now 200, not 404 — same bug as
       RoomController; deleting the last bed used to break
       the grid with a "Failed to load" error.
       ===================================================== */
    @PreAuthorize("hasRole('SUPER_ADMIN') or (hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ROOMS'))")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<BedDTO>>> getAllBeds(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {

        Page<BedDTO> beds = bedService.getAllBeds(page, size);

        return ResponseEntity.ok(
                ApiResponse.<Page<BedDTO>>builder()
                        .success(true)
                        .message("Beds fetched successfully")
                        .data(beds)
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    /* =====================================================
       GET BEDS BY ROOM — ADMIN + WARDEN
       FIX: same 404-on-empty issue fixed here too.
       ===================================================== */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ROOMS')")
    @GetMapping("/room/{roomId}")
    public ResponseEntity<ApiResponse<List<BedDTO>>> getBedsByRoom(
            @PathVariable("roomId") Integer roomId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {

        List<BedDTO> beds = bedService.getBedsByRoom(roomId, page, size);

        return ResponseEntity.ok(
                ApiResponse.<List<BedDTO>>builder()
                        .success(true)
                        .message("Room beds fetched successfully")
                        .data(beds)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }
}