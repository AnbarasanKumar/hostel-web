//package com.hostel.dto;
//
//import lombok.AllArgsConstructor;
//import lombok.Builder;
//import lombok.Data;
//import lombok.NoArgsConstructor;
//
//@Data
//@Builder
//@NoArgsConstructor
//@AllArgsConstructor
//public class AuthResponse {
//    private String token;
//    private String refreshToken;
//    private String role;
//    private Integer branchId;
//    private String unitName;
//    private String email;
//    private String name;
//    private String phone;
//
//    // ─── NEW: the logged-in user's own id ──────────────────────
//    private Integer userId;
//    // ─────────────────────────────────────────────────────────
//
//    // ─── NEW: assigned hostel (ADMIN scoping) ──────────────────
//    private Integer hostelId;
//    private String  hostelName;
//    // ─────────────────────────────────────────────────────────
//
//    // ─── NEW: subscription expiry gating (ADMIN only) ──────────
//    /** true when this ADMIN's hostel subscription end date has passed.
//     *  Always null/false for non-ADMIN roles. Drives the frontend's
//     *  immediate post-login redirect into "Subscription Expired" mode,
//     *  ahead of any API call confirming it. */
//    private Boolean subscriptionExpired;
//    // ─────────────────────────────────────────────────────────
//    
//    private Integer tenantId;
//}




















package com.hostel.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private String refreshToken;
    private String role;
    private Integer branchId;
    private String unitName;
    private String email;
    private String name;
    private String phone;

    // ─── NEW: the logged-in user's own id ──────────────────────
    private Integer userId;
    // ─────────────────────────────────────────────────────────

    // ─── NEW: assigned hostel (ADMIN scoping) ──────────────────
    private Integer hostelId;
    private String  hostelName;
    // ─────────────────────────────────────────────────────────

    // ─── NEW: subscription expiry gating (ADMIN only) ──────────
    /** true when this ADMIN's hostel subscription end date has passed.
     *  Always null/false for non-ADMIN roles. Drives the frontend's
     *  immediate post-login redirect into "Subscription Expired" mode,
     *  ahead of any API call confirming it. */
    private Boolean subscriptionExpired;
    // ─────────────────────────────────────────────────────────

    // ─── NEW: hostel operational status gating (ADMIN/WARDEN/TENANT) ──
    /** "ACTIVE" / "INACTIVE" / "SUSPENDED" — the hostel's status as set by
     *  SUPER_ADMIN. Null for SUPER_ADMIN itself (not hostel-scoped).
     *  Non-ACTIVE drives the frontend's immediate post-login redirect
     *  into "Profile only" mode, ahead of any API call confirming it. */
    private String hostelStatus;
    // ─────────────────────────────────────────────────────────
    
    private Integer tenantId;
}