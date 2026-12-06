package eduupm.hsaas.registration;

/** Internal notification facet owns minimal contact/consent reads; no patient or identity fields leave the root. */
public interface RegistrationNotificationPort {
    /** Requires an existing transaction; locks the root before its consent for issue, revocation and submission. */
    Recipient lockNotificationRecipient(long registration, String environment);
    void revokeNotificationConsent(long registration);
    /** Discover only consent-bearing roots for a signed sender STOP; the caller locks/rechecks each ID in order. */
    java.util.List<Long> notificationRegistrationsForPhone(String phone,String environment);
    record Recipient(boolean eligible, boolean optedIn, String name, String phone, String reference, String category, String policyVersion) {
        @Override public String toString() { return "NotificationRecipient[REDACTED]"; }
    }
}
