package com.hostel.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmailSenderInfo {

    /** Display name of the user who performed the create action (Admin or Warden). */
    private String creatorName;

    /** Real email of the creator — used as Reply-To so replies reach them, not Super Admin. */
    private String creatorEmail;

    /** Creator's role label, e.g. "Admin", "Warden", "Super Admin". */
    private String creatorRole;

    /** Hostel the new account's branch belongs to (for context in the email body). */
    private String hostelName;

    /** Branch/unit the new account belongs to (for context in the email body). */
    private String branchName;

    /**
     * Falls back to a safe "no creator context available" instance so callers
     * never need a null check — email still sends, just without personalization.
     */
    public static EmailSenderInfo none() {
        return EmailSenderInfo.builder().build();
    }

    public boolean hasCreator() {
        return creatorEmail != null && !creatorEmail.isBlank();
    }
}