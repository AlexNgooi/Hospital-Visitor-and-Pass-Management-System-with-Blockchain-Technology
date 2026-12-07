package eduupm.hsaas.administration;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.ArrayList;
import java.util.TreeMap;
import tools.jackson.core.StreamReadFeature;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.TransactionDefinition;
import eduupm.hsaas.auth.*;
import eduupm.hsaas.auth.AccountChanges.Proof;
import eduupm.hsaas.common.*;

/** Owns administrator commands; epoch revocation and last-admin serialization remain in the M00 mutation port. */
@Service
public class AdministrationService {
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Accounts accounts;
    private final AccountChanges changes;
    private final AdminAccess access;
    private final PasswordEncoder passwords;
    private final LocalAuditPort audit;
    private final Clock clock;
    private final JsonMapper json;
    public AdministrationService(JdbcTemplate jdbc,TransactionTemplate tx,Accounts accounts,AccountChanges changes,AdminAccess access,PasswordEncoder passwords,LocalAuditPort audit,Clock clock,JsonMapper json) {
        this.jdbc=jdbc;this.tx=new TransactionTemplate(tx.getTransactionManager());this.tx.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
        this.accounts=accounts;this.changes=changes;this.access=access;this.passwords=passwords;this.audit=audit;this.clock=clock;this.json=json;
    }

    /** Credentials and security epochs are excluded from the staff directory. */
    public List<UserView> users(Proof proof) {
        return tx.execute(status->{
            access.require(proof);
            return jdbc.query("""
                    SELECT id,login,role,active,version,COALESCE(full_name,login),password_change_required
                    FROM users ORDER BY id
                    """,(rs,n)->new UserView(Long.toString(rs.getLong(1)),rs.getString(2),rs.getString(3),
                    rs.getBoolean(4),rs.getLong(5),
                    rs.getString(6),rs.getBoolean(7)));
        });
    }

    /** Administrators supply the initial password; only its hash enters the account transaction. */
    public void create(Proof proof,CreateUser input) {
        // Recheck authority under the identity gate after the expensive hash is computed outside locks.
        access.require(proof);
        if(input==null)throw AdminInputs.invalid();
        String login=LoginNames.canonical(input.login()),role=AdminInputs.role(input.role());
        String name=AdminInputs.name(input.fullName());
        AdminInputs.password(input.password(),input.confirmPassword());
        String hash=passwords.encode(input.password());
        try { tx.executeWithoutResult(status->{
            jdbc.queryForObject("SELECT id FROM identity_policy_gate WHERE id=1 FOR UPDATE",Integer.class);
            accounts.lock(accounts.find(proof.login()).id()); var actor=access.require(proof);
            jdbc.update("INSERT INTO users(login,password_hash,role,active,created_at,updated_at,full_name,password_change_required,temporary_password_expires_at,onboarding_delivery) VALUES(?,?,?,TRUE,?,?,?,FALSE,NULL,'NOT_REQUIRED')",
                    login,hash,role,DatabaseTime.sql(clock.instant()),DatabaseTime.sql(clock.instant()),name);
            long created=jdbc.queryForObject("SELECT id FROM users WHERE login=?",Long.class,login);
            audit.append(LocalAuditPort.Action.ADMIN_CHANGED,"USER",Long.toString(created),actor.id(),new LocalAuditPort.Snapshot(null,"ACTIVE",null,0L,"LOCAL").withRoles(null,role));
            history("USER",Long.toString(created),null,0L,"STAFF_ONBOARDING",actor.id());
        }); } catch(DuplicateKeyException conflict) { throw new ApiFailure(409,"LOGIN_UNAVAILABLE","That login is already in use."); }
    }

    /** An empty outer transaction lets the M00 port establish its own canonical lock prefix before history is appended. */
    public void update(Proof proof,String id,UserChange input) {
        access.require(proof);
        if(input==null)throw AdminInputs.invalid();
        long target=AdminInputs.id(id),version=AdminInputs.version(input.version()); String reason="ACCESS_REVIEW";
        String role=AdminInputs.role(input.role()); boolean active=AdminInputs.active(input.active());
        String hash=null;
        // Omission preserves the existing hash; an explicit replacement must validate in full.
        if(input.password()!=null || input.confirmPassword()!=null) {
            AdminInputs.password(input.password(),input.confirmPassword());
            hash=passwords.encode(input.password());
        }
        String replacementHash=hash;
        tx.executeWithoutResult(status->{var previous=snapshot("USER",id);changes.update(proof,target,version,role,active,replacementHash);
            if(input.fullName()!=null) jdbc.update("UPDATE users SET full_name=? WHERE id=?",AdminInputs.name(input.fullName()),target);
            history("USER",id,version,version+1,reason,accounts.find(proof.login()).id(),previous);});
    }

