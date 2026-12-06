package eduupm.hsaas.notification;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.json.JsonMapper;
import eduupm.hsaas.auth.*;
import eduupm.hsaas.common.*;
import eduupm.hsaas.config.FoundationProperties;
import eduupm.hsaas.registration.RegistrationNotificationPort;

/** Durable per-assignment messaging; authorization transactions finish before every provider request. */
@Service
@ConditionalOnProperty(name="hsaas.registration.enabled",havingValue="true")
public final class NotificationService {
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final JsonMapper json;
    private final Clock clock;
    private final NotificationProperties properties;
    private final FoundationProperties foundation;
    private final RegistrationNotificationPort roots;
    private final SessionCapabilities capabilities;
    private final LocalAuditPort audit;
    private final IdempotencyPort hashes;
    private final TwilioAdapter provider;
    public NotificationService(JdbcTemplate jdbc, TransactionTemplate tx, JsonMapper json, Clock clock,
            NotificationProperties properties, FoundationProperties foundation, RegistrationNotificationPort roots,
            SessionCapabilities capabilities, LocalAuditPort audit, IdempotencyPort hashes, TwilioAdapter provider) {
        this.jdbc=jdbc; this.tx=tx; this.json=json; this.clock=clock; this.properties=properties; this.foundation=foundation;
        this.roots=roots; this.capabilities=capabilities; this.audit=audit; this.hashes=hashes; this.provider=provider;
    }

    /** Called only by new manual handover inside its original issue/audit/idempotency transaction. */
    public void enqueue(long registration, String assignment, String pass, String card, List<String> destinations, Instant due) {
        if(!properties.ready(foundation)) return;
        if(!TransactionSynchronizationManager.isActualTransactionActive()) throw new IllegalStateException("Enqueue must join issue transaction");
        var recipient=roots.lockNotificationRecipient(registration,foundation.environment());
        if(!recipient.eligible() || !recipient.optedIn() || !properties.policyVersion().equals(recipient.policyVersion()) || !phone(recipient.phone())) return;
        // Trial presets carry no registration, visitor or pass content; the actual-details payload is unchanged.
        var payload=properties.trialDemo()?Payload.trialPreset():new Payload(recipient.name(),recipient.category(),recipient.reference(),pass,card,
                String.join("; ",destinations),due==null?"No return deadline":DateTimeFormatter.ofPattern("dd MMM uuuu HH:mm 'MYT'",Locale.ENGLISH)
                .withZone(ZoneId.of("Asia/Kuala_Lumpur")).format(due),properties.returnLocation());
        boolean oversized=!properties.trialDemo() && payload.body().length()>1500;
        String error=!properties.allowsRecipient(recipient.phone())?"TRIAL_RECIPIENT_MISMATCH":oversized?"NOTIFICATION_CONTENT_TOO_LONG":null;
        var now=DatabaseTime.sql(clock.instant());
        jdbc.update("INSERT INTO notification_jobs(id,assignment_id,registration_id,kind,template_version,dispatch_profile,payload,environment,status,safe_error,created_at,updated_at) VALUES(?,?,?,'COMBINED_PASS_DETAILS',?,?,?,?,?,?,?,?)",
                UUID.randomUUID().toString(),assignment,registration,properties.templateVersion(),dispatchProfile(),json.writeValueAsString(payload),foundation.environment(),
                error==null?"QUEUED":"FAILED",error,now,now);
    }

    /** A local scheduler is an explicit worker opt-in; disabled mode neither queries jobs nor calls Twilio. */
    @Scheduled(fixedDelay=3500,initialDelay=15000)
    public void work() {
        if(!properties.ready(foundation) || !properties.workerEnabled()) return;
        try {
            // Expired submission never re-enters QUEUED: a crash could have happened after remote acceptance.
            jdbc.update("UPDATE notification_jobs SET status='UNKNOWN',safe_error='SUBMISSION_LEASE_EXPIRED',version=version+1,updated_at=? WHERE environment=? AND status='SUBMITTING' AND lease_expires_at<=?",
                    DatabaseTime.sql(clock.instant()),foundation.environment(),DatabaseTime.sql(clock.instant()));
            var ids=jdbc.query("SELECT id FROM notification_jobs WHERE environment=? AND status='QUEUED' ORDER BY created_at,id LIMIT 1",
                    (rs,n)->rs.getString(1),foundation.environment());
            if(ids.isEmpty()) return;
            var claim=prepare(ids.getFirst());
            if(claim==null) return;
            var result=provider.submit(claim.phone(),properties.trialDemo()?null:claim.payload().body(),properties.trialDemo()?Map.of():claim.payload().variables(),callback(claim.id(),claim.token()));
            tx.executeWithoutResult(status->{
                // Match claim lock order and never let a late worker shorten a newer worker's gate lease.
                jdbc.query("SELECT id FROM notification_dispatch_gate WHERE id=1 FOR UPDATE",(rs,n)->rs.getInt(1));
                var current=job(claim.id(),true);
                if(!claim.token().equals(current.token())) return;
                if(result.sid()!=null) apply(current,result.sid(),result.status(),result.error());
                else if(Set.of("SUBMITTING","UNKNOWN").contains(current.status())) update(current,result.status()==null?"UNKNOWN":result.status(),result.error(),null);
                if(result.status()!=null) jdbc.update("UPDATE notification_dispatch_gate SET next_submit_at=? WHERE id=1 AND lease_token=?",
                        DatabaseTime.sql(clock.instant().plusSeconds(3)),claim.token());
            });
        } catch(Exception failure) {
            // Do not log provider exceptions, request objects, payloads or recipient values.
            org.slf4j.LoggerFactory.getLogger(NotificationService.class).warn("WhatsApp worker unavailable; inspect durable task states before recovery.");
        }
    }

