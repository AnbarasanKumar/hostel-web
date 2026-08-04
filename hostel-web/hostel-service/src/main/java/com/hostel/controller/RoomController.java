package com.hostel.controller;

import java.security.Principal;

import org.springframework.data.domain.Page;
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
import org.springframework.http.HttpStatus;

import com.hostel.dto.RoomRequest;
import com.hostel.dto.RoomResponse;
import com.hostel.response.ApiResponse;
import com.hostel.service.RoomService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    /* =====================================================
       GET ALL ROOMS (PAGINATION)
       FIX: empty result is a valid state, NOT a 404 —
       returning 404 on an empty page broke the grid after
       the last room in a page/branch was deleted.
       ===================================================== */
    // FIX (RBAC): TENANT keeps read access to their own room context;
    // ADMIN/WARDEN now additionally require MANAGE_ROOMS so an account
    // with permissions: [] can no longer list every room.
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasRole('TENANT') or (hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ROOMS'))")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<RoomResponse>>> getAllRooms(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "unitId", required = false) Integer unitId,
            Principal principal
    ) {
        Page<RoomResponse> rooms = roomService.getAllRooms(page, size, unitId, principal.getName());

        return ResponseEntity.ok(
                ApiResponse.success("Rooms fetched successfully", rooms)
        );
    }

    /* =====================================================
       ADD ROOM
       ===================================================== */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_ROOMS')")
    @PostMapping
    public ResponseEntity<ApiResponse<RoomResponse>> addRoom(
            @Valid @RequestBody RoomRequest request
    ) {

        RoomResponse room = roomService.addRoom(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Room created successfully", room));
    }

    /* =====================================================
       UPDATE ROOM
       ===================================================== */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_ROOMS')")
    @PutMapping("/{roomId}")
    public ResponseEntity<ApiResponse<RoomResponse>> updateRoom(
            @PathVariable("roomId") Integer roomId,
            @Valid @RequestBody RoomRequest request
    ) {

        RoomResponse updatedRoom = roomService.updateRoom(roomId, request);

        if (updatedRoom == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error("Room not found"));
        }

        return ResponseEntity.ok(
                ApiResponse.success("Room updated successfully", updatedRoom)
        );
    }

    /* =====================================================
       DELETE ROOM (204 NO CONTENT)
       ===================================================== */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_ROOMS')")
    @DeleteMapping("/{roomId}")
    public ResponseEntity<Void> deleteRoom(@PathVariable("roomId") Integer roomId) {

        roomService.deleteRoom(roomId);

        return ResponseEntity.noContent().build();
    }
}