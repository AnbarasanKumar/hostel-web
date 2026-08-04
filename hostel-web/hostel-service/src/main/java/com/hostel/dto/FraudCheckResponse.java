//package com.hostel.dto;
//
//import java.time.LocalDate;
//import java.util.List;
//
//import com.hostel.entity.TenantStatus;
//
//import lombok.AllArgsConstructor;
//import lombok.Builder;
//import lombok.Data;
//import lombok.NoArgsConstructor;
//
//@Data
//@Builder
//@NoArgsConstructor
//@AllArgsConstructor
//public class FraudCheckResponse {
//
//    private boolean fraud;
//
//    private List<FraudRecord> records;
//
//    @Data
//    @Builder
//    @NoArgsConstructor
//    @AllArgsConstructor
//    public static class FraudRecord {
//        private Integer tenantId;
//        private String branchName;
//        private String matchedOn;      // "phone" | "idProofNumber" | "phone & idProofNumber"
//        private TenantStatus status;   // Absconded | Checked_Out
//        private Double pendingAmount;
//        private LocalDate checkInDate;
//        private LocalDate checkOutDate;
//        private String reason;         // vacateNote, if any
//    }
//}















package com.hostel.dto;

import java.time.LocalDate;
import java.util.List;

import com.hostel.entity.TenantStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FraudCheckResponse {

    private boolean fraud;
    private List<FraudRecord> records;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FraudRecord {

        private Integer      tenantId;
        private String       branchName;
        private String       branchContact;   // ← NEW: branch phone/contact number
        private String       matchedOn;
        private TenantStatus status;
        private Double       pendingAmount;
        private LocalDate    checkInDate;
        private LocalDate    checkOutDate;
        private String       reason;
    }
}