    /** Historical references are retained; reference code is immutable after insertion and no delete command exists. */
    public List<Reference> references(Proof proof,String kind) {
        String table=table(kind);
        return tx.execute(status->{access.require(proof);return jdbc.query("SELECT id,code,name,active,version,"+(kind.equals("destinations")?"destination_kind":"NULL")+" FROM "+table+" ORDER BY id",(rs,n)->new Reference(Long.toString(rs.getLong(1)),rs.getString(2),rs.getString(3),rs.getBoolean(4),rs.getLong(5),rs.getString(6)));});
    }

    /** Destinations can be added independently of the fixed visitor form categories. */
    public void createReference(Proof proof,ReferenceCreate input) {
        if(input==null)throw AdminInputs.invalid();
        String code=AdminInputs.code(input.code()),name=AdminInputs.name(input.name());
        String destinationKind=destinationKind(input.kind());
        if(code.length()>32)throw AdminInputs.invalid();
        try {tx.executeWithoutResult(status->{
            accounts.lock(accounts.find(proof.login()).id());var actor=access.require(proof);
            jdbc.update("INSERT INTO destinations(code,name,active,destination_kind) VALUES(?,?,TRUE,?)",code,name,destinationKind);
            long id=jdbc.queryForObject("SELECT id FROM destinations WHERE code=?",Long.class,code);
            audit.append(LocalAuditPort.Action.ADMIN_CHANGED,"DESTINATION",Long.toString(id),actor.id(),new LocalAuditPort.Snapshot(null,"ACTIVE",null,0L,"LOCAL"));
            destinationHistory(Long.toString(id),null,0L,actor.id(),null,List.of("ADD_DESTINATION"));
        });}catch(DuplicateKeyException conflict){throw new ApiFailure(409,"CODE_UNAVAILABLE","This code is unavailable.");}
    }

    /** A dedicated DTO excludes user-authored reasons without changing category policy inputs. */
    public void destination(Proof proof,String id,DestinationChange input) {
        if(input==null)throw AdminInputs.invalid();
        reference(proof,"destinations",id,new ReferenceChange(input.version(),input.name(),input.active(),null,input.kind()));
    }

    /** Single-row reference locks never call QR or registration roots; disabling preserves every historical FK and due time. */
    public void reference(Proof proof,String kind,String id,ReferenceChange input) {
        if(input==null)throw AdminInputs.invalid();
        boolean destination=kind.equals("destinations");
        String table=table(kind),name=AdminInputs.name(input.name()),reason=destination?null:AdminInputs.reason(input.reason());
        String updatedKind=destination?destinationKind(input.kind()):null;
        long targetId=AdminInputs.id(id),version=AdminInputs.version(input.version());boolean active=AdminInputs.active(input.active());
        tx.executeWithoutResult(status->{
            accounts.lock(accounts.find(proof.login()).id());
            var actor=access.require(proof);
            var rows=jdbc.query("SELECT active,version,name,"+(destination?"destination_kind":"NULL")+" FROM "+table+" WHERE id=? FOR UPDATE",
                    (rs,n)->new ReferenceState(rs.getBoolean(1),rs.getLong(2),rs.getString(3),rs.getString(4)),targetId);
            if(rows.isEmpty())throw new ApiFailure(404,"NOT_FOUND","Reference not found.");
            var before=rows.getFirst();
            if(before.version()!=version)throw new ApiFailure(409,"VERSION_CONFLICT","Reload this reference.");
            var actions=new ArrayList<String>();
            if(destination) {
                // Compare the locked persisted row so concurrent edits and combined changes are described accurately.
                if(!before.kind().equals(updatedKind))actions.add("UPDATE_DESTINATION_TYPE");
                if(!before.name().equals(name))actions.add("CHANGE_DESTINATION_NAME");
                if(before.active()!=active)actions.add(active?"DESTINATION_ACTIVE":"DESTINATION_INACTIVE");
                if(actions.isEmpty())return;
            }
            var previous=snapshot(target(kind),id);
            if(destination) jdbc.update("UPDATE destinations SET name=?,active=?,destination_kind=?,version=version+1 WHERE id=?",name,active,updatedKind,targetId);
            else jdbc.update("UPDATE "+table+" SET name=?,active=?,version=version+1 WHERE id=?",name,active,targetId);
            audit.append(LocalAuditPort.Action.ADMIN_CHANGED,target(kind),id,actor.id(),new LocalAuditPort.Snapshot(before.active()?"ACTIVE":"INACTIVE",active?"ACTIVE":"INACTIVE",version,version+1,"LOCAL"));
            if(destination)destinationHistory(id,version,version+1,actor.id(),previous,actions);
            else history(target(kind),id,version,version+1,reason,actor.id(),previous);
        });
    }

