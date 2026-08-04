package com.hostel.dto;

import java.util.Set;

import com.hostel.entity.Permission;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AssignPermissionsRequest {

    /**
     * The full replacement permission set for the target user.
     * Sending an empty set revokes all previously granted permissions.
     * Every value must be one the requester (assigner) already holds
     * (unless the requester is SUPER_ADMIN, who may grant anything in
     * the catalog) — enforced server-side in PermissionServiceImpl.
     */
    @NotNull(message = "permissions is required (send an empty array to revoke all)")
    private Set<Permission> permissions;
}