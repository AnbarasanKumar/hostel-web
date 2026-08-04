package com.hostel.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import lombok.Data;

@Data
public class ExpenseRequest {

    @Min(value = 1, message = "branchId must be a valid id")
    private long branchId;

    @NotBlank(message = "Category is required")
    private String category;

    @DecimalMin(value = "0.01", message = "Amount must be greater than 0")
    private double amount;

    @NotNull(message = "Expense date is required")
    @PastOrPresent(message = "Expense date cannot be in the future")
    private LocalDate expenseDate;

    private String description;

    // createdBy / createdAt / updatedAt intentionally removed from the
    // request — set server-side from the authenticated principal and
    // LocalDate.now(), not trusted from client input.
}