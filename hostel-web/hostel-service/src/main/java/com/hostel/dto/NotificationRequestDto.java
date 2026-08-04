package com.hostel.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Payload for manually created notifications
 * (Admin/Warden broadcasting a custom message to their branch's tenants).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequestDto {

    @NotBlank(message = "Title is required")
    @Size(max = 150, message = "Title must be at most 150 characters")
    private String title;

    @NotBlank(message = "Message is required")
    @Size(max = 1000, message = "Message must be at most 1000 characters")
    private String message;

    /** Which role(s) should receive this. Defaults to ["TENANT"] if omitted. */
    private List<String> recipientRoles;

    /**
     * Branch id(s) to send to. Null/empty => sender's own branch(es).
     * SUPER_ADMIN may pass explicit branch ids to target one or more branches.
     */
    private List<Integer> branchIds;
}