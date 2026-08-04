package com.hostel.controller;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.hostel.dto.DamageDTO;
import com.hostel.entity.Tenant;
import com.hostel.repository.TenantRepository;
import com.hostel.response.ApiResponse;
import com.hostel.service.DamageService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/damages")
@RequiredArgsConstructor
public class DamageController {

    private final DamageService    damageService;
    private final TenantRepository tenantRepository;

    /* ---------------- CREATE — ADMIN + WARDEN ---------------- */
    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_DAMAGES')")
    public ResponseEntity<ApiResponse<DamageDTO>> createDamage(
            @RequestParam("hostelId") Integer hostelId,
            @RequestParam("branchId") Integer branchId,
            // ── Multi-room support: a damage can now cover more than one room
            // (e.g. Room 101 + Room 102 damaged together) ──────────────────
            @RequestParam("roomIds") List<Integer> roomIds,
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam("damageDate") String damageDate,
            @RequestParam("totalAmount") Double totalAmount,
            @RequestParam("tenantIds") List<Integer> tenantIds,
            @RequestParam(value = "notes", required = false) String notes,
            @RequestParam(value = "photos", required = false) List<MultipartFile> photos,
            Principal principal) {

        DamageDTO dto = DamageDTO.builder()
                .hostelId(hostelId)
                .branchId(branchId)
                .roomIds(roomIds)
                .title(title)
                .description(description)
                .damageDate(LocalDate.parse(damageDate))
                .totalAmount(totalAmount)
                .tenantIds(tenantIds)
                .notes(notes)
                .build();

        DamageDTO saved = damageService.createDamage(dto, photos, principal.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Damage record created successfully", saved));
    }

    /* ---------------- UPDATE — ADMIN + WARDEN ---------------- */
    @PutMapping(value = "/{id}", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_DAMAGES')")
    public ResponseEntity<ApiResponse<DamageDTO>> updateDamage(
            @PathVariable("id") Integer id,
            // ── Optional: only present when the admin is changing which rooms
            // this damage covers (blocked server-side once anything is billed) ──
            @RequestParam(value = "roomIds", required = false) List<Integer> roomIds,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "damageDate", required = false) String damageDate,
            @RequestParam(value = "totalAmount", required = false) Double totalAmount,
            @RequestParam(value = "tenantIds", required = false) List<Integer> tenantIds,
            @RequestParam(value = "notes", required = false) String notes,
            @RequestParam(value = "photos", required = false) List<MultipartFile> photos) {

        DamageDTO dto = DamageDTO.builder()
                .roomIds(roomIds)
                .title(title)
                .description(description)
                .damageDate(damageDate != null ? LocalDate.parse(damageDate) : null)
                .totalAmount(totalAmount)
                .tenantIds(tenantIds)
                .notes(notes)
                .build();

        DamageDTO updated = damageService.updateDamage(id, dto, photos);
        return ResponseEntity.ok(ApiResponse.success("Damage record updated successfully", updated));
    }

    /* ---------------- UPDATE STATUS — ADMIN + WARDEN ---------------- */
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_DAMAGES')")
    public ResponseEntity<ApiResponse<DamageDTO>> updateStatus(
            @PathVariable("id") Integer id,
            @RequestParam("status") String status) {

        DamageDTO updated = damageService.updateStatus(id, status);
        return ResponseEntity.ok(ApiResponse.success("Damage status updated successfully", updated));
    }

    /* ---------------- DELETE — ADMIN + WARDEN ---------------- */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_DAMAGES')")
    public ResponseEntity<Void> deleteDamage(@PathVariable("id") Integer id) {
        damageService.deleteDamage(id);
        return ResponseEntity.noContent().build();
    }

    /* ---------------- LIST (paged) — ADMIN + WARDEN ---------------- */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_DAMAGES')")
    public ResponseEntity<ApiResponse<Page<DamageDTO>>> getAllDamages(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            Principal principal) {

        Page<DamageDTO> data = damageService.getAllDamages(page, size, principal.getName());
        return ResponseEntity.ok(ApiResponse.success("Damage records fetched successfully", data));
    }

    /* ---------------- GET ONE — ADMIN + WARDEN + TENANT(self) ---------------- */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_DAMAGES') or hasRole('TENANT')")
    public ResponseEntity<ApiResponse<DamageDTO>> getDamageById(
            @PathVariable("id") Integer id, Authentication authentication) {

        DamageDTO dto = damageService.getDamageById(id);

        boolean isTenant = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_TENANT"));
        if (isTenant) {
            Tenant loggedInTenant = tenantRepository.findByEmail(authentication.getName())
                    .orElseThrow(() -> new RuntimeException("Tenant not found: " + authentication.getName()));
            boolean isResponsible = dto.getTenantIds() != null && dto.getTenantIds().contains(loggedInTenant.getId());
            if (!isResponsible) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("Access denied: you can only view damage records assigned to you"));
            }
        }

        return ResponseEntity.ok(ApiResponse.success("Damage record fetched", dto));
    }

    /* ---------------- TENANT HISTORY (paged) — ADMIN + WARDEN + TENANT(self) ---------------- */
    @GetMapping("/tenant/{tenantId}")
    @PreAuthorize("hasRole('TENANT') or (hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_DAMAGES'))")
    public ResponseEntity<ApiResponse<Page<DamageDTO>>> getDamagesByTenant(
            @PathVariable("tenantId") Integer tenantId,
            @PageableDefault(size = 10) Pageable pageable,
            Authentication authentication) {

        boolean isTenant = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_TENANT"));

        if (isTenant) {
            Tenant loggedInTenant = tenantRepository.findByEmail(authentication.getName())
                    .orElseThrow(() -> new RuntimeException("Tenant not found: " + authentication.getName()));
            if (!loggedInTenant.getId().equals(tenantId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("Access denied: you can only view your own damage records"));
            }
        }

        Page<DamageDTO> data = damageService.getDamagesByTenantId(tenantId, pageable);
        return ResponseEntity.ok(ApiResponse.success("Tenant damage history fetched", data));
    }
}