    /** A null return-hours value explicitly defaults future passes to no deadline; it is never coerced to zero. */
    public List<Setting> settings(Proof proof) {
        return tx.execute(status->{access.require(proof);return jdbc.query("SELECT id,setting_key,value_int,version FROM system_settings ORDER BY id",(rs,n)->new Setting(Long.toString(rs.getLong(1)),rs.getString(2),rs.getObject(3,Integer.class),rs.getLong(4)));});
    }

    /** Changes affect future issue commands only; the assignment owner stores its chosen value and version at issue time. */
    public void setting(Proof proof,String id,String body) {
        setting(proof,id,SettingChange.parse(json,body));
    }

    /** Existing authority and setting locks serialize the expected-version check, null choice and immutable history. */
    public void setting(Proof proof,String id,SettingChange input) {
        if(input==null)throw AdminInputs.invalid();
        long targetId=AdminInputs.id(id),version=AdminInputs.version(input.version());String reason=AdminInputs.reason(input.reason());
        if(input.value()!=null && (input.value()<1 || input.value()>720))throw AdminInputs.invalid();
        tx.executeWithoutResult(status->{
            accounts.lock(accounts.find(proof.login()).id());
            var actor=access.require(proof);
            var rows=jdbc.query("SELECT setting_key,version FROM system_settings WHERE id=? FOR UPDATE",(rs,n)->new SettingKey(rs.getString(1),rs.getLong(2)),targetId);
            if(rows.isEmpty())throw new ApiFailure(404,"NOT_FOUND","Setting not found.");if(rows.getFirst().version()!=version)throw new ApiFailure(409,"VERSION_CONFLICT","Reload this setting.");
            // This endpoint cannot broaden into arbitrary security/integration settings if another catalogue is added later.
            if(!Set.of("return_hours_EXECUTIVE","return_hours_PENJAGA","return_hours_VENDOR","return_hours_CONTRACTOR").contains(rows.getFirst().key()))throw AdminInputs.invalid();
            var previous=snapshot("SETTING",id);
            jdbc.update("UPDATE system_settings SET value_int=?,version=version+1,updated_by=?,updated_at=? WHERE id=?",input.value(),actor.id(),DatabaseTime.sql(clock.instant()),targetId);
            audit.append(LocalAuditPort.Action.ADMIN_CHANGED,"SETTING",id,actor.id(),new LocalAuditPort.Snapshot(null,null,version,version+1,"LOCAL"));
            history("SETTING",id,version,version+1,reason,actor.id(),previous);
        });
    }

