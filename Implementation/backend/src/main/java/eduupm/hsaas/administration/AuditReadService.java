package eduupm.hsaas.administration;

import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.MultiValueMap;
import eduupm.hsaas.auth.AccountChanges.Proof;
import eduupm.hsaas.common.*;
import eduupm.hsaas.reporting.ReportFilter;
import eduupm.hsaas.config.FoundationProperties;
import eduupm.hsaas.registration.RegistrationReportingPort;

/** Bounded local-only audit projection exposes safe snapshots and configuration history, never entity/request bodies. */
@Service
public class AuditReadService {
    private final JdbcTemplate jdbc;private final TransactionTemplate tx;private final AdminAccess access;private final Clock clock;
    private final AuditContextService contexts;private final RegistrationReportingPort roots;private final FoundationProperties properties;private final LocalAuditPort audit;
    public AuditReadService(JdbcTemplate jdbc,TransactionTemplate tx,AdminAccess access,Clock clock,AuditContextService contexts,RegistrationReportingPort roots,FoundationProperties properties,LocalAuditPort audit){this.jdbc=jdbc;this.tx=new TransactionTemplate(tx.getTransactionManager());this.tx.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);this.access=access;this.clock=clock;this.contexts=contexts;this.roots=roots;this.properties=properties;this.audit=audit;}
    /** Date, actor and action filters use parameters; duplicate or unknown fields fail closed. */
    public Page read(Proof proof,MultiValueMap<String,String> query){
        if(query.entrySet().stream().anyMatch(e->!Set.of("from","to","actorId","action","page","module","cardId").contains(e.getKey())||e.getValue().size()!=1))throw AdminInputs.invalid();
        String card=query.getFirst("cardId");
        if(card!=null && (!card.matches("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}") ||
                query.keySet().stream().anyMatch(k->!Set.of("page","cardId").contains(k)))) throw AdminInputs.invalid();
        var dates=new org.springframework.util.LinkedMultiValueMap<String,String>();for(String key:List.of("from","to"))if(query.containsKey(key))dates.add(key,query.getFirst(key));
        var range=ReportFilter.parse(dates,clock);Long actor=query.containsKey("actorId")?AdminInputs.id(query.getFirst("actorId")):null;
        String action=query.getFirst("action");if(action!=null&&Arrays.stream(LocalAuditPort.Action.values()).noneMatch(a->a.name().equals(action)))throw AdminInputs.invalid();
        String module=query.getFirst("module");
        String eventModule=module==null?"":switch(module){
            case "staff" -> " AND target_ref LIKE 'USER:%'";
            case "passes" -> " AND (target_ref LIKE 'CARD:%' OR target_ref LIKE 'ASSIGNMENT:%')";
            case "registration" -> " AND target_ref LIKE 'REGISTRATION:%'";
            case "reports" -> " AND target_ref LIKE 'REPORT_EXPORT:%'";
            case "settings" -> " AND (target_ref LIKE 'SETTING:%' OR target_ref LIKE 'DESTINATION:%' OR target_ref LIKE 'CATEGORY:%' OR target_ref LIKE 'COUNTER:%')";
            default -> throw AdminInputs.invalid();
        };
        String historyModule=module==null?"":switch(module){case "staff"->" AND entity_kind IN ('USER','PERMISSION')";case "reports"->" AND entity_kind='EXPORT'";case "settings"->" AND entity_kind IN ('SETTING','DESTINATION','CATEGORY','COUNTER')";default->" AND 1=0";};
        int page=0;try{if(query.containsKey("page"))page=Integer.parseInt(query.getFirst("page"));}catch(NumberFormatException failure){throw AdminInputs.invalid();}if(page<0||page>1000)throw AdminInputs.invalid();
        int offset=page*100;
        return tx.execute(status->{access.require(proof);var args=new ArrayList<Object>(List.of(range.start(),range.end()));
            String scope=actor==null?"":" AND actor_id=?";if(actor!=null)args.add(actor);
            if(card!=null) {
                args.set(0,LocalDateTime.of(1000,1,1,0,0));
                args.set(1,LocalDateTime.of(9999,12,31,23,59,59));
            }
            var auditArgs=new ArrayList<>(args);
            String cardScope=card==null?"":" AND target_ref=? AND EXISTS(SELECT 1 FROM cards WHERE id=? AND environment=?)";
            if(card!=null) Collections.addAll(auditArgs,"CARD:"+card,card,properties.environment());
            String actionScope=action==null?"":" AND action=?";if(action!=null)auditArgs.add(action);auditArgs.add(offset);
            var events=jdbc.query("SELECT event_id,action,target_ref,actor_id,safe_snapshot,occurred_at FROM audit_events WHERE occurred_at>=? AND occurred_at<?"+scope+eventModule+cardScope+actionScope+" ORDER BY occurred_at DESC,event_id DESC LIMIT 101 OFFSET ?",(rs,n)->new Event(rs.getString(1),rs.getString(2),rs.getString(3),rs.getObject(4)==null?null:Long.toString(rs.getLong(4)),rs.getString(5),DatabaseTime.instant(rs.getObject(6,LocalDateTime.class)),null,null),auditArgs.toArray());
            events=withDestinationActions(events);
            // History uses the same MYT/actor filters; action filters apply to the event stream only and are labelled in the UI.
            args.add(offset);
            var history=jdbc.query("SELECT id,entity_kind,entity_id,previous_version,version,previous_value,current_value,reason_code,actor_id,changed_at FROM administration_history WHERE changed_at>=? AND changed_at<?"+scope+historyModule+(card==null?"":" AND 1=0")+" ORDER BY changed_at DESC,id DESC LIMIT 101 OFFSET ?",(rs,n)->new Change(Long.toString(rs.getLong(1)),rs.getString(2),rs.getString(3),rs.getObject(4)==null?null:rs.getLong(4),rs.getLong(5),rs.getString(6),rs.getString(7),rs.getString(8),Long.toString(rs.getLong(9)),DatabaseTime.instant(rs.getObject(10,LocalDateTime.class)),null),args.toArray());
            var requests=new ArrayList<AuditContextService.Request>();
            events.stream().limit(100).forEach(e->requests.add(new AuditContextService.Request(e.id(),e.target(),e.snapshot())));
            history.stream().limit(100).forEach(h->requests.add(new AuditContextService.Request("change:"+h.id(),h.kind()+":"+h.target(),null)));
            var descriptions=contexts.describe(proof,requests);
            return new Page(clock.instant(),"LOCAL_ONLY",events.size()>100,history.size()>100,events.stream().limit(100).map(e->withContext(e,descriptions.get(e.id()))).toList(),history.stream().limit(100).map(h->new Change(h.id(),h.kind(),h.target(),h.previousVersion(),h.version(),h.previousValue(),h.currentValue(),h.reason(),h.actorId(),h.occurredAt(),descriptions.get("change:"+h.id()))).toList());
        });
    }
    /** An explicit CSRF-protected selection audits name-only access; no visitor name is included in the list read. */
    public Detail detail(Proof proof,String id) {
        if(id==null||!id.matches("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"))throw AdminInputs.invalid();
        return tx.execute(status->{
            var actor=access.require(proof);
            var rows=jdbc.query("SELECT event_id,action,target_ref,actor_id,safe_snapshot,occurred_at FROM audit_events WHERE event_id=?",(rs,n)->new Event(rs.getString(1),rs.getString(2),rs.getString(3),rs.getObject(4)==null?null:Long.toString(rs.getLong(4)),rs.getString(5),DatabaseTime.instant(rs.getObject(6,LocalDateTime.class)),null,null),id);
            if(rows.isEmpty())throw new ApiFailure(404,"NOT_FOUND","Audit event not found.");
            var event=withDestinationActions(rows).getFirst();var context=contexts.describe(proof,List.of(new AuditContextService.Request(id,event.target(),event.snapshot()))).get(id);
            String before=null,after=null;var snapshot=contexts.values(event.snapshot());
            String[] target=event.target().split(":",2);
            if(target.length==2&&Set.of("USER","CATEGORY","DESTINATION","SETTING").contains(target[0])&&snapshot.get("version") instanceof Number version&&event.actorId()!=null) {
                // Entity + version + actor is the mutation identity; timestamps are deliberately not guessed.
                var history=jdbc.query("SELECT previous_value,current_value FROM administration_history WHERE entity_kind=? AND entity_id=? AND version=? AND actor_id=? ORDER BY id LIMIT 2",(rs,n)->new String[]{rs.getString(1),rs.getString(2)},target[0],target[1],version.longValue(),event.actorId());
                if(history.size()==1){before=history.getFirst()[0];after=history.getFirst()[1];}
            }
            String visitorName=null;
            if(context.registrationId()!=null) {
                var names=roots.reportNames(proof,properties.environment(),List.of(context.registrationId()));visitorName=names.get(context.registrationId());
                if(visitorName!=null)audit.append(LocalAuditPort.Action.REPORT_VIEWED,"REGISTRATION",context.registrationId(),actor.id(),new LocalAuditPort.Snapshot(null,null,null,null,"LOCAL"));
            }
            // Recheck the current session before releasing a personal projection after all owner reads.
            access.require(proof);
            String changeSnapshot=Set.of("PASSWORD_CHANGED","PASSWORD_RESET","CONTACT_REVEALED","FOLLOWUP_RECORDED","REGISTRATION_REVIEW_FIELDS_VIEWED","REPORT_VIEWED").contains(event.action())?null:event.snapshot();
            return new Detail(withContext(event,context),contexts.changes(changeSnapshot,before,after,snapshot.get("previousVersion")==null&&Long.valueOf(0).equals(snapshot.get("version") instanceof Number n?n.longValue():null),context.kind()),visitorName);
        });
    }
    /** Batch exact event/entity/version/actor matches; history metadata never changes the frozen chain snapshot. */
    private List<Event> withDestinationActions(List<Event> events) {
        var ids=events.stream().filter(event->event.action().equals("ADMIN_CHANGED")&&event.target().startsWith("DESTINATION:")).map(Event::id).toList();
        if(ids.isEmpty())return events;
        var recorded=jdbc.query("SELECT e.event_id,JSON_UNQUOTE(JSON_EXTRACT(h.current_value,'$.destination_actions')) FROM audit_events e JOIN administration_history h ON h.entity_kind='DESTINATION' AND h.entity_id=SUBSTRING(e.target_ref,13) AND h.version=CAST(JSON_UNQUOTE(JSON_EXTRACT(e.safe_snapshot,'$.version')) AS UNSIGNED) AND h.actor_id=e.actor_id WHERE e.event_id IN ("+String.join(",",Collections.nCopies(ids.size(),"?"))+") AND JSON_TYPE(JSON_EXTRACT(h.current_value,'$.destination_actions'))='STRING'",
                (rs,n)->new DestinationActions(rs.getString(1),rs.getString(2)),ids.toArray());
        var byEvent=recorded.stream().collect(java.util.stream.Collectors.groupingBy(DestinationActions::eventId));
        return events.stream().map(event->{
            var matches=byEvent.get(event.id());String actions=matches!=null&&matches.size()==1?matches.getFirst().actions():null;
            return new Event(event.id(),event.action(),event.target(),event.actorId(),event.snapshot(),event.occurredAt(),event.context(),actions);
        }).toList();
    }
    private record DestinationActions(String eventId,String actions){}
    private static Event withContext(Event event,AuditContextService.Context context) { return new Event(event.id(),event.action(),event.target(),event.actorId(),event.snapshot(),event.occurredAt(),context,event.recordedActions()); }
    public record Event(String id,String action,String target,String actorId,String snapshot,Instant occurredAt,AuditContextService.Context context,String recordedActions){}
    public record Change(String id,String kind,String target,Long previousVersion,long version,String previousValue,String currentValue,String reason,String actorId,Instant occurredAt,AuditContextService.Context context){}
    public record Detail(Event event,List<AuditContextService.Delta> changes,String visitorName){
        /** Personal names must not leak if a diagnostic accidentally formats the response record. */
        @Override public String toString(){return "AuditDetail[event="+event.id()+", visitorName=REDACTED]";}
    }
    public record Page(Instant serverUpdatedAt,String auditStatus,boolean moreEvents,boolean moreHistory,List<Event> events,List<Change> changes){}
}
