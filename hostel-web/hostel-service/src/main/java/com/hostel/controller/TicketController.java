package com.hostel.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.BedLimitDecisionRequest;
import com.hostel.dto.TicketReplyRequest;
import com.hostel.dto.TicketRequest;
import com.hostel.dto.TicketResponse;
import com.hostel.dto.TicketStatsResponse;
import com.hostel.dto.TicketStatusUpdateRequest;
import com.hostel.dto.TicketSummaryResponse;
import com.hostel.entity.TicketCategory;
import com.hostel.entity.TicketStatus;
import com.hostel.response.ApiResponse;
import com.hostel.service.TicketService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Raise Ticket module — support tickets raised by ADMIN and handled by
 * SUPER_ADMIN, including Bed Size / Bed Limit Increase Requests.
 */
@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    // ─── ADMIN: raise & view own tickets ─────────────────────────────────────

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<ApiResponse<TicketResponse>> createTicket(
            @Valid @RequestBody TicketRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Ticket raised successfully", ticketService.createTicket(request)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<TicketSummaryResponse>>> getMyTickets() {
        return ResponseEntity.ok(ApiResponse.success("My tickets", ticketService.getMyTickets()));
    }

    // ─── SUPER_ADMIN: view all tickets & dashboard stats ─────────────────────

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<ApiResponse<List<TicketSummaryResponse>>> getAllTickets(
            @RequestParam(name = "status", required = false) TicketStatus status,
            @RequestParam(name = "category", required = false) TicketCategory category) {

        return ResponseEntity.ok(ApiResponse.success("All tickets", ticketService.getAllTickets(status, category)));
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<TicketStatsResponse>> getStats() {
        return ResponseEntity.ok(ApiResponse.success("Ticket stats", ticketService.getStats()));
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<TicketResponse>> updateStatus(
            @PathVariable("id") Integer id,
            @Valid @RequestBody TicketStatusUpdateRequest request) {

        return ResponseEntity.ok(ApiResponse.success("Ticket status updated", ticketService.updateStatus(id, request)));
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/{id}/bed-limit-decision")
    public ResponseEntity<ApiResponse<TicketResponse>> decideBedLimitRequest(
            @PathVariable("id") Integer id,
            @Valid @RequestBody BedLimitDecisionRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success("Bed limit request decision recorded", ticketService.decideBedLimitRequest(id, request)));
    }

    // ─── Shared: ADMIN (own ticket only) or SUPER_ADMIN (any ticket) ─────────

    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TicketResponse>> getTicketById(@PathVariable("id") Integer id) {
        return ResponseEntity.ok(ApiResponse.success("Ticket detail", ticketService.getTicketById(id)));
    }

    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PostMapping("/{id}/replies")
    public ResponseEntity<ApiResponse<TicketResponse>> addReply(
            @PathVariable("id") Integer id,
            @Valid @RequestBody TicketReplyRequest request) {

        return ResponseEntity.ok(ApiResponse.success("Reply added", ticketService.addReply(id, request)));
    }
}