    /** Fixed reason codes carry business purpose without collecting patient/staff free-text notes. */
    public void history(String kind,String id,Long previous,Long version,String reason,long actor) {
        history(kind,id,previous,version,reason,actor,null);
    }
    /** Only explicit reference/security policy fields enter immutable history; no generic entity or request serialization is used. */
    private void history(String kind,String id,Long previous,Long version,String reason,long actor,String previousValue) {
        recordHistory(kind,id,previous,version,reason,actor,previousValue,snapshot(kind,id));
    }
    /** One immutable history row retains all automatic actions and the existing entity/version/actor linkage. */
    private void destinationHistory(String id,Long previous,Long version,long actor,String previousValue,List<String> actions) {
        var current=new TreeMap<String,Object>(jdbc.queryForMap("SELECT code,name,active,destination_kind FROM destinations WHERE id=?",AdminInputs.id(id)));
        current.put("destination_actions",String.join(",",actions));
        // Existing reason categories remain schema-compatible; the specific actions are saved as safe JSON metadata.
        String reason=actions.equals(List.of("CHANGE_DESTINATION_NAME"))?"REFERENCE_CORRECTION":"OPERATIONS_CHANGE";
        recordHistory("DESTINATION",id,previous,version,reason,actor,previousValue,json.writeValueAsString(current));
    }
    private void recordHistory(String kind,String id,Long previous,Long version,String reason,long actor,String previousValue,String currentValue) {
        jdbc.update("INSERT INTO administration_history(entity_kind,entity_id,previous_version,version,previous_value,current_value,reason_code,actor_id,changed_at) VALUES(?,?,?,?,?,?,?,?,?)",kind,id,previous,version,previousValue,currentValue,reason,actor,DatabaseTime.sql(clock.instant()));
    }
    /** Nonlocking discovery before a port mutation is validated by that port's expected version before any history can commit. */
    private String snapshot(String kind,String id) {
        // Staff display-name history is local ADMIN data; credentials and visitor/patient values never enter it.
        String query=switch(kind){case "USER"->"SELECT role,active,full_name FROM users";case "CATEGORY"->"SELECT code,name,active FROM visitor_categories";case "DESTINATION"->"SELECT code,name,active,destination_kind FROM destinations";case "SETTING"->"SELECT setting_key,value_int FROM system_settings";default->throw AdminInputs.invalid();};
        var values=jdbc.queryForList(query+" WHERE id=?",AdminInputs.id(id));
        return values.isEmpty()?null:json.writeValueAsString(values.getFirst());
    }
    /** SQL identifiers come exclusively from this allowlist, never interpolated request values. */
    private static String table(String kind){return switch(kind){case "categories"->"visitor_categories";case "destinations"->"destinations";default->throw AdminInputs.invalid();};}
    private static String target(String kind){return switch(kind){case "categories"->"CATEGORY";case "destinations"->"DESTINATION";default->throw AdminInputs.invalid();};}
    /** Legacy pending accounts require a deliberate administrator password replacement before sign-in. */
    public record UserView(String id,String login,String role,boolean active,long version,String fullName,boolean passwordRequired){}
    /** Secret-bearing requests never expose credentials through diagnostic formatting. */
    public record CreateUser(String login,String fullName,String role,String password,String confirmPassword){@Override public String toString(){return "CreateUser[REDACTED]";}}
    public record UserChange(Long version,String role,Boolean active,String fullName,String password,String confirmPassword){@Override public String toString(){return "UserChange[REDACTED]";}}
    /** Only wards are eligible for Executive/Penjaga; other visitor types may select either kind. */
    private static String destinationKind(String kind){if(!Set.of("WARD","OTHER").contains(kind==null?"":kind))throw AdminInputs.invalid();return kind;}
    public record Reference(String id,String code,String name,boolean active,long version,String kind){}
    public record ReferenceCreate(String code,String name,String kind){}
    public record ReferenceChange(Long version,String name,Boolean active,String reason,String kind){}
    public record DestinationChange(Long version,String name,Boolean active,String kind){}
    private record ReferenceState(boolean active,long version,String name,String kind){}
    private record SettingKey(String key,long version){}
    public record Setting(String id,String key,Integer value,long version){}
    /** Required JSON keys distinguish a deliberate no-deadline choice from an accidentally omitted value. */
    public record SettingChange(Long version,Integer value,String reason){
        public static SettingChange parse(JsonMapper json,String input) {
            try {
                if(input==null || input.length()>512)throw AdminInputs.invalid();
                var body=json.rebuild().enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
                        .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS).build().readTree(input);
                if(body==null || !body.isObject() || body.size()!=3 || !body.has("version") || !body.has("value") || !body.has("reason"))throw AdminInputs.invalid();
                for(String field:body.propertyNames())if(!Set.of("version","value","reason").contains(field))throw AdminInputs.invalid();
                var version=body.path("version");var value=body.path("value");var reason=body.path("reason");
                if(!version.isIntegralNumber() || !version.canConvertToLong() || !reason.isString())throw AdminInputs.invalid();
                if(!value.isNull() && (!value.isIntegralNumber() || !value.canConvertToInt() || value.asInt()<1 || value.asInt()>720))throw AdminInputs.invalid();
                return new SettingChange(AdminInputs.version(version.asLong()),value.isNull()?null:value.asInt(),AdminInputs.reason(reason.asString()));
            }catch(RuntimeException failure){throw AdminInputs.invalid();}
        }
    }
}
