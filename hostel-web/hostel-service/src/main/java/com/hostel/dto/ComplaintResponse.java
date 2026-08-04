package com.hostel.dto;

import java.time.LocalDateTime;

import com.hostel.entity.ComplaintStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor 
@AllArgsConstructor
@Builder
public class ComplaintResponse {

    private Integer id;
    private String subject;
    private String description;
    private ComplaintStatus status;
    private LocalDateTime createdAt;

    private Integer tenantId;
    private String tenantName;
    private String roomNumber;
    
    
    
}