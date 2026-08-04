package com.hostel.controller;

import java.security.Principal;

import org.springframework.data.domain.Page;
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

import com.hostel.dto.FlatRequestDTO;
import com.hostel.dto.FlatResponseDTO;
import com.hostel.service.FlatService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/flats")
@RequiredArgsConstructor
public class FlatController {

    private final FlatService flatService;

    /* ================= CREATE — ADMIN only, requires manage permission ================= */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_FLAT')")
    @PostMapping
    public FlatResponseDTO create(@Valid @RequestBody FlatRequestDTO dto) {
        return flatService.createFlat(dto);
    }

    /* ================= UPDATE — ADMIN only, requires manage permission ================= */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_FLAT')")
    @PutMapping("/{id}")
    public FlatResponseDTO update(@PathVariable("id") Integer id,
                                  @Valid @RequestBody FlatRequestDTO dto) {
        return flatService.updateFlat(id, dto);
    }

    /* ================= DELETE — ADMIN only, requires manage permission ================= */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_FLAT')")
    @DeleteMapping("/{id}")
    public void delete(@PathVariable("id") Integer id) {
        flatService.deleteFlat(id);
    }

    /* ================= GET ONE — ADMIN + WARDEN
       FIX: dropped hasAuthority('PERM_MANAGE_FLAT') from read-only GETs.
       Reading flat data (e.g. for dropdowns in EB Readings, Rooms, Reports)
       is reference-data access, not "managing" flats, and shouldn't require
       the same fine-grained permission as create/update/delete. Any
       ADMIN/WARDEN can now view flats regardless of whether they've been
       granted PERM_MANAGE_FLAT specifically. ================= */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/{id}")
    public FlatResponseDTO getOne(@PathVariable("id") Integer id) {
        return flatService.getFlatById(id);
    }

    /* ================= GET ALL (PAGINATED) — ADMIN + WARDEN (read-only) ================= */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping
    public Page<FlatResponseDTO> getAll(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            Principal principal) {
        return flatService.getAllFlats(page, size, principal.getName());
    }

    /* ================= GET BY BRANCH — ADMIN + WARDEN (read-only) ================= */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/branch/{branchId}")
    public Page<FlatResponseDTO> getByBranch(
            @PathVariable("branchId") Integer branchId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return flatService.getFlatsByBranch(branchId, page, size);
    }
}