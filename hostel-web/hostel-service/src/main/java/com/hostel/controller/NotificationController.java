package com.hostel.controller;

import com.hostel.dto.NotificationRequestDto;
import com.hostel.dto.NotificationResponseDto;
import com.hostel.response.ApiResponse;
import com.hostel.service.NotificationService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@CrossOrigin("*")
public class NotificationController {

    private final NotificationService notificationService;

    /** All notifications visible to the logged-in user (branch + role scoped). */
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN','TENANT')")
    @GetMapping
    public ApiResponse<List<NotificationResponseDto>> getMyNotifications() {
        return ApiResponse.success(
                "Notifications fetched successfully",
                notificationService.getMyNotifications()
        );
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN','TENANT')")
    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> getUnreadCount() {
        return ApiResponse.success(
                "Unread count fetched successfully",
                Map.of("count", notificationService.getMyUnreadCount())
        );
    }

    /** Admin/Warden authoring a custom notification/message for their branch. */
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN')")
    @PostMapping
    public ApiResponse<List<NotificationResponseDto>> create(@RequestBody NotificationRequestDto dto) {
        return ApiResponse.success(
                "Notification sent successfully",
                notificationService.createManual(dto)
        );
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN','TENANT')")
    @PutMapping("/{id}/read")
    public ApiResponse<NotificationResponseDto> markAsRead(@PathVariable("id") Integer id) {
        return ApiResponse.success(
                "Notification marked as read",
                notificationService.markAsRead(id)
        );
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN','TENANT')")
    @PutMapping("/read-all")
    public ApiResponse<String> markAllAsRead() {
        notificationService.markAllAsRead();
        return ApiResponse.success("All notifications marked as read");
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN','TENANT')")
    @DeleteMapping("/{id}")
    public ApiResponse<String> delete(@PathVariable("id") Integer id) {
        notificationService.delete(id);
        return ApiResponse.success("Notification deleted successfully");
    }
}
