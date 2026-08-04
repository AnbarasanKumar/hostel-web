package com.hostel.dto;

import java.util.Set;

import lombok.Data;

@Data
public class AdminResponse {

    private Integer id;
    private String name;
    private String phone;
    private String email;
    private String role;
    private boolean active;

    // ─── NEW: assigned hostel (SUPER_ADMIN → ADMIN scoping) ────────────
    private Integer hostelId;
    private String  hostelName;
    // ─────────────────────────────────────────────────────────────────

    // ─── NEW: hierarchical RBAC permission set granted by SUPER_ADMIN ──
    private Set<String> permissions;
    // ─────────────────────────────────────────────────────────────────
}