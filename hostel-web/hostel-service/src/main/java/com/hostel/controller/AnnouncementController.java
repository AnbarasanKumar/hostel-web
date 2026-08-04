package com.hostel.controller;

import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.AnnouncementRequestDto;
import com.hostel.dto.AnnouncementResponseDto;
import com.hostel.response.ApiResponse;
import com.hostel.service.AnnouncementService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/announcements")
@RequiredArgsConstructor
@CrossOrigin("*")
public class AnnouncementController {

    private final AnnouncementService announcementService;

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ANNOUNCEMENTS')")
    @PostMapping
    public ApiResponse<AnnouncementResponseDto> createAnnouncement(
            @RequestBody AnnouncementRequestDto dto) {

        return ApiResponse.success(
                "Announcement created successfully",
                announcementService.createAnnouncement(dto)
        );
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN','TENANT') and hasAuthority('PERM_MANAGE_ANNOUNCEMENTS')")
    public ApiResponse<Page<AnnouncementResponseDto>> getAllAnnouncements(
            @PageableDefault(page = 0, size = 10) Pageable pageable) {

        return ApiResponse.success(
                "Announcements fetched successfully",
                announcementService.getAllAnnouncements(pageable)
        );
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN','TENANT') and hasAuthority('PERM_MANAGE_ANNOUNCEMENTS')")
    @GetMapping("/{id}")
    public ApiResponse<AnnouncementResponseDto> getAnnouncementById(
            @PathVariable("id") Integer id) {

        return ApiResponse.success(
                "Announcement fetched successfully",
                announcementService.getAnnouncementById(id)
        );
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ANNOUNCEMENTS')")
    @PutMapping("/{id}")
    public ApiResponse<AnnouncementResponseDto> updateAnnouncement(
            @PathVariable("id") Integer id,
            @RequestBody AnnouncementRequestDto dto) {

        return ApiResponse.success(
                "Announcement updated successfully",
                announcementService.updateAnnouncement(id, dto)
        );
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ANNOUNCEMENTS')")
    @PostMapping("/{id}/share-whatsapp")
    public ApiResponse<Map<String, String>> shareAnnouncement(
            @PathVariable("id") Integer id) {

        return ApiResponse.success(
                "WhatsApp messages sent",
                announcementService.shareAnnouncementToWhatsApp(id)
        );
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_ANNOUNCEMENTS')")
    @DeleteMapping("/{id}")
    public ApiResponse<String> deleteAnnouncement(
            @PathVariable("id") Integer id) {

        announcementService.deleteAnnouncement(id);

        return ApiResponse.success("Announcement deleted successfully");
    }
}