package eduupm.hsaas.auth;

import java.time.Clock;
import java.util.stream.Stream;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import eduupm.hsaas.common.*;

/** Owns in-person reset and restricted self-setup under the identity/account/session lock order. */
@Service
public class PasswordSetupService {
    private final JdbcTemplate jdbc;
    private final Accounts accounts;
    private final SessionCapabilities capabilities;
    private final PasswordEncoder passwords;
    private final TemporaryPasswords temporary;
    private final TransactionTemplate tx;
    private final LocalAuditPort audit;
    private final Clock clock;
    private final LoginLimiter limiter;
    public PasswordSetupService(JdbcTemplate jdbc,Accounts accounts,SessionCapabilities capabilities,PasswordEncoder passwords,
            TemporaryPasswords temporary,TransactionTemplate tx,LocalAuditPort audit,Clock clock,LoginLimiter limiter) {
        this.jdbc=jdbc;this.accounts=accounts;this.capabilities=capabilities;this.passwords=passwords;
        this.temporary=temporary;this.tx=tx;this.audit=audit;this.clock=clock;this.limiter=limiter;
    }
    /** Reauthentication is throttled, verified before hashing, and epoch-fenced again under locks. */
    public TemporaryPasswords.Handover reset(AccountChanges.Proof proof,long targetId,long version,Reset input,String address) {
        var verified=human(proof);
        if(!verified.role().equals("ADMIN")) throw new ApiFailure(403,"ACCESS_DENIED","Administrator access required.");
        if(input==null || !Boolean.TRUE.equals(input.identityVerified()) || input.administratorPassword()==null
                || input.administratorPassword().getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)
            throw new ApiFailure(400,"VALIDATION_FAILED","Confirm identity and your administrator password.");
        limiter.check(verified.login(),address);
        if(!passwords.matches(input.administratorPassword(),verified.passwordHash()))
            throw new ApiFailure(403,"ADMIN_PASSWORD_INVALID","Check your administrator password.");
        if(targetId==verified.id()) throw new ApiFailure(409,"SELF_RESET_DENIED","Ask another administrator to reset this account.");
        var issued=temporary.issue();
        return tx.execute(status -> {
            gate(); Stream.of(verified.id(),targetId).distinct().sorted().forEach(accounts::lock);
            var actor=human(proof); var target=accounts.lock(targetId);
            if(actor.epoch()!=verified.epoch()) throw ApiFailure.unauthenticated();
            Long actual=jdbc.queryForObject("SELECT version FROM users WHERE id=?",Long.class,targetId);
            if(actual==null || actual!=version) throw new ApiFailure(409,"VERSION_CONFLICT","Account changed. Reload it.");
            if(target.active() && target.role().equals("ADMIN") && !target.passwordChangeRequired() && jdbc.queryForObject(
                    "SELECT COUNT(*) FROM users WHERE active=TRUE AND role='ADMIN' AND password_change_required=FALSE",Integer.class)<=1)
                throw new ApiFailure(409,"LAST_ADMIN_REQUIRED","Keep at least one ready administrator.");
            replaceTemporary(target,issued);
            audit.append(LocalAuditPort.Action.PASSWORD_RESET,"USER",Long.toString(targetId),actor.id(),
                    new LocalAuditPort.Snapshot(null,target.active()?"ACTIVE":"INACTIVE",version,version+1,"LOCAL"));
            return new TemporaryPasswords.Handover(target.login(),issued.secret(),issued.expiresAt());
        });
    }
    /** A live pending session may only replace its own hash; the new epoch revokes competing sessions atomically. */
    public void complete(AccountChanges.Proof proof,Setup input) {
        var verified=credential(proof);
        if(!verified.passwordChangeRequired()) throw new ApiFailure(409,"PASSWORD_SETUP_NOT_REQUIRED","Password setup is already complete.");
        if(input==null || input.password()==null || input.password().length()<12
                || input.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72
                || !input.password().equals(input.confirmPassword()))
            throw new ApiFailure(400,"PASSWORD_INVALID","Use matching passwords of at least 12 characters and at most 72 UTF-8 bytes.");
        if(passwords.matches(input.password(),verified.passwordHash()))
            throw new ApiFailure(400,"PASSWORD_UNCHANGED","Choose a password different from the temporary password.");
        String hash=passwords.encode(input.password());
        tx.executeWithoutResult(status -> {
            gate(); accounts.lock(verified.id()); var actor=credential(proof);
            if(!actor.passwordChangeRequired() || actor.epoch()!=verified.epoch()) throw ApiFailure.unauthenticated();
            long version=jdbc.queryForObject("SELECT version FROM users WHERE id=?",Long.class,actor.id());
            jdbc.update("UPDATE users SET password_hash=?,password_change_required=FALSE,temporary_password_expires_at=NULL,onboarding_delivery='NOT_REQUIRED',security_epoch=security_epoch+1,version=version+1,updated_at=? WHERE id=?",
                    hash,DatabaseTime.sql(clock.instant()),actor.id());
            audit.append(LocalAuditPort.Action.PASSWORD_CHANGED,"USER",Long.toString(actor.id()),actor.id(),
                    new LocalAuditPort.Snapshot(null,"ACTIVE",version,version+1,"LOCAL"));
        });
    }
    /** Offline maintenance is limited to an active ADMIN with no other ready administrator. */
    public TemporaryPasswords.Handover recoverSingleAdministrator(String login) {
        var discovered=accounts.find(LoginNames.canonical(login)); var issued=temporary.issue();
        return tx.execute(status -> {
            gate(); var target=accounts.lock(discovered.id());
            if(!target.active() || !target.role().equals("ADMIN") || jdbc.queryForObject(
                    "SELECT COUNT(*) FROM users WHERE id<>? AND active=TRUE AND role='ADMIN' AND password_change_required=FALSE",Integer.class,target.id())>0)
                throw new ApiFailure(409,"RECOVERY_NOT_PERMITTED","Another administrator must perform this reset.");
            long version=jdbc.queryForObject("SELECT version FROM users WHERE id=?",Long.class,target.id());
            replaceTemporary(target,issued);
            audit.append(LocalAuditPort.Action.PASSWORD_RESET,"USER",Long.toString(target.id()),null,
                    new LocalAuditPort.Snapshot(null,"ACTIVE",version,version+1,"LOCAL"));
            return new TemporaryPasswords.Handover(target.login(),issued.secret(),issued.expiresAt());
        });
    }
    private void replaceTemporary(Accounts.Account target,TemporaryPasswords.Issued issued) {
        jdbc.update("UPDATE users SET password_hash=?,password_change_required=TRUE,temporary_password_expires_at=?,onboarding_delivery='NOT_REQUIRED',security_epoch=security_epoch+1,version=version+1,updated_at=? WHERE id=?",
                issued.hash(),DatabaseTime.sql(issued.expiresAt()),DatabaseTime.sql(clock.instant()),target.id());
    }
    private void gate() { jdbc.queryForObject("SELECT id FROM identity_policy_gate WHERE id=1 FOR UPDATE",Integer.class); }
    private Accounts.Account human(AccountChanges.Proof p) { return capabilities.requireHuman(p.bindingId(),p.contextId(),p.generation(),p.login()); }
    private Accounts.Account credential(AccountChanges.Proof p) { return capabilities.requireCredentialSession(p.bindingId(),p.contextId(),p.generation(),p.login()); }
    /** Reset requests never carry a client-selected replacement password. */
    public record Reset(Long version,String administratorPassword,Boolean identityVerified) {
        @Override public String toString() { return "Reset[REDACTED]"; }
    }
    public record Setup(String password,String confirmPassword) {
        @Override public String toString() { return "Setup[REDACTED]"; }
    }
}
