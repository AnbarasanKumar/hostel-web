package com.hostel.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.AssignPermissionsRequest;
import com.hostel.dto.PermissionCatalogItem;
import com.hostel.dto.UserPermissionsResponse;
import com.hostel.entity.User;
import com.hostel.exception.ResourceNotFoundException;
import com.hostel.repository.UserRepository;
import com.hostel.response.ApiResponse;
import com.hostel.service.PermissionService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Hierarchical permission management:
 *   ADMIN  → assigns permissions to WARDEN and TENANT
 *   WARDEN → assigns permissions to TENANT
 * A user can only ever grant a subset of the permissions they hold.
 *
 * SUPER_ADMIN does not manage individual permissions through this module —
 * Admins receive full permissions automatically when SUPER_ADMIN creates
 * their account (see SuperAdminServiceImpl), so these endpoints are
 * intentionally off-limits to SUPER_ADMIN to prevent it from being used as
 * a back door around that flow.
 */
@RestController
@RequestMapping("/api/permissions")
@RequiredArgsConstructor
public class PermissionController {

    private final PermissionService permissionService;
    private final UserRepository userRepository;

    private User currentUser(Principal principal) {
        return userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    /** Full list of permissions that exist in the system (for building the UI matrix). */
    @GetMapping("/catalog")
    public ResponseEntity<ApiResponse<List<PermissionCatalogItem>>> catalog() {
        return ResponseEntity.ok(ApiResponse.success("Permission catalog", permissionService.getFullCatalog()));
    }

    /** Permissions the logged-in user is allowed to hand down to a subordinate role. */
    @GetMapping("/assignable")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public ResponseEntity<ApiResponse<List<PermissionCatalogItem>>> assignable(Principal principal) {
        User me = currentUser(principal);
        return ResponseEntity.ok(
                ApiResponse.success("Permissions you can assign", permissionService.getAssignablePermissionCatalog(me)));
    }

    /** View a specific (subordinate, or your own) user's current permission set. */
    @GetMapping("/user/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN','TENANT')")
    public ResponseEntity<ApiResponse<UserPermissionsResponse>> getUserPermissions(
            @PathVariable("id") Integer id, Principal principal) {
        User me = currentUser(principal);
        return ResponseEntity.ok(permissionService.getUserPermissions(id, me));
    }

    /** Assign (replace) a subordinate user's permission set. */
    @PutMapping("/user/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public ResponseEntity<ApiResponse<UserPermissionsResponse>> assign(
            @PathVariable("id") Integer id,
            @Valid @RequestBody AssignPermissionsRequest request,
            Principal principal) {
        User me = currentUser(principal);
        return ResponseEntity.ok(permissionService.assignPermissions(id, request.getPermissions(), me));
    }
}