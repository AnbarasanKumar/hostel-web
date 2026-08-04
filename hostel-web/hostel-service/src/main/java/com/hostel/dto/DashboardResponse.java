package com.hostel.dto;

import java.util.List;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class DashboardResponse {

    // ── Structural counts ─────────────────────────────────────────────────────
    private Integer totalBranches;
    private Integer totalRooms;
    private Integer totalBeds;
    private Integer occupiedBeds;
    private Integer availableBeds;
    private Integer activeTenants;

    // ── EB ────────────────────────────────────────────────────────────────────
    private Double totalUnits;          // current month EB units

    // ── Current-month financials (Rent + EB) ──────────────────────────────────
    /** Total collected this month  = SUM(totalAmount) WHERE PAID */
    private Double rentCollected;

    /** Total pending this month    = SUM(totalAmount) WHERE NOT PAID */
    private Double pendingDues;

    /** Breakdown – rent portion collected this month */
    private Double rentOnlyCollected;

    /** Breakdown – EB portion collected this month */
    private Double ebOnlyCollected;

    /** Breakdown – rent portion pending this month */
    private Double rentOnlyPending;

    /** Breakdown – EB portion pending this month */
    private Double ebOnlyPending;

    /** Number of unpaid records this month */
    private Integer unpaidCount;

    // ── All-time / overall financials (Rent + EB) ─────────────────────────────
    /** All-time collected = SUM(totalAmount) WHERE PAID */
    private Double overallCollected;

    /** All-time pending  = SUM(totalAmount) WHERE NOT PAID */
    private Double overallPending;

    /** All-time rent-only collected */
    private Double overallRentCollected;

    /** All-time EB-only collected */
    private Double overallEBCollected;

    /** All-time rent-only pending */
    private Double overallRentPending;

    /** All-time EB-only pending */
    private Double overallEBPending;

    // ── Per-branch breakdown ──────────────────────────────────────────────────
    private List<BranchDashboardDTO> branches;
}