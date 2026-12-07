package eduupm.hsaas.auth;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Issues 144-bit temporary secrets for in-person handover; only a hash is persisted. */
@Component
public class TemporaryPasswords {
    private final SecureRandom random=new SecureRandom();
    private final PasswordEncoder passwords;
    private final Clock clock;
    public TemporaryPasswords(PasswordEncoder passwords,Clock clock) { this.passwords=passwords;this.clock=clock; }
    public Issued issue() {
        byte[] bytes=new byte[18]; random.nextBytes(bytes);
        String secret=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        java.util.Arrays.fill(bytes,(byte)0);
        // New issuance uses a rolling 24-hour deadline, independent of calendar-day boundaries.
        return new Issued(secret,passwords.encode(secret),clock.instant().plus(java.time.Duration.ofDays(1)));
    }
    /** Accidental formatting must never expose a generated secret or hash. */
    public record Issued(String secret,String hash,Instant expiresAt) {
        @Override public String toString() { return "Issued[REDACTED]"; }
    }
    /** Only the deliberate create/reset response may serialize a temporary secret; directory reads never do. */
    public record Handover(String login,String temporaryPassword,Instant expiresAt) {
        @Override public String toString() { return "Handover[REDACTED]"; }
    }
}
