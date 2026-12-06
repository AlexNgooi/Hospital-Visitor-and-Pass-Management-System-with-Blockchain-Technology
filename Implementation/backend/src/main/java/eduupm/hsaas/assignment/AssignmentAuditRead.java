package eduupm.hsaas.assignment;

import java.time.Instant;
import java.time.LocalDateTime;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.*;
import eduupm.hsaas.auth.AccountChanges.Proof;
import eduupm.hsaas.auth.SessionCapabilities;
import eduupm.hsaas.common.ApiFailure;
import eduupm.hsaas.common.DatabaseTime;
import eduupm.hsaas.config.FoundationProperties;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** Owner-projected audit context: bounded inventory/loan reads, never registration form SQL or mutation ports. */
@Service
public class AssignmentAuditRead {
    private final JdbcTemplate jdbc;private final SessionCapabilities capabilities;private final FoundationProperties properties;
    public AssignmentAuditRead(JdbcTemplate jdbc,SessionCapabilities capabilities,FoundationProperties properties) { this.jdbc=jdbc;this.capabilities=capabilities;this.properties=properties; }
    public record Target(String eventId,String kind,String id) { }
    public record Stock(String id,String code,String category,String currentState) { }
    public record Loan(String id,String reference,String cardId,String registrationId,Instant issuedAt,Instant dueAt,String issuedBy,
            Instant returnedAt,String returnedBy,Instant closedAt,String reason,List<String> destinations) { }
    public record Subject(Stock stock,Loan loan,String reason) { }

    /** Exact eventId linkage prevents a later loan/return from being described as an earlier event's transaction. */
    public Map<String,Subject> describe(Proof proof,List<Target> targets) {
        if(!TransactionSynchronizationManager.isActualTransactionActive())throw new IllegalStateException("Audit reads require a transaction");
        var actor=capabilities.requireHuman(proof.bindingId(),proof.contextId(),proof.generation(),proof.login());
        if(!actor.role().equals("ADMIN"))throw new ApiFailure(403,"ACCESS_DENIED","Administrator access required.");
        var requests=targets.stream().filter(t->Set.of("CARD","ASSIGNMENT").contains(t.kind())&&t.id().matches("[0-9a-f-]{36}")).toList();
        if(requests.isEmpty())return Map.of();if(requests.size()>200)throw new IllegalArgumentException("Audit batch is too large");
        var cardIds=requests.stream().filter(t->t.kind().equals("CARD")).map(Target::id).distinct().toList();
        var stocks=new HashMap<String,Stock>();
        if(!cardIds.isEmpty()) {
            var args=new ArrayList<Object>();args.add(properties.environment());args.addAll(cardIds);
            jdbc.query("SELECT c.id,c.card_code,c.category_code,c.status FROM cards c WHERE c.environment=? AND "+LifecycleStore.CARD_SOURCE+" AND c.id IN ("+slots(cardIds.size())+")",
                (org.springframework.jdbc.core.RowCallbackHandler)rs->stocks.put(rs.getString(1),new Stock(rs.getString(1),rs.getString(2),rs.getString(3),rs.getString(4))),args.toArray());
        }
        var ids=requests.stream().map(Target::eventId).filter(id->id.matches("[0-9a-f-]{36}")).distinct().toList();
        var loans=new HashMap<String,Loan>();var reasons=new HashMap<String,String>();
        if(!ids.isEmpty()) {
            var eventArgs=new ArrayList<Object>();eventArgs.add(properties.environment());eventArgs.addAll(ids);
            jdbc.query("SELECT e.commitment_event_id,e.reason_code FROM lifecycle_events e JOIN cards c ON c.id=e.card_id WHERE c.environment=? AND "+LifecycleStore.CARD_SOURCE+" AND e.commitment_event_id IN ("+slots(ids.size())+")",
                (org.springframework.jdbc.core.RowCallbackHandler)rs->reasons.put(rs.getString(1),rs.getString(2)),eventArgs.toArray());
            var args=new ArrayList<Object>();args.add(properties.environment());args.add(properties.environment());args.addAll(ids);
            jdbc.query("""
                SELECT e.commitment_event_id,a.id,a.pass_reference,a.card_id,a.registration_id,a.issued_at,a.due_at,a.issued_by,
                  CASE WHEN e.event_type='RETURNED' THEN a.returned_at END AS event_returned_at,
                  CASE WHEN e.event_type='RETURNED' THEN a.returned_by END AS event_returned_by,
                  CASE WHEN e.event_type IN ('RETURNED','MARKED_LOST') THEN a.closed_at END AS event_closed_at,
                  e.reason_code,c.card_code,c.category_code,c.status,a.destination_name
                FROM lifecycle_events e JOIN card_assignments a ON a.id=e.assignment_id JOIN cards c ON c.id=a.card_id
                WHERE a.environment=? AND c.environment=? AND
                """+LifecycleStore.CARD_SOURCE+" AND "+LifecycleStore.ASSIGNMENT_SOURCE+" AND e.commitment_event_id IN ("+slots(ids.size())+")",
                (org.springframework.jdbc.core.RowCallbackHandler)rs->{
                    stocks.putIfAbsent(rs.getString("card_id"),new Stock(rs.getString("card_id"),rs.getString("card_code"),rs.getString("category_code"),rs.getString("status")));
                    loans.put(rs.getString("commitment_event_id"),new Loan(rs.getString("id"),rs.getString("pass_reference"),rs.getString("card_id"),Long.toString(rs.getLong("registration_id")),time(rs,"issued_at"),time(rs,"due_at"),Long.toString(rs.getLong("issued_by")),time(rs,"event_returned_at"),rs.getObject("event_returned_by")==null?null:Long.toString(rs.getLong("event_returned_by")),time(rs,"event_closed_at"),rs.getString("reason_code"),rs.getString("destination_name")==null?List.of():List.of(rs.getString("destination_name"))));
                },args.toArray());
            var assignmentIds=loans.values().stream().map(Loan::id).distinct().toList();
            if(!assignmentIds.isEmpty()) {
                var destinations=new HashMap<String,List<String>>();
                jdbc.query("SELECT assignment_id,destination_name FROM assignment_destinations WHERE assignment_id IN ("+slots(assignmentIds.size())+") ORDER BY assignment_id,destination_id",
                    (org.springframework.jdbc.core.RowCallbackHandler)rs->destinations.computeIfAbsent(rs.getString(1),key->new ArrayList<>()).add(rs.getString(2)),assignmentIds.toArray());
                loans.replaceAll((key,loan)->new Loan(loan.id(),loan.reference(),loan.cardId(),loan.registrationId(),loan.issuedAt(),loan.dueAt(),loan.issuedBy(),loan.returnedAt(),loan.returnedBy(),loan.closedAt(),loan.reason(),List.copyOf(destinations.getOrDefault(loan.id(),loan.destinations()))));
            }
        }
        var result=new HashMap<String,Subject>();
        for(var target:requests) {
            var loan=loans.get(target.eventId());
            if(loan!=null && (target.kind().equals("CARD")?!loan.cardId().equals(target.id()):!loan.id().equals(target.id())))loan=null;
            var stock=stocks.get(target.kind().equals("CARD")?target.id():loan==null?"":loan.cardId());
            if(stock!=null)result.put(target.eventId(),new Subject(stock,loan,reasons.get(target.eventId())));
        }
        return Map.copyOf(result);
    }
    private static String slots(int size) { return String.join(",",Collections.nCopies(size,"?")); }
    private static Instant time(ResultSet rs,String column)throws SQLException { var value=rs.getObject(column,LocalDateTime.class);return value==null?null:DatabaseTime.instant(value); }
}
