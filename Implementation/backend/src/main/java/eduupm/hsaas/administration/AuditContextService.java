package eduupm.hsaas.administration;

import java.util.*;
import eduupm.hsaas.assignment.AssignmentAuditRead;
import eduupm.hsaas.auth.AccountChanges.Proof;
import eduupm.hsaas.config.FoundationProperties;
import eduupm.hsaas.registration.RegistrationReportingPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

/** Separates immutable event facts from labelled current lookups; never reconstructs history from today's state. */
@Service
public class AuditContextService {
    private final JdbcTemplate jdbc;private final AssignmentAuditRead assignments;private final RegistrationReportingPort roots;
    private final FoundationProperties properties;private final JsonMapper json;
    public AuditContextService(JdbcTemplate jdbc,AssignmentAuditRead assignments,RegistrationReportingPort roots,FoundationProperties properties,JsonMapper json) {
        this.jdbc=jdbc;this.assignments=assignments;this.roots=roots;this.properties=properties;this.json=json;
    }
    public record Request(String key,String target,String snapshot) { }
    public record Fact(String label,String value,String format,String basis) { }
    public record Context(String title,String kind,String basis,List<Fact> facts,String registrationId) { }
    public record Delta(String label,String before,String after,String format,boolean beforeKnown,boolean afterKnown,String basis) { }

    /** References are batched per owner and capped by the already-authorized bounded audit page. */
    public Map<String,Context> describe(Proof proof,List<Request> requests) {
        if(requests.size()>202)throw new IllegalArgumentException("Audit context batch is too large");
        var targets=requests.stream().map(r->new AssignmentAuditRead.Target(r.key(),kind(r.target()),id(r.target()))).toList();
        var stock=assignments.describe(proof,targets);
        var registrationIds=new LinkedHashSet<String>();
        targets.stream().filter(t->t.kind().equals("REGISTRATION")&&numeric(t.id())).forEach(t->registrationIds.add(t.id()));
        stock.values().stream().filter(v->v.loan()!=null).forEach(v->registrationIds.add(v.loan().registrationId()));
        var registrations=roots.auditReferences(proof,properties.environment(),List.copyOf(registrationIds));
        var labels=directoryLabels(targets);
        var result=new HashMap<String,Context>();
        for(var request:requests) {
            String kind=kind(request.target()),id=id(request.target());var captured=values(request.snapshot());
            var facts=new ArrayList<Fact>();String registrationId=null,title=labels.get(request.target()),basis="CURRENT";
            var item=stock.get(request.key());
            if(item!=null) {
                String frozen=text(captured.get("passCode"));
                title=frozen==null?item.stock().code():frozen;basis=frozen==null?"CURRENT":"RECORDED";
                add(facts,"Visitor type",Objects.requireNonNullElse(text(captured.get("categoryCode")),item.stock().category()),"CATEGORY",captured.get("categoryCode")==null?"CURRENT":"RECORDED");
                if(frozen!=null&&!frozen.equals(item.stock().code()))add(facts,"Current inventory code",item.stock().code(),"TEXT","CURRENT");
                add(facts,"Current inventory status",item.stock().currentState(),"STATE","CURRENT");
                var loan=item.loan();
                if(loan==null&&item.reason()!=null)add(facts,"Recorded reason",item.reason(),"CODE","RECORDED");
                if(loan!=null) {
                    registrationId=loan.registrationId();
                    add(facts,"Loan / Pass reference",loan.reference(),"TEXT","REFERENCE");
                    add(facts,"Issued at",loan.issuedAt(),"TIME","RECORDED");add(facts,"Issued by",loan.issuedBy(),"STAFF","RECORDED");
                    add(facts,"Return deadline",loan.dueAt(),"TIME","RECORDED");
                    if(loan.returnedAt()!=null) { add(facts,"Actual return at this event",loan.returnedAt(),"TIME","RECORDED");add(facts,"Returned by",loan.returnedBy(),"STAFF","RECORDED"); }
                    if(loan.closedAt()!=null)add(facts,"Closed at this event",loan.closedAt(),"TIME","RECORDED");
                    if(loan.reason()!=null)add(facts,"Recorded reason",loan.reason(),"CODE","RECORDED");
                    if(!loan.destinations().isEmpty())add(facts,"Saved pass destinations",String.join("; ",loan.destinations()),"TEXT","REFERENCE");
                }
            }
            if(kind.equals("REGISTRATION")&&registrations.containsKey(id)) {
                registrationId=id;var registration=registrations.get(id);
                title=Objects.requireNonNullElse(text(captured.get("registrationReference")),registration.reference());basis="REFERENCE";
            }
            if(registrationId!=null) {
                var registration=registrations.get(registrationId);
                if(registration!=null) {
                    add(facts,"Registration reference",registration.reference(),"TEXT","REFERENCE");
                    add(facts,"Registered visitor type",registration.category(),"CATEGORY","REFERENCE");
                    add(facts,"Submitted at",registration.submittedAt(),"TIME","RECORDED");
                    add(facts,"Current registration status",registration.status(),"STATE","CURRENT");
                    if(kind.equals("REGISTRATION")&&!registration.destinations().isEmpty())add(facts,"Saved registration destinations",String.join("; ",registration.destinations()),"TEXT","REFERENCE");
                    if(registration.reviewedAt()!=null) { add(facts,"Current review time",registration.reviewedAt(),"TIME","CURRENT");add(facts,"Current reviewer",registration.reviewedBy(),"STAFF","CURRENT"); }
                    if(registration.rejectionReason()!=null)add(facts,"Current rejection reason",registration.rejectionReason(),"CODE","CURRENT");
                } else registrationId=null;
            }
            // A snapshot title is authoritative only for the explicitly whitelisted, event-time subject fields.
            if(item==null && kind.equals("CARD") && captured.get("passCode") instanceof String code) { title=code;basis="RECORDED"; }
            if(title==null) { title=switch(kind){case "CARD"->"Pass record";case "REGISTRATION"->"Registration record";case "USER"->"Staff account";case "ASSIGNMENT"->"Pass assignment";default->kind.replace('_',' ').toLowerCase(Locale.ROOT);};basis="UNAVAILABLE"; }
            result.put(request.key(),new Context(title,kind,basis,List.copyOf(facts),registrationId));
        }
        return Map.copyOf(result);
    }

