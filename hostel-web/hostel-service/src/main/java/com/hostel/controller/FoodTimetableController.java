package com.hostel.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.hostel.dto.FoodTimetableDto;
import com.hostel.response.ApiResponse;
import com.hostel.service.FoodTimetableService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/food-timetable")
@RequiredArgsConstructor
public class FoodTimetableController {

    private final FoodTimetableService service;

    /* ================= CREATE — ADMIN + WARDEN only ================= */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_FOOD_TIMETABLE')")
    @PostMapping
    public ResponseEntity<ApiResponse<FoodTimetableDto>> createFoodSchedule(
            @RequestBody FoodTimetableDto dto) {

        FoodTimetableDto response = service.createFoodSchedule(dto);

        return new ResponseEntity<>(
                ApiResponse.success("Food Schedule Created Successfully", response),
                HttpStatus.CREATED);
    }

    /* ================= GET ALL — ADMIN + WARDEN + TENANT (read-only) =================
       CHANGED: now paginated. page/size default to 0/10 when the client
       omits them, via @PageableDefault. */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN','TENANT') and hasAuthority('PERM_MANAGE_FOOD_TIMETABLE')")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<FoodTimetableDto>>> getAllSchedules(
            @PageableDefault(page = 0, size = 10) Pageable pageable) {

        Page<FoodTimetableDto> response = service.getAllSchedules(pageable);

        return ResponseEntity.ok(
                ApiResponse.success("Food Schedules Fetched Successfully", response));
    }

    /* ================= GET BY ID — ADMIN + WARDEN + TENANT (read-only) ================= */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN','TENANT') and hasAuthority('PERM_MANAGE_FOOD_TIMETABLE')")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<FoodTimetableDto>> getScheduleById(
            @PathVariable("id") Integer id) {

        FoodTimetableDto response = service.getScheduleById(id);

        return ResponseEntity.ok(
                ApiResponse.success("Food Schedule Fetched Successfully", response));
    }

    /* ================= UPDATE — ADMIN + WARDEN only ================= */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN') and hasAuthority('PERM_MANAGE_FOOD_TIMETABLE')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<FoodTimetableDto>> updateSchedule(
            @PathVariable("id") Integer id,
            @RequestBody FoodTimetableDto dto) {

        FoodTimetableDto response = service.updateSchedule(id, dto);

        return ResponseEntity.ok(
                ApiResponse.success("Food Schedule Updated Successfully", response));
    }

    /* ================= DELETE — ADMIN only ================= */
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('PERM_MANAGE_FOOD_TIMETABLE')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<String>> deleteSchedule(
            @PathVariable("id") Integer id) {

        service.deleteSchedule(id);

        return ResponseEntity.ok(
                ApiResponse.success("Food Schedule Deleted Successfully"));
    }
}