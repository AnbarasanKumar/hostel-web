package com.hostel.dto;

import java.util.Set;
import com.hostel.entity.Permission;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class AdminRequest {

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Phone is required")
    @Pattern(regexp = "^[6-9]\\d{9}$", message = "Phone must be a 10-digit number") 
    private String phone;

    @Email(message = "Invalid email format")
    @NotBlank(message = "Email is required")
    private String email;

    @NotBlank(message = "Password is required")
    private String password;

    private boolean active = true;

    @NotNull(message = "Hostel is required")
    @Min(value = 1, message = "hostelId must be a valid id")
    private Integer hostelId;

    // Optional initial grant. Null on update = leave current set untouched.
    private Set<Permission> permissions;
}