    /** Only safe scalar fields can become before/after rows; password material is never selected or parsed. */
    public List<Delta> changes(String snapshot,String beforeJson,String afterJson,boolean creation,String kind) {
        var result=new ArrayList<Delta>();var captured=values(snapshot);
        compare(result,switch(kind){case "USER"->"Account status";case "CARD","ASSIGNMENT"->"Pass status";case "REGISTRATION"->"Registration status";default->"Active";},captured,"previousState",captured,"state","STATE",creation);
        compare(result,"Account role",captured,"previousRole",captured,"role","ROLE",creation);
        var before=values(beforeJson);var after=values(afterJson);
        var labels=new LinkedHashMap<String,String>();labels.put("role","Account role");labels.put("active",kind.equals("USER")?"Account status":"Active");labels.put("full_name","Staff display name");labels.put("code","Reference code");labels.put("name","Reference name");labels.put("destination_kind","Destination type");labels.put("setting_key","Setting");labels.put("value_int","Default return deadline (hours)");
        labels.forEach((key,label)->{
            if(before.containsKey(key)||after.containsKey(key))compare(result,label,before,key,after,key,key.equals("role")?"ROLE":key.equals("active")?"ACTIVE":key.equals("value_int")?"HOURS":"TEXT",creation);
        });
        if(kind.equals("DESTINATION")&&after.get("destination_actions") instanceof String actions)
            result.add(new Delta("Recorded actions",null,actions,"DESTINATION_ACTIONS",true,true,"HISTORY"));
        return List.copyOf(result);
    }
    public Map<String,Object> values(String value) {
        if(value==null)return Map.of();
        try { Object decoded=json.readValue(value,Object.class);if(!(decoded instanceof Map<?,?> map))return Map.of();var result=new LinkedHashMap<String,Object>();map.forEach((key,item)->{if(key instanceof String name&&(item==null||item instanceof String||item instanceof Number||item instanceof Boolean))result.put(name,item);});return result; }
        catch(RuntimeException ignored){return Map.of();}
    }
    private Map<String,String> directoryLabels(List<AssignmentAuditRead.Target> targets) {
        var result=new HashMap<String,String>();
        for(String kind:List.of("USER","DESTINATION","CATEGORY","SETTING")) {
            var ids=targets.stream().filter(t->t.kind().equals(kind)&&numeric(t.id())).map(AssignmentAuditRead.Target::id).distinct().toList();
            if(ids.isEmpty())continue;
            String select=switch(kind){case "USER"->"SELECT id,CASE WHEN full_name IS NULL OR full_name=login THEN login ELSE CONCAT(full_name,' (',login,')') END AS label FROM users";case "DESTINATION"->"SELECT id,CONCAT(name,' (',code,')') AS label FROM destinations";case "CATEGORY"->"SELECT id,name AS label FROM visitor_categories";default->"SELECT id,setting_key AS label FROM system_settings";};
            jdbc.query(select+" WHERE id IN ("+String.join(",",Collections.nCopies(ids.size(),"?"))+")",(org.springframework.jdbc.core.RowCallbackHandler)rs->result.put(kind+":"+rs.getLong(1),rs.getString(2)),ids.toArray());
        }
        return result;
    }
    private static void compare(List<Delta> rows,String label,Map<String,Object> before,String beforeKey,Map<String,Object> after,String afterKey,String format,boolean creation) {
        Object a=before.get(beforeKey),b=after.get(afterKey);
        if(a==null&&b==null || Objects.equals(a,b))return;
        rows.removeIf(row->row.label().equals(label));
        boolean knownBefore=Set.of("previousState","previousRole").contains(beforeKey)?a!=null||creation:before.containsKey(beforeKey)||creation;
        rows.add(new Delta(label,text(a),text(b),format,knownBefore,after.containsKey(afterKey),beforeKey.equals(afterKey)?"HISTORY":"EVENT"));
    }
    private static void add(List<Fact> fields,String label,Object value,String format,String basis) { fields.add(new Fact(label,text(value),format,basis)); }
    private static String text(Object value) { return value==null?null:value.toString(); }
    private static String kind(String target) { int split=target.indexOf(':');return split<0?target:target.substring(0,split); }
    private static String id(String target) { int split=target.indexOf(':');return split<0?"":target.substring(split+1); }
    private static boolean numeric(String id) { return id.matches("[1-9][0-9]{0,18}"); }
}
