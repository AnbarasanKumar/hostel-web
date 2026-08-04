package com.hostel.controller;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.BranchCleaningSummaryDTO;
import com.hostel.dto.CleanerWorkSummaryDTO;
import com.hostel.dto.MaintenanceDashboardResponse;
import com.hostel.dto.MaintenanceRequest;
import com.hostel.dto.MaintenanceResponse;
import com.hostel.entity.CleaningStatus;
import com.hostel.response.ApiResponse;
import com.hostel.service.MaintenanceService;
import com.hostel.utils.ReportExportUtil;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Maintenance / Housekeeping module.
 *
 * WARDEN:        full CRUD over cleaning tasks (create, reassign, update
 *                status, delete) for rooms in their own branch.
 * ADMIN/SUPER_ADMIN: read-only — dashboard + reports across branches
 *                they administer.
 * TENANT:        no access (no endpoints exposed here).
 */
@RestController
@RequestMapping("/api/maintenance")
@RequiredArgsConstructor
public class MaintenanceController {

    private final MaintenanceService maintenanceService;
    private final ReportExportUtil exportUtil;

    // ══════════════════════════════════════════════════════════════════════
    // WARDEN — CRUD on cleaning tasks
    // ══════════════════════════════════════════════════════════════════════

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @PostMapping("/tasks")
    public ResponseEntity<ApiResponse<MaintenanceResponse>> createTask(
            @Valid @RequestBody MaintenanceRequest request) {

        MaintenanceResponse task = maintenanceService.createTask(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Cleaning task created successfully", task));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/tasks")
    public ResponseEntity<ApiResponse<Page<MaintenanceResponse>>> getAllTasks(
            @PageableDefault(page = 0, size = 10) Pageable pageable) {
        return ResponseEntity.ok(
                ApiResponse.success("Cleaning tasks fetched successfully", maintenanceService.getAllTasks(pageable)));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @PutMapping("/tasks/{id}")
    public ResponseEntity<ApiResponse<MaintenanceResponse>> updateTask(
            @PathVariable("id") Integer id,
            @Valid @RequestBody MaintenanceRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success("Cleaning task updated successfully",
                        maintenanceService.updateTask(id, request)));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @PutMapping("/tasks/{id}/status")
    public ResponseEntity<ApiResponse<MaintenanceResponse>> updateStatus(
            @PathVariable("id") Integer id,
            @RequestParam("status") CleaningStatus status) {

        return ResponseEntity.ok(
                ApiResponse.success("Cleaning status updated successfully",
                        maintenanceService.updateStatus(id, status)));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @DeleteMapping("/tasks/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable("id") Integer id) {
        maintenanceService.deleteTask(id);
        return ResponseEntity.noContent().build();
    }

    // ══════════════════════════════════════════════════════════════════════
    // SHARED READ — task detail / history / current room status
    // ══════════════════════════════════════════════════════════════════════

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/tasks/{id}")
    public ResponseEntity<ApiResponse<MaintenanceResponse>> getTask(@PathVariable("id") Integer id) {
        return ResponseEntity.ok(ApiResponse.success("Task fetched successfully", maintenanceService.getTask(id)));
    }

    /** Daily / weekly / monthly cleaning records, anchored on today. */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/records")
    public ResponseEntity<ApiResponse<List<MaintenanceResponse>>> getRecords(
            @RequestParam(name = "period", defaultValue = "daily") String period) {

        return ResponseEntity.ok(
                ApiResponse.success("Cleaning records fetched successfully",
                        maintenanceService.getRecordsByPeriod(period)));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/records/range")
    public ResponseEntity<ApiResponse<List<MaintenanceResponse>>> getRecordsByRange(
            @RequestParam("from") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam("to") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {

        return ResponseEntity.ok(
                ApiResponse.success("Cleaning records fetched successfully",
                        maintenanceService.getRecordsByDateRange(from, to)));
    }

    /** Current cleaning status of every room (rooms with no history default to PENDING). */
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/rooms/status")
    public ResponseEntity<ApiResponse<List<MaintenanceResponse>>> getCurrentRoomStatus() {
        return ResponseEntity.ok(
                ApiResponse.success("Room cleaning status fetched successfully",
                        maintenanceService.getCurrentStatusByRoom()));
    }

    // ══════════════════════════════════════════════════════════════════════
    // ADMIN DASHBOARD (view-only; also usable by Warden/SuperAdmin)
    // ══════════════════════════════════════════════════════════════════════

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<MaintenanceDashboardResponse>> getDashboard() {
        return ResponseEntity.ok(
                ApiResponse.success("Maintenance dashboard fetched successfully",
                        maintenanceService.getDashboard()));
    }

    // ══════════════════════════════════════════════════════════════════════
    // REPORTS
    // ══════════════════════════════════════════════════════════════════════

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/reports/branch-wise")
    public ResponseEntity<ApiResponse<List<BranchCleaningSummaryDTO>>> getBranchWiseReport() {
        return ResponseEntity.ok(
                ApiResponse.success("Branch-wise cleaning report fetched successfully",
                        maintenanceService.getBranchWiseReport()));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/reports/pending")
    public ResponseEntity<ApiResponse<List<MaintenanceResponse>>> getPendingReport() {
        return ResponseEntity.ok(
                ApiResponse.success("Pending cleaning report fetched successfully",
                        maintenanceService.getPendingCleaningReport()));
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/reports/cleaner-performance")
    public ResponseEntity<ApiResponse<List<CleanerWorkSummaryDTO>>> getCleanerPerformanceReport(
            @RequestParam(name = "period", defaultValue = "monthly") String period) {

        return ResponseEntity.ok(
                ApiResponse.success("Cleaner performance report fetched successfully",
                        maintenanceService.getCleanerPerformanceReport(period)));
    }

    // ── Exports (Excel / PDF) ──────────────────────────────────────────────

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/reports/branch-wise/export")
    public ResponseEntity<byte[]> exportBranchWiseReport(
            @RequestParam(name = "format", defaultValue = "excel") String format) {

        List<String> headers = List.of("Branch", "Total Rooms", "Cleaned", "Pending", "In Progress", "Progress %");
        List<List<String>> rows = new ArrayList<>();
        for (BranchCleaningSummaryDTO b : maintenanceService.getBranchWiseReport()) {
            rows.add(List.of(
                    nullSafe(b.getBranchName()),
                    String.valueOf(b.getTotalRooms()),
                    String.valueOf(b.getCleaned()),
                    String.valueOf(b.getPending()),
                    String.valueOf(b.getInProgress()),
                    b.getProgressPercent() + "%"));
        }
        return respondWithFile("branch-wise-cleaning-report", "Branch-wise Cleaning Report", headers, rows, format);
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/reports/pending/export")
    public ResponseEntity<byte[]> exportPendingReport(
            @RequestParam(name = "format", defaultValue = "excel") String format) {

        List<String> headers = List.of("Room", "Branch", "Status", "Cleaner", "Scheduled Date");
        List<List<String>> rows = new ArrayList<>();
        for (MaintenanceResponse m : maintenanceService.getPendingCleaningReport()) {
            rows.add(List.of(
                    nullSafe(m.getRoomNumber()),
                    nullSafe(m.getBranchName()),
                    m.getStatus() != null ? m.getStatus().name() : "PENDING",
                    nullSafe(m.getCleanerName()),
                    m.getScheduledDate() != null ? m.getScheduledDate().toString() : ""));
        }
        return respondWithFile("pending-cleaning-report", "Pending Cleaning Report", headers, rows, format);
    }

    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @GetMapping("/reports/cleaner-performance/export")
    public ResponseEntity<byte[]> exportCleanerPerformanceReport(
            @RequestParam(name = "format", defaultValue = "excel") String format,
            @RequestParam(name = "period", defaultValue = "monthly") String period) {

        List<String> headers = List.of(
                "Cleaner", "Branch", "Cleaned Today", "Cleaned This Week", "Cleaned This Month", "Active Assignments");
        List<List<String>> rows = new ArrayList<>();
        for (CleanerWorkSummaryDTO c : maintenanceService.getCleanerPerformanceReport(period)) {
            rows.add(List.of(
                    nullSafe(c.getCleanerName()),
                    nullSafe(c.getBranchName()),
                    String.valueOf(c.getRoomsCleanedToday()),
                    String.valueOf(c.getRoomsCleanedThisWeek()),
                    String.valueOf(c.getRoomsCleanedThisMonth()),
                    String.valueOf(c.getTotalAssignedActive())));
        }
        return respondWithFile("cleaner-performance-report", "Cleaner Performance Report", headers, rows, format);
    }

    // ── export helpers ──────────────────────────────────────────────────────

    private String nullSafe(String value) {
        return value == null ? "" : value;
    }

    private ResponseEntity<byte[]> respondWithFile(
            String fileBaseName, String title, List<String> headers, List<List<String>> rows, String format) {

        boolean pdf = "pdf".equalsIgnoreCase(format);
        byte[] content = pdf ? exportUtil.toPdf(title, headers, rows) : exportUtil.toExcel(title, headers, rows);
        String filename = fileBaseName + (pdf ? ".pdf" : ".xlsx");
        MediaType mediaType = pdf
                ? MediaType.APPLICATION_PDF
                : MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(content);
    }
}