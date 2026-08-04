package com.hostel.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.RuleRegulationRequestDto;
import com.hostel.dto.RuleRegulationResponseDto;
import com.hostel.response.ApiResponse;
import com.hostel.service.RuleRegulationService;

import lombok.RequiredArgsConstructor;

/**
 * Rules and Regulations module.
 *
 * Permission matrix (role-based, unconditional — not gated behind the
 * assignable PERM_x permission catalog, since Warden/Tenant must always
 * retain view access regardless of what fine-grained permissions an
 * Admin has or hasn't assigned them):
 *
 *   Role     | Create | Edit | Delete | View
 *   ---------|--------|------|--------|-----
 *   ADMIN    |   ✔    |  ✔   |   ✔    |  ✔
 *   WARDEN   |   ✘    |  ✘   |   ✘    |  ✔ (published rules only)
 *   TENANT   |   ✘    |  ✘   |   ✘    |  ✔ (published rules only)
 *
 * SUPER_ADMIN is included alongside ADMIN on write operations since it
 * sits above ADMIN in the role hierarchy (see HostelController/BranchController
 * for the same convention).
 */
@RestController
@RequestMapping("/api/rules-regulations")
@RequiredArgsConstructor
@CrossOrigin("*")
public class RuleRegulationController {

    private final RuleRegulationService ruleRegulationService;

    // ── Create — ADMIN (+ SUPER_ADMIN) only ────────────────────────────────
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN') and hasAuthority('PERM_MANAGE_RULES_REGULATIONS')")
    @PostMapping
    public ApiResponse<RuleRegulationResponseDto> createRule(
            @RequestBody RuleRegulationRequestDto dto) {

        return ApiResponse.success(
                "Rule/Regulation created successfully",
                ruleRegulationService.createRule(dto)
        );
    }

    // ── View — ADMIN, WARDEN, TENANT (+ SUPER_ADMIN) ───────────────────────
 // ── View — ADMIN, WARDEN, TENANT (+ SUPER_ADMIN) ───────────────────────
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN','TENANT') and hasAuthority('PERM_MANAGE_RULES_REGULATIONS')")
    @GetMapping
    public ApiResponse<Page<RuleRegulationResponseDto>> getAllRules(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ApiResponse.success(
                "Rules and regulations fetched successfully",
                ruleRegulationService.getAllRules(PageRequest.of(page, size))
        );
    }
    
    // ── View by id — ADMIN, WARDEN, TENANT (+ SUPER_ADMIN) ─────────────────
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','WARDEN','TENANT') and hasAuthority('PERM_MANAGE_RULES_REGULATIONS')")    @GetMapping("/{id}")
    public ApiResponse<RuleRegulationResponseDto> getRuleById(
            @PathVariable("id") Integer id) {

        return ApiResponse.success(
                "Rule/Regulation fetched successfully",
                ruleRegulationService.getRuleById(id)
        );
    }

    // ── Edit — ADMIN (+ SUPER_ADMIN) only ───────────────────────────────────
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN') and hasAuthority('PERM_MANAGE_RULES_REGULATIONS')")
    @PutMapping("/{id}")
    public ApiResponse<RuleRegulationResponseDto> updateRule(
            @PathVariable("id") Integer id,
            @RequestBody RuleRegulationRequestDto dto) {

        return ApiResponse.success(
                "Rule/Regulation updated successfully",
                ruleRegulationService.updateRule(id, dto)
        );
    }

    // ── Delete — ADMIN (+ SUPER_ADMIN) only ─────────────────────────────────
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN') and hasAuthority('PERM_MANAGE_RULES_REGULATIONS')")
    @DeleteMapping("/{id}")
    public ApiResponse<String> deleteRule(
            @PathVariable("id") Integer id) {

        ruleRegulationService.deleteRule(id);

        return ApiResponse.success("Rule/Regulation deleted successfully");
    }
}