    /** Root -> consent -> card -> assignment -> gate -> job matches the manual lifecycle prefix. */
    private Claim prepare(String id) {
        var discovered=job(id,false);
        return tx.execute(status->{
            var recipient=roots.lockNotificationRecipient(discovered.registration(),foundation.environment());
            var cards=jdbc.query("SELECT card_id FROM card_assignments WHERE id=? AND environment=?",(rs,n)->rs.getString(1),discovered.assignment(),foundation.environment());
            if(cards.isEmpty()) return null;
            var cardStates=jdbc.query("SELECT status FROM cards WHERE id=? AND environment=? FOR UPDATE",(rs,n)->rs.getString(1),cards.getFirst(),foundation.environment());
            var open=jdbc.query("SELECT id FROM card_assignments WHERE id=? AND environment=? AND closed_at IS NULL AND handover_confirmed_at IS NOT NULL AND operation_origin='MANUAL' AND data_origin='SYNTHETIC' FOR UPDATE",
                    (rs,n)->rs.getString(1),discovered.assignment(),foundation.environment());
            var gates=jdbc.query("SELECT next_submit_at FROM notification_dispatch_gate WHERE id=1 FOR UPDATE",
                    (rs,n)->DatabaseTime.instant(rs.getObject(1,LocalDateTime.class)));
            var current=job(id,true);
            if(!"QUEUED".equals(current.status())) return null;
            if(!recipient.eligible() || !recipient.optedIn() || open.isEmpty() || cardStates.isEmpty() || !Set.of("ISSUED","OVERDUE").contains(cardStates.getFirst())) {
                update(current,"CANCELLED","NO_LONGER_ELIGIBLE",null); return null;
            }
            if(!phone(recipient.phone())) { update(current,"FAILED","PHONE_INVALID",null); return null; }
            if(!properties.policyVersion().equals(recipient.policyVersion())) { update(current,"CANCELLED","CONSENT_POLICY_CHANGED",null); return null; }
            if(!properties.allowsRecipient(recipient.phone())) { update(current,"FAILED","TRIAL_RECIPIENT_MISMATCH",null); return null; }
            if(!properties.templateVersion().equals(current.template())) { update(current,"FAILED","TEMPLATE_VERSION_UNSUPPORTED",null); return null; }
            if(!dispatchProfile().equals(current.profile())) { update(current,"FAILED","PROVIDER_CONFIGURATION_CHANGED",null); return null; }
            String channelError=channelError(recipient.phone());
            if(channelError!=null) { update(current,"FAILED",channelError,null); return null; }
            Instant now=clock.instant();
            if(gates.isEmpty() || now.isBefore(gates.getFirst())) return null;
            String token=UUID.randomUUID().toString();
            // A crashed/uncertain call keeps the gate leased. Confirmed responses release it with a three-second gap.
            jdbc.update("UPDATE notification_dispatch_gate SET next_submit_at=?,lease_token=? WHERE id=1",DatabaseTime.sql(now.plusSeconds(48)),token);
            jdbc.update("UPDATE notification_jobs SET status='SUBMITTING',lease_token=?,lease_expires_at=?,submitted_at=?,updated_at=?,version=version+1,safe_error=NULL WHERE id=? AND status='QUEUED'",
                    token,DatabaseTime.sql(now.plusSeconds(45)),DatabaseTime.sql(now),DatabaseTime.sql(now),id);
            return new Claim(id,token,recipient.phone(),json.readValue(current.payload(),Payload.class));
        });
    }
    private String channelError(String phone) {
        var rows=jdbc.query("SELECT last_inbound_at,blocked FROM notification_sessions WHERE contact_digest=?",
                (rs,n)->rs.getBoolean(2)?"CHANNEL_STOPPED":clock.instant().isBefore(DatabaseTime.instant(rs.getObject(1,LocalDateTime.class)).plusSeconds(86400))?"OPEN":"SESSION_WINDOW_CLOSED",digestPhone(phone));
        if(!rows.isEmpty() && "CHANNEL_STOPPED".equals(rows.getFirst())) return "CHANNEL_STOPPED";
        return "session".equals(properties.deliveryMode()) && (rows.isEmpty() || !"OPEN".equals(rows.getFirst()))?"SESSION_WINDOW_CLOSED":null;
    }

