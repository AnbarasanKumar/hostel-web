package com.hostel.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnnouncementResponseDto {

    private Integer id;

    private String title;

    private String content;

    private String createdBy;

    private LocalDateTime createdAt;

    private Integer branchId;

    private String branchName;
}