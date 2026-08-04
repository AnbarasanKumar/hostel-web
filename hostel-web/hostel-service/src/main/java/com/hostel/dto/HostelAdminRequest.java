package com.hostel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

/**
 * Combined payload for the merged "Hostel + Admin" workflow (single
 * /super-admin/hostels screen). Intentionally minimal: only the fields
 * the create/edit form actually collects.
 *
 * Hostel: name, address, city, bed capacity, price per bed, subscription
 *         duration, an optional supporting document.
 * Admin:  name, phone, email, password.
 *
 * Other Hostel fields (phone/email, Plan) and other User/Admin fields
 * (active, permissions) still exist on the entities and are managed
 * elsewhere (Plans/Subscriptions pages, Activate/Deactivate action,
 * Permissions page) — they are simply not part of this request.
 *
 * PRICING: this form does NOT assign a subscription Plan. Total price
 * shown on the Hostels screen is computed directly as
 * totalBeds * bedPrice, using the bedPrice set here — it has no
 * dependency on the Plans/Subscriptions module. Plan assignment (if the
 * hostel is separately on a Plan) continues to live on the
 * Plans/Subscriptions screens and is untouched by this request.
 *
 * adminPassword is optional on UPDATE only: leave it blank to keep the
 * existing admin's password unchanged. It's required on CREATE.
 *
 * This DTO is bound from BOTH a plain JSON body (@RequestBody) and a
 * multipart/form-data submission (@ModelAttribute) — see
 * SuperAdminController. `document` is only ever populated on the
 * multipart path; JSON submissions simply omit it.
 */
@Data
public class HostelAdminRequest {

    // ── Hostel fields ────────────────────────────────────────────────
    @NotBlank(message = "Hostel name is required")
    @Size(min = 2, max = 100, message = "Hostel name must be between 2 and 100 characters")
    private String name;

    @NotBlank(message = "Address is required")
    @Size(min = 2, max = 200, message = "Address must be between 2 and 200 characters")
    private String address;

    @NotBlank(message = "City is required")
    @Size(max = 50, message = "City must be at most 50 characters")
    private String city;

    /** Bed capacity being set up for this hostel. */
    @Min(value = 1, message = "Total beds must be at least 1")
    private Integer totalBeds;

    /**
     * Price per bed (INR), set directly on this form — decoupled from the
     * Plans/Subscriptions module. Optional: leave blank/0 to set no price
     * yet. Total price shown on the Hostels screen = totalBeds * bedPrice.
     */
    @Min(value = 0, message = "Bed price cannot be negative")
    private Integer bedPrice;

    /** Subscription duration in months — 1 (1 Month), 3 (3 Months), 12 (1 Year). */
    private Integer durationMonths;

    /** Optional supporting document (registration certificate, agreement, etc.). */
    private MultipartFile document;

    // ── Admin fields ─────────────────────────────────────────────────
    @NotBlank(message = "Admin name is required")
    private String adminName;

    @NotBlank(message = "Admin phone is required")
    @Pattern(regexp = "^[6-9]\\d{9}$", message = "Admin phone must be a 10-digit number")
    private String adminPhone;

    @NotBlank(message = "Admin email is required")
    @Email(message = "Admin email must be valid")
    private String adminEmail;

    /** Required on create; leave blank on update to keep the current password. */
    private String adminPassword;
}