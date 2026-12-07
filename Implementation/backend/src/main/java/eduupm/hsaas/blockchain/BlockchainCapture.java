package eduupm.hsaas.blockchain;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.*;
import java.util.*;
import eduupm.hsaas.common.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import tools.jackson.databind.json.JsonMapper;

/** Captures finite, secret-free evidence inside the caller's transaction; never performs network I/O. */
@Service
public class BlockchainCapture {
    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final BlockchainSettings settings;
    private final Clock clock;
    private final SecureRandom random=new SecureRandom();
    public BlockchainCapture(JdbcTemplate jdbc,JsonMapper json,BlockchainSettings settings,Clock clock) {
        this.jdbc=jdbc;this.json=json;this.settings=settings;this.clock=clock;
    }
    /** Exact action/target pairs exclude reports, reveals, scans, anonymous submissions and historical backfill. */
    @Transactional(propagation=Propagation.MANDATORY)
    public void append(String event,String action,String kind,String target,Long actor,String assignment) {
        if(!settings.enabled || !allowed(action,kind))return;
        var row=jdbc.queryForMap("SELECT action,target_ref,actor_id,safe_snapshot,DATE_FORMAT(occurred_at,'%Y-%m-%dT%H:%i:%s.%f') AS occurred_at FROM audit_events WHERE event_id=?",event);
        String actorToken=token(actor==null?"SYSTEM":"USER:"+actor);
        // JSON array of strings fixes field order and null representation; the full snapshot remains database-only.
        var parts=new ArrayList<String>(List.of("HSAAS_PROOF_V1","testnet",settings.chain,settings.packageId,settings.registry,
                event,actorToken,action,kind+":"+target,actor==null?"-":actor.toString(),
                json.writeValueAsString(json.readTree(row.get("safe_snapshot").toString())),time(row.get("occurred_at"))));
        switch(kind) {
            case "USER" -> add(parts,"SELECT role,active,version FROM users WHERE id=?",target);
            case "SETTING" -> add(parts,"SELECT setting_key,value_int,version FROM system_settings WHERE id=?",target);
            case "CATEGORY" -> add(parts,"SELECT code,name,active,version FROM visitor_categories WHERE id=?",target);
            case "DESTINATION" -> add(parts,"SELECT code,name,active,destination_kind,version FROM destinations WHERE id=?",target);
            case "CARD" -> {
                add(parts,"SELECT category_code,status,version,data_origin,environment FROM cards WHERE id=?",target);
                if(assignment!=null) {
                    // No registration form, patient data, password, hash, counter or credential is selected.
                    add(parts,"SELECT id,pass_reference,card_id,registration_id,issued_at,due_at,issued_by,returned_at,returned_by,closed_at,closure_reason,version,return_rule_key,return_rule_version,operation_origin,environment FROM card_assignments WHERE id=?",assignment);
                }
            }
            default -> throw new IllegalStateException("Unsupported proof target");
        }
        byte[] nonce=new byte[32];random.nextBytes(nonce);
        String canonical=json.writeValueAsString(parts),nonceHex=HexFormat.of().formatHex(nonce);
        jdbc.update("INSERT INTO blockchain_outbox(event_id,canonical_snapshot,nonce_hex,payload_hash,actor_token,chain_identifier,package_id,registry_id,next_attempt_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
                event,canonical,nonceHex,hash(canonical,nonceHex),actorToken,settings.chain,settings.packageId,settings.registry,
                DatabaseTime.sql(clock.instant()),DatabaseTime.sql(clock.instant()));
    }
    private static boolean allowed(String action,String kind) {
        return switch(kind) {
            case "USER" -> Set.of("ADMIN_CHANGED","PASSWORD_CHANGED","PASSWORD_RESET","ADMIN_BOOTSTRAPPED").contains(action);
            case "SETTING","CATEGORY","DESTINATION" -> action.equals("ADMIN_CHANGED");
            case "CARD" -> Set.of("CARD_REGISTERED","CARD_RENAMED","ISSUED","RETURNED","OVERDUE","MARKED_LOST","DISABLED","RESTORED").contains(action);
            default -> false;
        };
    }
    /** Sorted column labels make evidence order independent of JDBC map iteration. */
    private void add(List<String> parts,String sql,String id) {
        var rows=jdbc.query(sql,(rs,n)->{
            var fields=new TreeMap<String,Object>();var columns=rs.getMetaData();
            for(int index=1;index<=columns.getColumnCount();index++) {
                int type=columns.getColumnType(index);
                Object value=type==java.sql.Types.TIMESTAMP?rs.getObject(index,LocalDateTime.class):rs.getObject(index);
                fields.put(columns.getColumnLabel(index),value);
            }
            return fields;
        },id);
        if(rows.size()!=1)throw new IllegalStateException("Missing local proof evidence");
        new TreeMap<>(rows.getFirst()).forEach((key,value)->{parts.add(key);parts.add(time(value));});
    }
    private static String time(Object value) {
        if(value==null)return "-";
        if(value instanceof java.sql.Timestamp timestamp)return timestamp.toLocalDateTime().format(java.time.format.DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm:ss.SSSSSS"));
        if(value instanceof LocalDateTime local)return local.format(java.time.format.DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm:ss.SSSSSS"));
        return value.toString();
    }
    private String token(String ref) {
        jdbc.update("INSERT IGNORE INTO blockchain_identities(local_ref,public_token) VALUES(?,?)",ref,UUID.randomUUID().toString());
        return jdbc.queryForObject("SELECT public_token FROM blockchain_identities WHERE local_ref=?",String.class,ref);
    }
    /** Domain-separated SHA-256 commits to exact UTF-8 bytes plus a private random 32-byte nonce. */
    public static String hash(String canonical,String nonceHex) {
        try {
            var digest=MessageDigest.getInstance("SHA-256");
            digest.update("HSAAS_COMMITMENT_V1\0".getBytes(StandardCharsets.UTF_8));
            digest.update(canonical.getBytes(StandardCharsets.UTF_8));digest.update(HexFormat.of().parseHex(nonceHex));
            return HexFormat.of().formatHex(digest.digest());
        } catch(java.security.NoSuchAlgorithmException impossible) {throw new IllegalStateException(impossible);}
    }
}