    /** Signed callbacks may win the race with the REST response and bind the SID to this exact attempt. */
    public void receipt(String id, String token, Map<String,String> parameters) {
        String sid=parameters.get("MessageSid"),incoming=NotificationStatus.provider(parameters.get("MessageStatus"));
        if(sid==null || !sid.matches("SM[0-9a-fA-F]{32}") || incoming==null) return;
        tx.executeWithoutResult(status->{
            var current=job(id,true);
            if(!Objects.equals(token,current.token()) || "QUEUED".equals(current.status()) || "CANCELLED".equals(current.status()))
                throw new ApiFailure(403,"WEBHOOK_INVALID","Webhook is not permitted.");
            String error=parameters.get("ErrorCode"); error=error!=null && error.matches("[0-9]{3,8}")?"TWILIO_"+error:null;
            String key=sha256(id+":"+sid+":"+incoming+":"+error);
            var previous=jdbc.query("SELECT receipt_key FROM notification_receipts WHERE receipt_key=?",(rs,n)->rs.getString(1),key);
            if(!previous.isEmpty()) return;
            apply(current,sid,incoming,error);
            jdbc.update("INSERT INTO notification_receipts(receipt_key,job_id,verified_status,received_at) VALUES(?,?,?,?)",key,id,incoming,DatabaseTime.sql(clock.instant()));
        });
    }
    /** A replayed inbound SID cannot reopen the 24-hour session window; no message body is retained. */
    public void inbound(Map<String,String> parameters) {
        String sid=parameters.get("MessageSid"),from=parameters.get("From");
        if(sid==null || !sid.matches("SM[0-9a-fA-F]{32}") || from==null || !from.startsWith("whatsapp:") || !phone(from.substring(9))
                || !Objects.equals(properties.from(),parameters.get("To"))) throw new ApiFailure(403,"WEBHOOK_INVALID","Webhook is not permitted.");
        byte[] digest=digestPhone(from.substring(9));
        var seen=jdbc.query("SELECT provider_message_id FROM notification_inbound WHERE provider_message_id=?",(rs,n)->rs.getString(1),sid);
        if(!seen.isEmpty()) return;
        Instant created=provider.inboundTime(sid,from,parameters.get("To"));
        if(created==null || created.isAfter(clock.instant().plusSeconds(60)))
            throw new ApiFailure(503,"PROVIDER_UNAVAILABLE","Incoming message time could not be verified.");
        tx.executeWithoutResult(status->{
            var now=DatabaseTime.sql(clock.instant());
            // INSERT IGNORE only deduplicates the provider SID; all inserted fields are bounded and validated.
            int added=jdbc.update("INSERT IGNORE INTO notification_inbound(provider_message_id,contact_digest,received_at) VALUES(?,?,?)",sid,digest,now);
            if(added==0) return;
            String word=parameters.getOrDefault("Body","").strip().toLowerCase(Locale.ROOT);
            boolean stop=Set.of("stop","unsubscribe","cancel","end","quit").contains(word);
            if(stop) {
                // Lock roots in stable order before notification jobs; START never restores these revoked grants.
                for(long registration:roots.notificationRegistrationsForPhone(from.substring(9),foundation.environment())) {
                    var recipient=roots.lockNotificationRecipient(registration,foundation.environment());
                    if(recipient.optedIn() && from.substring(9).equals(recipient.phone())) revokeLocked(registration,null);
                }
            }
            boolean start=word.equals("start");
            jdbc.update("INSERT INTO notification_sessions(contact_digest,last_inbound_at,blocked) VALUES(?,?,?) ON DUPLICATE KEY UPDATE blocked=IF(VALUES(last_inbound_at)>=last_inbound_at,IF(?,TRUE,IF(?,FALSE,blocked)),blocked),last_inbound_at=GREATEST(last_inbound_at,VALUES(last_inbound_at))",
                    digest,DatabaseTime.sql(created),stop,stop,start);
        });
    }
    private byte[] digestPhone(String phone) {
        return hashes.hash(("WHATSAPP_SESSION:"+foundation.environment()+":"+properties.accountSid()+":"+properties.from()+":"+phone)
                .getBytes(StandardCharsets.UTF_8),foundation.hashKeyVersion());
    }
    private String dispatchProfile() {
        String profile=foundation.environment()+":"+properties.accountType()+":"+properties.accountSid()+":"+properties.from()+":"+properties.deliveryMode()+":"+properties.contentSid();
        // Preserve existing details-mode fingerprints while fencing a changed trial-only recipient.
        return sha256(properties.trialDemo()?profile+":"+properties.trialRecipient():profile);
    }

