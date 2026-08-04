package com.hostel.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.SubscriptionAddOnRequest;
import com.hostel.dto.SubscriptionPaymentResponse;
import com.hostel.dto.SubscriptionRenewRequest;
import com.hostel.dto.SubscriptionResponse;
import com.hostel.response.ApiResponse;
import com.hostel.service.SubscriptionService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * ADMIN-facing subscription/billing endpoints. Deliberately left OUT of
 * the SubscriptionAccessFilter's block list so an ADMIN whose subscription
 * has expired can still view their status and renew.
 */
@RestController
@RequestMapping("/api/subscriptions")
@RequiredArgsConstructor
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    @GetMapping("/me")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> getMySubscription(Principal principal) {
        return ResponseEntity.ok(subscriptionService.getMySubscription(principal.getName()));
    }

    @GetMapping("/me/history")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<SubscriptionPaymentResponse>>> getMyPaymentHistory(Principal principal) {
        return ResponseEntity.ok(subscriptionService.getMyPaymentHistory(principal.getName()));
    }

    @PostMapping("/me/renew")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> renew(
            @Valid @RequestBody SubscriptionRenewRequest request,
            Principal principal) {
        return ResponseEntity.ok(subscriptionService.renewMySubscription(principal.getName(), request));
    }
    
    @PostMapping("/my/add-on-beds")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> addOnBeds(
            Authentication authentication,
            @Valid @RequestBody SubscriptionAddOnRequest request) {
        return ResponseEntity.ok(subscriptionService.addOnBeds(authentication.getName(), request));
    }
}