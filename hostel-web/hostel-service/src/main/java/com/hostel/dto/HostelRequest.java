package com.hostel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HostelRequest {

    @NotBlank(message = "Hostel name is required")
    @Size(min = 2, max = 100, message = "Hostel name must be between 2 and 100 characters")
    private String name;

    @NotBlank(message = "Address is required")
    @Size(min = 2, max = 200, message = "Address must be between 2 and 200 characters")
    private String address;

    @Size(max = 50, message = "City must be at most 50 characters")
    private String city;

    @Pattern(regexp = "^[6-9]{10}$", message = "Phone must be a 10-digit number")
    private String phone;

    @Email(message = "Admin email must be valid")
    private String email;
}
