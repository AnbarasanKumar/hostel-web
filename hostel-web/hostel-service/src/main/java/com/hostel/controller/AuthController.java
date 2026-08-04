package com.hostel.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.AuthRequest;
import com.hostel.dto.AuthResponse;
import com.hostel.entity.Role;
import com.hostel.entity.User;
import com.hostel.repository.HostelRepository;
import com.hostel.repository.TenantRepository;
import com.hostel.repository.UserRepository;
import com.hostel.response.ApiResponse;
import com.hostel.service.SubscriptionService;
import com.hostel.utils.CustomUserDetails;
import com.hostel.utils.JwtService;
import com.hostel.utils.AccountStatusHelper;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;

    // ── NEW: needed to resolve tenantId for TENANT-role logins ──
    private final TenantRepository tenantRepository;

    // ── NEW: subscription expiry gating (ADMIN only) ──
    private final SubscriptionService subscriptionService;

    // ── NEW: hostel operational status gating (ADMIN/WARDEN/TENANT) ──
    private final HostelRepository hostelRepository;

    // ── NEW: tailored deactivation message for the refresh-token path ──
    private final AccountStatusHelper accountStatusHelper;

    /** true only for an ADMIN whose hostel subscription has expired; null for every other role. */
    private Boolean resolveSubscriptionExpired(User user, Integer hostelId) {
        if (user.getRole() != Role.ADMIN) return null;
        return !subscriptionService.isHostelSubscriptionActive(hostelId);
    }

    /**
     * "ACTIVE" / "INACTIVE" / "SUSPENDED" for ADMIN/WARDEN/TENANT — the same
     * effective-hostel resolution HostelStatusAccessFilter uses (ADMIN via
     * user.hostel directly, WARDEN/TENANT via user.branch.hostel, since
     * user.hostel is null for those two roles by design). Null for
     * SUPER_ADMIN, which isn't scoped to a single hostel.
     */
    private String resolveHostelStatus(User user) {
        if (user.getRole() == Role.SUPER_ADMIN) return null;

        Integer effectiveHostelId = null;
        if (user.getHostel() != null) {
            effectiveHostelId = user.getHostel().getId();
        } else if (user.getBranch() != null && user.getBranch().getHostel() != null) {
            effectiveHostelId = user.getBranch().getHostel().getId();
        }
        if (effectiveHostelId == null) return null;

        return hostelRepository.findById(effectiveHostelId)
                .map(h -> h.getStatus().name())
                .orElse(null);
    }

    /** Resolves the linked Tenant.id for a TENANT-role user, or null for
     *  every other role / if no link exists. Shared by login + refresh
     *  so the two endpoints can never drift out of sync on this field. */
    private Integer resolveTenantId(User user) {
        if (user.getRole() != Role.TENANT) return null;
        return tenantRepository.findByUser_Id(user.getId())
                .map(t -> t.getId())
                .orElse(null);
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody AuthRequest request) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.getEmail(),
                                request.getPassword()
                        )
                );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        User user = userDetails.getUser();

        String accessToken = jwtService.generateToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        // Safely extract Branch Details
        Integer branchId = null;
        String unitName = null;
        if (user.getBranch() != null) {
            branchId = user.getBranch().getId();
            // Change to getUnitName() or getName() depending on your Branch entity definition
            unitName = user.getBranch().getUnitName(); 
        }

        // Safely extract Hostel Details directly from database relationships
        Integer hostelId = null;
        String hostelName = null;
        if (user.getHostel() != null) {
            hostelId = user.getHostel().getId();
            hostelName = user.getHostel().getName();
        }

        // ── NEW: resolve the Tenant row linked to this login, if any ──
        Integer tenantId = resolveTenantId(user);

        // ── NEW: subscription expiry gating (ADMIN only) ──
        Boolean subscriptionExpired = resolveSubscriptionExpired(user, hostelId);

        // ── NEW: hostel operational status gating (ADMIN/WARDEN/TENANT) ──
        String hostelStatus = resolveHostelStatus(user);

        AuthResponse response = AuthResponse.builder()
                .token(accessToken)
                .refreshToken(refreshToken)
                .role(user.getRole().name())
                .branchId(branchId)
                .unitName(unitName)     
                .email(user.getEmail())
                .name(user.getName())
                .phone(user.getPhone())
                .userId(user.getId())
                .hostelId(hostelId)     
                .hostelName(hostelName)
                .tenantId(tenantId)
                .subscriptionExpired(subscriptionExpired)
                .hostelStatus(hostelStatus)
                .build();

        return ResponseEntity.ok(ApiResponse.success("Login successful", response));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<Map<String, Object>>> refreshToken(
            @RequestBody Map<String, String> request) {

        String refreshToken = request.get("refreshToken");

        if (!jwtService.isTokenValid(refreshToken)) {
            return ResponseEntity.status(401)
                    .body(ApiResponse.error("Invalid refresh token"));
        }

        String email = jwtService.extractUsername(refreshToken);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // ── NEW: a Checked_Out/Absconded tenant (or any deactivated
        // account) must not be able to mint a fresh access token just
        // because their refresh token hasn't expired yet — otherwise
        // deactivation could be bypassed for as long as the refresh
        // token remains valid. ──
        if (!user.isActive()) {
            return ResponseEntity.status(403)
                    .body(ApiResponse.error(accountStatusHelper.resolveDeactivationMessage(user)));
        }

        String newAccessToken = jwtService.generateToken(user);

        Integer branchId = null;
        String unitName = null;
        if (user.getBranch() != null) {
            branchId = user.getBranch().getId();
            unitName = user.getBranch().getUnitName(); 
        }

        Integer hostelId = null;
        String hostelName = null;
        if (user.getHostel() != null) {
            hostelId = user.getHostel().getId();
            hostelName = user.getHostel().getName();
        }

        // ── NEW: resolve the Tenant row linked to this login, if any ──
        Integer tenantId = resolveTenantId(user);

        // ── NEW: subscription expiry gating (ADMIN only) ──
        Boolean subscriptionExpired = resolveSubscriptionExpired(user, hostelId);

        // ── NEW: hostel operational status gating (ADMIN/WARDEN/TENANT) ──
        String hostelStatus = resolveHostelStatus(user);

        Map<String, Object> data = new HashMap<>();
        data.put("token", newAccessToken);
        data.put("branchId", branchId);
        data.put("unitName", unitName); 
        data.put("userId", user.getId());
        data.put("hostelId", hostelId);
        data.put("hostelName", hostelName);
        data.put("tenantId", tenantId);
        data.put("subscriptionExpired", subscriptionExpired);
        data.put("hostelStatus", hostelStatus);

        return ResponseEntity.ok(
                ApiResponse.success("Token refreshed", data)
        );
    }
}