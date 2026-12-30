package eduupm.hsaas.assignment;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;

/** The local timeline remains readable before provisioning and during Testnet outages. */
final class PassActivities {
    public record Activity(int sequence,String eventType,Instant occurredAt,String actor,String reason,
            Integer loan,String previousState,String state,String origin,String status,String digest,
            Instant confirmedAt,String legacyDigest,String legacyCheck) {}
    public record Page(int total,int confirmed,String tokenId,List<Activity> items) {}

    private static final String SOURCES = """
        SELECT e.commitment_event_id AS event_id,e.event_type,e.occurred_at,e.actor_id,e.reason_code,
               e.assignment_id,a.safe_snapshot
        FROM lifecycle_events e JOIN audit_events a ON a.event_id=e.commitment_event_id
        WHERE e.card_id=?
        UNION ALL
        SELECT a.event_id,a.action,a.occurred_at,a.actor_id,NULL,NULL,a.safe_snapshot
        FROM audit_events a WHERE a.target_ref=CONCAT('CARD:',?) AND a.action='CARD_RENAMED'
        AND NOT EXISTS (SELECT 1 FROM lifecycle_events e WHERE e.commitment_event_id=a.event_id)
        """;

    static Page read(JdbcTemplate db,String card,int offset,Integer total,boolean newest) {
        if(offset<0 || total!=null && (total<0 || offset>total)) throw LifecycleInput.invalid();
        boolean migrated=Boolean.TRUE.equals(db.queryForObject(
                "SELECT EXISTS(SELECT 1 FROM flyway_schema_history WHERE version='15' AND success=1)",Boolean.class));
        // V14 serves the original activity sources without creating any token records.
        String binding=migrated ? """
            LEFT JOIN pass_activities p ON p.event_id=s.event_id AND p.card_id=?
            LEFT JOIN pass_tokens t ON t.card_id=p.card_id
            """ : "";
        String fields=migrated ? """
            p.sequence_no, t.token_id, p.origin, p.status, p.digest, p.confirmed_at, p.legacy_check,
            """ : """
            NULL AS sequence_no,NULL AS token_id,NULL AS origin,NULL AS status,NULL AS digest,
            NULL AS confirmed_at,NULL AS legacy_check,
            """;
        String sql="""
            WITH activities AS (
                SELECT s.*, %s
                    o.confirmed_digest AS legacy_digest,
                    COALESCE(u.full_name,u.login,IF(s.actor_id IS NULL,'System','Staff')) AS actor,
                    JSON_UNQUOTE(JSON_EXTRACT(s.safe_snapshot,'$.previousState')) AS previous_state,
                    JSON_UNQUOTE(JSON_EXTRACT(s.safe_snapshot,'$.state')) AS current_state,
                    CAST(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(s.safe_snapshot,'$.version')),'null') AS UNSIGNED) AS card_version
                FROM (%s) s %s
                LEFT JOIN users u ON u.id=s.actor_id
                LEFT JOIN blockchain_outbox o ON o.event_id=s.event_id AND o.status='CONFIRMED'
            ), numbered AS (
                SELECT *,ROW_NUMBER() OVER (ORDER BY sequence_no,occurred_at,card_version,event_id)-1 AS position_no,
                    SUM(event_type='ISSUED') OVER (ORDER BY sequence_no,occurred_at,card_version,event_id) AS loan_no
                FROM activities
            ), windowed AS (
                SELECT *,COUNT(*) OVER () AS total_count,
                    SUM(status='CONFIRMED') OVER () AS confirmed_count
                FROM numbered WHERE position_no < ?
            )
            SELECT * FROM windowed ORDER BY position_no %s LIMIT 25 OFFSET ?
            """.formatted(fields,SOURCES,binding,newest?"DESC":"ASC");
        int limit=total==null?Integer.MAX_VALUE:total;
        Object[] args=migrated?new Object[]{card,card,card,limit,offset}:new Object[]{card,card,limit,offset};
        return db.query(sql,rs->{
            var items=new ArrayList<Activity>();
            int count=0,confirmed=0;
            String token=null;
            while(rs.next()){
                count=rs.getInt("total_count");
                confirmed=rs.getInt("confirmed_count");
                token=rs.getString("token_id");
                String origin=rs.getString("origin"),status=rs.getString("status");
                items.add(new Activity(rs.getInt("position_no"),rs.getString("event_type"),
                        LifecycleStore.time(rs,"occurred_at"),rs.getString("actor"),rs.getString("reason_code"),
                        rs.getString("assignment_id")==null?null:rs.getInt("loan_no"),
                        state(rs.getString("previous_state")),state(rs.getString("current_state")),
                        origin==null?"LOCAL":origin,status==null?"LOCAL":status,rs.getString("digest"),
                        LifecycleStore.time(rs,"confirmed_at"),rs.getString("legacy_digest"),rs.getString("legacy_check")));
            }
            if(offset>0 && items.isEmpty()) throw LifecycleInput.invalid();
            return new Page(count,confirmed,token,items);
        },args);
    }

    private static String state(String value) {
        return "null".equals(value)?null:value;
    }
}
