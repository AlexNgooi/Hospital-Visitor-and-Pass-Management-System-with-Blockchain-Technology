package eduupm.hsaas.blockchain;

import java.time.*;
import java.util.*;
import eduupm.hsaas.administration.AdminAccess;
import eduupm.hsaas.auth.AccountChanges.Proof;
import eduupm.hsaas.common.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/** Administrator-only projection and bounded recovery commands; no chain I/O or secrets reach HTTP responses. */
@Service
public class BlockchainProofService {
    private final JdbcTemplate jdbc; private final TransactionTemplate tx; private final AdminAccess access;
    private final BlockchainSettings settings;
    public BlockchainProofService(JdbcTemplate jdbc,TransactionTemplate tx,AdminAccess access,BlockchainSettings settings) {
        this.jdbc=jdbc;this.tx=tx;this.access=access;this.settings=settings;
    }
    public View read(Proof proof,String event) {return tx.execute(status->{access.require(proof);return view(event);});}
    /** Retry never resets UNKNOWN or discards its saved signed transaction. Verification is always a separate read job. */
    public View command(Proof proof,String event,String command) {
        return tx.execute(status->{
            access.require(proof);
            if(!settings.enabled)throw new ApiFailure(409,"INTEGRATION_DISABLED","Testnet proofs are not enabled.");
            View existing=view(event);
            if(existing.status().equals("LOCAL_ONLY"))throw new ApiFailure(409,"NO_LOCAL_PROOF","This event has no captured proof. Historical events are not backfilled.");
            if(command.equals("verify")) {
                int changed=jdbc.update("UPDATE blockchain_outbox SET verify_requested=TRUE,verification_status='QUEUED',next_attempt_at=UTC_TIMESTAMP(6) WHERE event_id=? AND (lease_until IS NULL OR lease_until<UTC_TIMESTAMP(6))",event);
                if(changed!=1)throw new ApiFailure(409,"PROOF_BUSY","The worker is checking this proof. Refresh shortly.");
            } else {
                int changed=jdbc.update("UPDATE blockchain_outbox SET status='RETRY',next_attempt_at=UTC_TIMESTAMP(6),last_error=NULL,attempts=0,submission_failed=FALSE,submitted_digest=NULL,signed_bytes=NULL,signed_signature=NULL WHERE event_id=? AND status IN ('RETRY','FAILED') AND (submitted_digest IS NULL OR submission_failed=TRUE) AND (lease_until IS NULL OR lease_until<UTC_TIMESTAMP(6))",event);
                if(changed!=1)throw new ApiFailure(409,"PROOF_RECONCILIATION_REQUIRED","Refresh the proof. Pending or uncertain submissions must be reconciled by the worker.");
            }
            return view(event);
        });
    }
    private View view(String event) {
        if(event==null || !event.matches("[0-9a-f-]{36}"))throw new ApiFailure(400,"VALIDATION_FAILED","Invalid event identifier.");
        if(!Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM audit_events WHERE event_id=?)",Boolean.class,event)))
            throw new ApiFailure(404,"NOT_FOUND","Audit event not found.");
        PassTransaction pass=transaction(event);
        var rows=jdbc.query("SELECT status,verification_status,submitted_digest,confirmed_digest,checkpoint,last_error,checked_at,attempts,chain_identifier,package_id,registry_id,payload_hash,submission_failed FROM blockchain_outbox WHERE event_id=?",
                (rs,n)->new View(settings.enabled,"testnet",rs.getString(1),rs.getString(2),rs.getString(3),rs.getString(4),rs.getString(5),rs.getString(6),
                    rs.getObject(7)==null?null:DatabaseTime.instant(rs.getObject(7,LocalDateTime.class)),rs.getInt(8),rs.getString(9),rs.getString(10),rs.getString(11),rs.getString(12),Set.of("RETRY","FAILED").contains(rs.getString(1)) && (rs.getString(3)==null || rs.getBoolean(13)),pass),event);
        return rows.isEmpty()?new View(settings.enabled,"testnet","LOCAL_ONLY","NOT_CHECKED",null,null,null,null,null,0,null,null,null,null,false,pass):rows.getFirst();
    }
    /** Issued/returned projections retain independent staff; later closures cannot masquerade as an actual return. */
    private PassTransaction transaction(String event) {
        var rows=jdbc.query("SELECT source_assignment,source_pass_reference,source_card_id,source_registration_id,source_issued_at,source_due_at,source_issued_by,source_returned_at,source_returned_by,source_event_type,source_operation_origin,source_environment FROM blockchain_worker_evidence WHERE event_id=? AND source_assignment IS NOT NULL",
            (rs,n)->new PassTransaction(rs.getString(1),rs.getString(2),rs.getString(3),rs.getString(4),instant(rs.getString(5)),instant(rs.getString(6)),rs.getString(7),instant(rs.getString(8)),rs.getString(9),rs.getString(10),rs.getString(11),rs.getString(12)),event);
        return rows.isEmpty()?null:rows.getFirst();
    }
    private static Instant instant(String value) { return value==null?null:LocalDateTime.parse(value).toInstant(ZoneOffset.UTC); }
    public record PassTransaction(String assignmentId,String passReference,String cardId,String registrationId,Instant issuedAt,Instant dueAt,String issuedBy,Instant returnedAt,String returnedBy,String eventType,String operationOrigin,String environment){}
    public record View(boolean enabled,String network,String status,String verificationStatus,String submittedDigest,String confirmedDigest,
            String checkpoint,String error,Instant checkedAt,int attempts,String chainIdentifier,String packageId,String registryId,String payloadHash,boolean retryAllowed,PassTransaction passTransaction){}
}
