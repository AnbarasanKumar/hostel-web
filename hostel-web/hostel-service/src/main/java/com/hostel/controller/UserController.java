package com.hostel.controller;

import java.security.Principal;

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

import com.hostel.dto.ChangePasswordRequest;
import com.hostel.dto.RegisterRequest;
import com.hostel.dto.ResponsibleContactDto;
import com.hostel.dto.UpdateUserRequest;
import com.hostel.dto.UserResponse;
import com.hostel.response.ApiResponse;
import com.hostel.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Hierarchical RBAC — who can create/manage whom:
 *   ADMIN  -> can register/update/delete WARDEN and TENANT users
 *   WARDEN -> can register/update/delete TENANT users only
 * The actual role + permission-subset validation happens in
 * UserServiceImpl, since it depends on the requester's own role and
 * granted permissions — not something a static @PreAuthorize expression
 * can express on its own.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping("/register")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_WARDENS','PERM_MANAGE_TENANTS')")
    public ResponseEntity<ApiResponse<?>> registerUser(
            @Valid @RequestBody RegisterRequest request,
            Principal principal) {

        if ("ADMIN".equals(request.getRole()) || "SUPER_ADMIN".equals(request.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ApiResponse.error("Cannot create users with elevated roles"));
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(userService.registerUser(request, principal.getName()));
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_WARDENS','PERM_MANAGE_TENANTS')")
    public ResponseEntity<ApiResponse<Page<UserResponse>>> getUsers(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            Principal principal) {
        return ResponseEntity.ok(userService.getAllUsers(page, size, principal.getName()));
    }

    @GetMapping("/users/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_WARDENS','PERM_MANAGE_TENANTS')")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(
            @PathVariable("id") Integer id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_WARDENS','PERM_MANAGE_TENANTS')")
    public ResponseEntity<ApiResponse<?>> updateUser(
            @PathVariable("id") Integer id,
            @Valid @RequestBody UpdateUserRequest request,
            Principal principal) {
        return ResponseEntity.ok(userService.updateUser(id, request, principal.getName()));
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAnyAuthority('PERM_MANAGE_WARDENS','PERM_MANAGE_TENANTS')")
    public ResponseEntity<ApiResponse<?>> deleteUser(
            @PathVariable("id") Integer id,
            Principal principal) {
        return ResponseEntity.ok(userService.deleteUser(id, principal.getName()));
    }

    @GetMapping("/users/me")
    public ResponseEntity<ApiResponse<UserResponse>> getMyProfile(Principal principal) {
        return ResponseEntity.ok(userService.getMyProfile(principal.getName()));
    }

    @PutMapping("/users/me")
    public ResponseEntity<ApiResponse<UserResponse>> updateMyProfile(
            @Valid @RequestBody UpdateUserRequest request,
            Principal principal) {
        return ResponseEntity.ok(userService.updateMyProfile(principal.getName(), request));
    }

    /**
     * Tells a permission-less user exactly who to contact:
     *   ADMIN with no perms  -> Super Admin (static, no per-user record)
     *   WARDEN with no perms -> the ADMIN who owns their hostel
     *   TENANT with no perms -> the WARDEN on their branch, else the
     *                           ADMIN who owns their hostel
     * Deliberately permission-free (no @PreAuthorize) — a user with
     * zero permissions must still be able to find out who to ask.
     */
    @GetMapping("/users/me/responsible-contact")
    public ResponseEntity<ApiResponse<ResponsibleContactDto>> getResponsibleContact(
            Principal principal) {
        return ResponseEntity.ok(userService.resolveResponsibleContact(principal.getName()));
    }

    @PutMapping("/users/me/change-password")
    public ResponseEntity<ApiResponse<?>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Principal principal) {
        return ResponseEntity.ok(userService.changePassword(principal.getName(), request));
    }
}