    /** Safe operational list publishes no message body, contact, visitor name, identity or patient information. */
    public Page list(AccountChanges.Proof proof, int page) {
        return tx.execute(status->{
            authority(proof);
            if(page<0 || page>1000) throw new ApiFailure(400,"VALIDATION_FAILED","Invalid page.");
            var items=jdbc.query("SELECT j.id,j.assignment_id,j.registration_id,j.status,j.version,j.provider_message_id,j.safe_error,j.updated_at,a.pass_reference,j.template_version FROM notification_jobs j JOIN card_assignments a ON a.id=j.assignment_id AND a.environment=j.environment WHERE j.environment=? ORDER BY j.created_at DESC,j.id DESC LIMIT 26 OFFSET ?",
                    (rs,n)->new View(rs.getString(1),rs.getString(2),Long.toString(rs.getLong(3)),rs.getString(9),rs.getString(4),rs.getLong(5),rs.getString(6)!=null,rs.getString(7),DatabaseTime.instant(rs.getObject(8,LocalDateTime.class)),NotificationProperties.TRIAL_TEMPLATE.equals(rs.getString(10))?"TRIAL_DEMO":"PASS_DETAILS"),foundation.environment(),page*25);
            return new Page(properties.capability(foundation),properties.workerEnabled(),properties.callbackBaseUrl()!=null && !properties.callbackBaseUrl().isBlank(),page,items.size()>25,items.stream().limit(25).toList());
        });
    }
    /** Revocation is idempotent and cancels only jobs that have not crossed the submission boundary. */
    public void revoke(AccountChanges.Proof proof, long registration) {
        requireReady();
        tx.executeWithoutResult(status->{
            var actor=authority(proof); var recipient=roots.lockNotificationRecipient(registration,foundation.environment());
            if(!recipient.optedIn()) return;
            revokeLocked(registration,actor.id());
        });
    }
    /** A negative preference changes only unsubmitted jobs; accepted messages cannot be recalled. */
    private void revokeLocked(long registration,Long actor) {
        roots.revokeNotificationConsent(registration);
        jdbc.update("UPDATE notification_jobs SET status='CANCELLED',safe_error='CONSENT_REVOKED',version=version+1,updated_at=? WHERE registration_id=? AND environment=? AND status='QUEUED'",
                DatabaseTime.sql(clock.instant()),registration,foundation.environment());
        audit.append(LocalAuditPort.Action.WHATSAPP_CONSENT_REVOKED,"REGISTRATION",Long.toString(registration),actor,new LocalAuditPort.Snapshot("ENABLED","DISABLED",null,null,"LOCAL"));
    }
    /** Network reconciliation is read-only at Twilio and does not adopt a caller-supplied provider message ID. */
    public void reconcile(AccountChanges.Proof proof, String id, long version) {
        requireReady();
        var before=tx.execute(status->{
            authority(proof); var current=job(id,true);
            // This action only reads the immutable SID. A same-request retry may observe later callback versions safely.
            if(current.version()<version) throw new ApiFailure(409,"VERSION_CONFLICT","Refresh notification status.");
            if(current.sid()==null) throw new ApiFailure(409,"SID_UNAVAILABLE","No provider SID is known. Inspect Twilio logs; do not resend an unknown submission.");
            return current;
        });
        var result=provider.inspect(before.sid());
        tx.executeWithoutResult(status->{
            var actor=authority(proof); var current=job(id,true);
            if(!Objects.equals(before.sid(),current.sid()) || !Objects.equals(before.token(),current.token())) return;
            if(result.status()==null || !Objects.equals(current.sid(),result.sid())) throw new ApiFailure(503,"PROVIDER_UNAVAILABLE","Provider status could not be verified.");
            apply(current,result.sid(),result.status(),result.error());
            audit.append(LocalAuditPort.Action.WHATSAPP_STATUS_CHECKED,"ASSIGNMENT",current.assignment(),actor.id(),new LocalAuditPort.Snapshot(null,null,null,null,"LOCAL"));
        });
    }
    private Accounts.Account authority(AccountChanges.Proof proof) {
        var actor=capabilities.requireHuman(proof.bindingId(),proof.contextId(),proof.generation(),proof.login());
        if(!"ADMIN".equals(actor.role()) && !("COUNTER_STAFF".equals(actor.role()) && actor.canHandleVisitors()))
            throw new ApiFailure(403,"ACCESS_DENIED","Notification access is not permitted.");
        return actor;
    }
    private void requireReady() { if(!properties.ready(foundation)) throw new ApiFailure(409,"INTEGRATION_DISABLED","WhatsApp pass details are unavailable."); }
    private Job job(String id, boolean lock) {
        if(id==null || !id.matches("[0-9a-f-]{36}")) throw new ApiFailure(404,"NOT_FOUND","Notification unavailable.");
        var rows=jdbc.query("SELECT * FROM notification_jobs WHERE id=? AND environment=?"+(lock?" FOR UPDATE":""),
                (rs,n)->new Job(rs.getString("id"),rs.getString("assignment_id"),rs.getLong("registration_id"),rs.getString("status"),rs.getLong("version"),rs.getString("lease_token"),rs.getString("provider_message_id"),rs.getString("template_version"),rs.getString("dispatch_profile"),rs.getString("payload")),id,foundation.environment());
        if(rows.isEmpty()) throw new ApiFailure(404,"NOT_FOUND","Notification unavailable."); return rows.getFirst();
    }
    private void apply(Job job, String sid, String incoming, String error) {
        if(job.sid()!=null && !job.sid().equals(sid)) throw new ApiFailure(409,"PROVIDER_ID_CONFLICT","Provider message binding conflicts.");
        String state=incoming==null && Set.of("SUBMITTING","UNKNOWN").contains(job.status())?"UNKNOWN":NotificationStatus.merge(job.status(),incoming);
        // Ignore duplicate/regressive provider observations instead of erasing an earlier failure reason.
        if(state.equals(job.status()) && Objects.equals(job.sid(),sid)) return;
        update(job,state,Set.of("FAILED","UNKNOWN").contains(state)?error:null,sid);
    }
    private void update(Job job, String state, String error, String sid) {
        jdbc.update("UPDATE notification_jobs SET status=?,provider_message_id=COALESCE(provider_message_id,?),safe_error=?,updated_at=?,version=version+1 WHERE id=? AND version=?",
                state,sid,error,DatabaseTime.sql(clock.instant()),job.id(),job.version());
    }
    private String callback(String id,String token) {
        return properties.callbackBaseUrl()==null || properties.callbackBaseUrl().isBlank()?null:
                properties.callbackBaseUrl()+"/api/integrations/whatsapp/status/"+id+"/"+token;
    }
    private static boolean phone(String value) { return value!=null && value.matches("\\+[1-9][0-9]{7,14}"); }
    private static String sha256(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch(java.security.NoSuchAlgorithmException failure) { throw new IllegalStateException("SHA-256 unavailable"); }
    }
    private record Job(String id,String assignment,long registration,String status,long version,String token,String sid,String template,String profile,String payload) {
        @Override public String toString() { return "NotificationJob[REDACTED]"; }
    }
    private record Claim(String id,String token,String phone,Payload payload) {
        @Override public String toString() { return "NotificationClaim[REDACTED]"; }
    }
    public record View(String id,String assignmentId,String registrationId,String passReference,String status,long version,boolean providerKnown,String safeError,Instant updatedAt,String messageType) { }
    public record Page(String capability,boolean workerEnabled,boolean callbackConfigured,int page,boolean more,List<View> items) { }
    /** Fixed template variables exclude phone, IC, MRN, patient name and free-form staff notes. */
    public record Payload(String name,String category,String reference,String pass,String card,String destinations,String due,String returnLocation) {
        public static Payload trialPreset() { return new Payload("","","","","","","",""); }
        public String body() { return "Hello "+name+". HSAAS pass details\nCategory: "+category+"\nReference: "+reference+"\nPass: "+pass+"\nCard: "+card+"\nDestination: "+destinations+"\nReturn by: "+due+"\nReturn location: "+returnLocation; }
        public Map<String,String> variables() { return Map.of("1",name,"2",category,"3",reference,"4",pass,"5",card,"6",destinations,"7",due,"8",returnLocation); }
        @Override public String toString() { return "NotificationPayload[REDACTED]"; }
    }
}
