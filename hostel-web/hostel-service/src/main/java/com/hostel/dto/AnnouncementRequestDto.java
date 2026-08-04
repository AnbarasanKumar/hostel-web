package com.hostel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AnnouncementRequestDto {

    @NotBlank(message = "Title is required")
    @Size(max = 150, message = "Title must be at most 150 characters")
    private String title;

    @NotBlank(message = "Content is required")
    @Size(max = 2000, message = "Content must be at most 2000 characters")
    private String content;

    // Not validated here — this is typically set server-side from the
    // authenticated principal, not trusted from client input.
    private String createdBy;

    // null = broadcast to ALL branches (SUPER_ADMIN only) OR
    // "use my own branch" (ADMIN/WARDEN — auto-resolved server-side)
    private Integer branchId;
}