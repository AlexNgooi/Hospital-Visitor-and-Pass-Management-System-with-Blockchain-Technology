package eduupm.hsaas.registration;

import java.sql.*;
import java.time.*;
import java.time.format.DateTimeFormatterBuilder;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import eduupm.hsaas.auth.SessionCapabilities;
import eduupm.hsaas.common.*;
import eduupm.hsaas.common.IdempotencyPort.SafeResult;
import eduupm.hsaas.registrationentry.QrEntryService.GrantAccess;

/** The only persisted registration root: M04 commands use its write/read facets, never a second entity or SQL adapter. */
public final class RegistrationStore implements RegistrationReviewPort, RegistrationReadPort, RegistrationLifecyclePort, RegistrationReportingPort, RegistrationNotificationPort {
    private static final java.time.format.DateTimeFormatter TIME = new DateTimeFormatterBuilder().appendInstant(6).toFormatter();
    private static final String ROW = "SELECT r.*,(SELECT rd.destination_name FROM registration_destinations rd WHERE rd.registration_id=r.id AND rd.destination_id=r.destination_id) AS destination_label FROM visitor_registrations r JOIN destinations d ON d.id=r.destination_id ";
    private static final String SCOPED = ROW + "WHERE r.environment=? ";
    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final Clock clock;
    private final String environment;
    private final SessionCapabilities capabilities;

    public RegistrationStore(JdbcTemplate jdbc, JsonMapper json, Clock clock, SessionCapabilities capabilities, String environment) {
        this.jdbc = jdbc; this.json = json; this.clock = clock; this.environment = environment; this.capabilities = capabilities;
    }

    /** M05 reuses this root and its authority prefix; no second registration entity or status writer is introduced. */
    @Override public RegistrationLifecyclePort.Access lockLifecycle(ReviewCoordinates coordinates, String owner) {
        RegistrationLifecyclePort.Access.requireTransaction();
        var contexts=jdbc.query("SELECT a.binding_id,a.generation,u.login,u.role FROM auth_session_contexts a JOIN users u ON u.id=a.actor_id WHERE a.id=?",
                (rs,n)->new Object[]{rs.getString(1),rs.getLong(2),rs.getString(3),rs.getString(4)},owner);
        if(contexts.isEmpty()) throw ApiFailure.unauthenticated();
        var context=contexts.getFirst();
        // This re-enters only the exact prefix already held by orchestration, before taking the registration lock.
        var actor=capabilities.requireHuman((String)context[0],owner,(Long)context[1],(String)context[2]);
        boolean staff=actor.role().equals("COUNTER_STAFF");
        if(!staff && !actor.role().equals("ADMIN")) throw new ApiFailure(403,"ACCESS_DENIED","Staff access is required.");
        if(staff && !actor.canHandleVisitors()) throw notFound();
        // Discover immutable references, then lock category -> sorted numeric destinations BEFORE the root.
        var reference = lifecycleReferences(coordinates.id());
        var categoryActive = jdbc.query("SELECT active FROM visitor_categories WHERE id=? FOR SHARE", (rs,n)->rs.getBoolean(1), reference.category());
        if (categoryActive.isEmpty()) throw notFound();
        var eligible = new ArrayList<RegistrationLifecyclePort.Destination>();
        boolean allActive = categoryActive.getFirst();
        for (long destinationId : reference.destinations()) {
            var values = jdbc.query("SELECT d.id,rd.destination_code,rd.destination_name,d.active FROM destinations d JOIN registration_destinations rd ON rd.destination_id=d.id WHERE d.id=? AND rd.registration_id=? FOR SHARE", (rs,n) ->
                    new LifecycleDestination(new RegistrationLifecyclePort.Destination(Long.toString(rs.getLong(1)),rs.getString(2),
                            RegistrationMasking.destination(rs.getString(3))),rs.getBoolean(4)), destinationId, id(coordinates.id()));
            if (values.isEmpty()) throw notFound();
            allActive &= values.getFirst().active();
            eligible.add(values.getFirst().destination());
        }
        if (!allActive) eligible.clear();
        var locked=lock(coordinates);
        // A changed reference set must fail instead of chasing an earlier lock after the root.
        if (!reference.equals(lifecycleReferences(coordinates.id()))) throw new ApiFailure(409,"VERSION_CONFLICT","Registration destinations changed.");
        var rows=jdbc.query("SELECT public_reference,category_id,data_origin,form_data,field_schema_version FROM visitor_registrations WHERE id=?",
                (rs,n)->new String[]{rs.getString(1),Long.toString(rs.getLong(2)),rs.getString(3),rs.getString(4),rs.getString(5)},id(coordinates.id()));
        if(rows.isEmpty()) throw notFound();
        var row=rows.getFirst(); var form=json.readTree(row[3]);
        return new RegistrationLifecyclePort.Access(coordinates,row[0],row[1],locked.categoryCode(),locked.status(),locked.environment(),row[2],
                locked.version(),RegistrationMasking.name(form.path("fullName").asText()),RegistrationMasking.phone(form.path("phone").asText()),staff,row[4],eligible);
    }

    /** Visitor names remain root-owned and only bounded labels/search booleans leave this read facet. */
    @Override public Map<String, RegistrationLifecyclePort.PassVisitor> passVisitors(String owner,
            List<String> registrationIds, String search) {
        var scope = captureReadScope(owner); scope.consume();
        if (registrationIds.isEmpty()) return Map.of();
        if (registrationIds.size() > 200) throw new IllegalArgumentException("Visitor projection batch is too large");
        var args = new ArrayList<Object>(List.of(environment));
        registrationIds.forEach(value -> args.add(id(value)));
        var rows = jdbc.query(SCOPED + " AND r.id IN (" + String.join(",", Collections.nCopies(registrationIds.size(), "?")) + ")",
                this::row, args.toArray());
        var values = new HashMap<String, RegistrationLifecyclePort.PassVisitor>();
        for (var row : rows) {
            String name = text(row.form(), "fullName");
            values.put(Long.toString(row.id()), new RegistrationLifecyclePort.PassVisitor(RegistrationMasking.displayName(name),
                    allowed(row.category(), RegistrationFields.CATEGORIES), name.toLowerCase(Locale.ROOT).contains(search)));
        }
        return Map.copyOf(values);
    }

    /** Current administrator authority and environment are checked before a bounded name-only projection. */
    @Override public Map<String, String> reportNames(eduupm.hsaas.auth.AccountChanges.Proof proof, String environment, List<String> ids) {
        RegistrationReadPort.ReadScope.requireTransaction();
        var actor = capabilities.requireHuman(proof.bindingId(),proof.contextId(),proof.generation(),proof.login());
        if (!actor.role().equals("ADMIN")) throw new ApiFailure(403,"ACCESS_DENIED","Administrator access required.");
        if (ids.isEmpty()) return Map.of();
        if (ids.size()>200) throw new IllegalArgumentException("Report name batch is too large");
        var args = new ArrayList<Object>(); args.add(environment); ids.forEach(value -> args.add(id(value)));
        var result = new HashMap<String,String>();
        jdbc.query("SELECT id,form_data FROM visitor_registrations WHERE environment=? AND data_origin='SYNTHETIC' AND id IN ("+String.join(",",Collections.nCopies(ids.size(),"?"))+")",
            (org.springframework.jdbc.core.RowCallbackHandler) rs -> result.put(Long.toString(rs.getLong(1)),RegistrationFields.normalized(json.readTree(rs.getString(2)).path("fullName").asString(),100,"visitor")),args.toArray());
        return Map.copyOf(result);
    }

    /** ADMIN audit context stays root-owned and source-scoped, without selecting identity/contact/patient form data. */
    @Override public Map<String,RegistrationReportingPort.AuditReference> auditReferences(eduupm.hsaas.auth.AccountChanges.Proof proof,String environment,List<String> ids) {
        RegistrationReadPort.ReadScope.requireTransaction();
        var actor=capabilities.requireHuman(proof.bindingId(),proof.contextId(),proof.generation(),proof.login());
        if(!actor.role().equals("ADMIN"))throw new ApiFailure(403,"ACCESS_DENIED","Administrator access required.");
        if(ids.isEmpty())return Map.of();
        if(ids.size()>200)throw new IllegalArgumentException("Audit reference batch is too large");
        var args=new ArrayList<Object>();args.add(environment);ids.forEach(value->args.add(id(value)));
        String slots=String.join(",",Collections.nCopies(ids.size(),"?"));
        var destinations=new HashMap<String,List<String>>();
        jdbc.query("SELECT rd.registration_id,rd.destination_name FROM registration_destinations rd JOIN visitor_registrations r ON r.id=rd.registration_id WHERE r.environment=? AND r.data_origin='SYNTHETIC' AND r.id IN ("+slots+") ORDER BY rd.registration_id,rd.destination_id",
            (org.springframework.jdbc.core.RowCallbackHandler)rs->destinations.computeIfAbsent(Long.toString(rs.getLong(1)),key->new ArrayList<>()).add(rs.getString(2)),args.toArray());
        var result=new HashMap<String,RegistrationReportingPort.AuditReference>();
        jdbc.query("SELECT id,public_reference,category_code,status,submitted_at,reviewed_at,reviewer_id,reject_reason FROM visitor_registrations WHERE environment=? AND data_origin='SYNTHETIC' AND id IN ("+slots+")",
            (org.springframework.jdbc.core.RowCallbackHandler)rs->{String key=Long.toString(rs.getLong(1));result.put(key,new RegistrationReportingPort.AuditReference(key,rs.getString(2),rs.getString(3),rs.getString(4),DatabaseTime.instant(rs.getObject(5,java.time.LocalDateTime.class)),rs.getObject(6)==null?null:DatabaseTime.instant(rs.getObject(6,java.time.LocalDateTime.class)),rs.getObject(7)==null?null:Long.toString(rs.getLong(7)),rs.getString(8),List.copyOf(destinations.getOrDefault(key,List.of()))));},args.toArray());
        return Map.copyOf(result);
    }

    /** Normalized destination discovery is internal, never an authorization check or another root writer. */
    private LifecycleReferences lifecycleReferences(String registrationId) {
        var rows = jdbc.query("SELECT category_id,destination_id,field_schema_version FROM visitor_registrations WHERE id=?",
                (rs,n)->new LifecycleReferences(rs.getLong(1),rs.getLong(2),rs.getString(3),List.of()),id(registrationId));
        if (rows.isEmpty()) throw notFound();
        var root = rows.getFirst();
        if (!Set.of(RegistrationFields.LEGACY_VERSION, RegistrationFields.PREVIOUS_VERSION, RegistrationFields.VERSION).contains(root.schema()))
            throw new ApiFailure(409,"FIELD_SCHEMA_VERSION_CONFLICT","Registration schema is not supported for lifecycle operations.");
        var destinations = jdbc.query("SELECT destination_id FROM registration_destinations WHERE registration_id=? ORDER BY destination_id",
                (rs,n)->rs.getLong(1),id(registrationId));
        // Only the known legacy schema has singleton fallback; missing v2 data is never repaired or fabricated here.
        if (destinations.isEmpty()) {
            if (!RegistrationFields.LEGACY_VERSION.equals(root.schema()))
                throw new ApiFailure(409,"FIELD_SCHEMA_VERSION_CONFLICT","Registration destinations are unavailable.");
            destinations=List.of(root.primaryDestination());
        }
        return new LifecycleReferences(root.category(),root.primaryDestination(),root.schema(),List.copyOf(destinations));
    }
    private record LifecycleReferences(long category, long primaryDestination, String schema, List<Long> destinations) { }
    private record LifecycleDestination(RegistrationLifecyclePort.Destination destination, boolean active) { }

    /** Receipt validation is SQL-zero on a foreign/suspended transaction and ADMIN never receives raw contact. */
    @Override public RegistrationLifecyclePort.Contact lifecycleContact(RegistrationLifecyclePort.Access access) {
        if(access==null) throw new IllegalStateException("Lock the registration before revealing contact");
        access.consumeContact();
        String form=jdbc.queryForObject("SELECT form_data FROM visitor_registrations WHERE id=?",String.class,id(access.coordinates().id()));
        String phone=json.readTree(form).path("phone").asText();
        if(!phone.matches("\\+[0-9]{8,15}")) throw new IllegalStateException("Stored contact violates the synthetic schema");
        return new RegistrationLifecyclePort.Contact(phone);
    }

    /** Internal notification projection; root locking serializes revocation against submission authorization. */
    @Override public RegistrationNotificationPort.Recipient lockNotificationRecipient(long registration, String expectedEnvironment) {
        RegistrationReadPort.ReadScope.requireTransaction();
        var rows=jdbc.query("SELECT status,form_data,public_reference,category_code,field_schema_version FROM visitor_registrations WHERE id=? AND environment=? AND data_origin='SYNTHETIC' FOR UPDATE",
                (rs,n)->new String[]{rs.getString(1),rs.getString(2),rs.getString(3),rs.getString(4),rs.getString(5)},registration,expectedEnvironment);
        if(rows.isEmpty()) throw notFound();
        var row=rows.getFirst();
        var consents=jdbc.query("SELECT granted,revoked_at,policy_version FROM registration_consents WHERE registration_id=? AND purpose='WHATSAPP_PASS_DETAILS' FOR UPDATE",
                (rs,n)->new NotificationConsent(rs.getBoolean(1) && rs.getObject(2)==null,rs.getString(3)),registration);
        var form=json.readTree(row[1]);
        return new RegistrationNotificationPort.Recipient("VERIFIED".equals(row[0]) && RegistrationFields.VERSION.equals(row[4]) && !consents.isEmpty() && eduupm.hsaas.notification.NotificationProperties.knownPolicy(consents.getFirst().policy()),
                !consents.isEmpty() && consents.getFirst().active(),form.path("fullName").asString(),form.path("phone").asString(),row[2],row[3],consents.isEmpty()?null:consents.getFirst().policy());
    }
    private record NotificationConsent(boolean active,String policy) { }
    /** Caller must hold the root/consent locks; revocation never creates or upgrades consent. */
    @Override public void revokeNotificationConsent(long registration) {
        RegistrationReadPort.ReadScope.requireTransaction();
        jdbc.update("UPDATE registration_consents SET granted=FALSE,revoked_at=COALESCE(revoked_at,?) WHERE registration_id=? AND purpose='WHATSAPP_PASS_DETAILS'",
                DatabaseTime.sql(clock.instant()),registration);
    }
    /** Contact matching remains inside the root owner and never exposes full registration JSON to messaging. */
    @Override public List<Long> notificationRegistrationsForPhone(String phone,String expectedEnvironment) {
        RegistrationReadPort.ReadScope.requireTransaction();
        return jdbc.query("SELECT r.id FROM visitor_registrations r JOIN registration_consents c ON c.registration_id=r.id AND c.purpose='WHATSAPP_PASS_DETAILS' WHERE r.environment=? AND c.granted=TRUE AND c.revoked_at IS NULL AND JSON_UNQUOTE(JSON_EXTRACT(r.form_data,'$.phone'))=? ORDER BY r.id",
                (rs,n)->rs.getLong(1),expectedEnvironment,phone);
    }
    /** Explicit optional grant is independent of privacy and joins the original registration transaction. */
    void optInWhatsApp(long registration,String policyVersion) {
        RegistrationReadPort.ReadScope.requireTransaction();
        if(!eduupm.hsaas.notification.NotificationProperties.knownPolicy(policyVersion)) throw RegistrationFields.invalid("whatsappOptIn");
        jdbc.update("INSERT INTO registration_consents(registration_id,purpose,granted,policy_version,captured_at) VALUES(?,'WHATSAPP_PASS_DETAILS',TRUE,?,?)",
                registration,policyVersion,DatabaseTime.sql(clock.instant()));
    }

    /** The already-locked grant supplies the protected registration environment; form data is an approved normalized whitelist. */
    long create(GrantAccess access, String anonymousScope, Category category, Destination destination,
            Map<String, ?> form, String mode, String feedback) {
        assertGrantReceipt(access);
        boolean penjaga = category.code().equals("PENJAGA");
        String sql = "INSERT INTO visitor_registrations(public_reference,entry_grant_id,anonymous_scope_id,category_id,category_code,"
                + "destination_id,field_schema_version,form_data,environment,data_origin,status,version,mrn_mode,mrn_feedback,mrn_verified,ward_verified,submitted_at)"
                + " VALUES(?,?,?,?,?,?,?,?,?,'SYNTHETIC','SUBMITTED',0,?,?,?,?,?)";
        Object[] values = { PublicReferences.next(), access.grantId(), anonymousScope, category.id(),
                category.code(), destination.id(), RegistrationFields.VERSION, json.writeValueAsString(form), access.scope().environment(),
                penjaga ? mode : null, penjaga ? feedback : null, penjaga ? false : null, penjaga ? false : null, DatabaseTime.sql(clock.instant()) };
        var key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int index = 0; index < values.length; index++) { statement.setObject(index + 1, values[index]); }
            return statement;
        }, key);
        if (key.getKey() == null) { throw new IllegalStateException("Registration ID was not produced"); }
        return key.getKey().longValue();
    }

    /** Acknowledgement joins creation/consumption/audit/idempotency; there is no disabled sending consent row. */
    void acknowledge(long registrationId) {
        RegistrationReadPort.ReadScope.requireTransaction();
        jdbc.update("INSERT INTO registration_consents(registration_id,purpose,granted,policy_version,captured_at) VALUES(?,'PRIVACY_ACK',TRUE,?,?)",
                registrationId, RegistrationFields.PRIVACY_VERSION, DatabaseTime.sql(clock.instant()));
    }
    /** Distinct requested locations join root creation, grant consumption, consent, audit and idempotency atomically. */
    void recordDestinations(long registrationId, List<Destination> destinations) {
        RegistrationReadPort.ReadScope.requireTransaction();
        for (var destination : destinations) jdbc.update("INSERT INTO registration_destinations(registration_id,destination_id,destination_code,destination_name) VALUES(?,?,?,?)", registrationId,destination.id(),destination.code(),destination.label());
    }
    /** Pass terms are not privacy or a notification opt-in; capture time comes solely from the server clock. */
    void acknowledgeTerms(long registrationId) {
        RegistrationReadPort.ReadScope.requireTransaction();
        jdbc.update("INSERT INTO registration_consents(registration_id,purpose,granted,policy_version,captured_at) VALUES(?,'PASS_TERMS',TRUE,?,?)",
                registrationId,RegistrationFields.TERMS_VERSION,DatabaseTime.sql(clock.instant()));
    }
    String reference(long registrationId) {
        RegistrationReadPort.ReadScope.requireTransaction();
        return jdbc.queryForObject("SELECT public_reference FROM visitor_registrations WHERE id=?", String.class, registrationId);
    }

    /** Current active reference data is checked only for new submissions, not for old successful replays/history reads. */
    Category category(String code, String restriction) {
        var rows = jdbc.query("SELECT id,code,name FROM visitor_categories WHERE code=? AND active=TRUE FOR SHARE",
                (rs, n) -> new Category(rs.getLong("id"), rs.getString("code"), rs.getString("name")), code);
        if (rows.isEmpty() || !RegistrationFields.CATEGORIES.contains(rows.getFirst().code())
                || restriction != null && !restriction.equals(Long.toString(rows.getFirst().id()))) { throw RegistrationFields.invalid("categoryCode"); }
        return rows.getFirst();
    }
    Destination destination(String code, String field) {
        if (!RegistrationFields.selectableCode(code)) { throw RegistrationFields.invalid(field); }
        var rows = jdbc.query("SELECT id,code,name,destination_kind FROM destinations WHERE code=? AND active=TRUE FOR SHARE",
                (rs, n) -> new Destination(rs.getLong("id"), rs.getString("code"), rs.getString("name"), rs.getString("destination_kind")), code);
        if (rows.isEmpty() || !RegistrationFields.selectableCode(rows.getFirst().code())) { throw RegistrationFields.invalid(field); }
        return rows.getFirst();
    }
    /** Discover codes without locks, then lock stable numeric destination IDs and reject any catalogue replacement. */
    List<Destination> resolveDestinations(List<String> codes) {
        var catalogue = destinations();
        var selected = new ArrayList<Destination>();
        for (String code : codes) {
            var match = catalogue.stream().filter(value -> value.code().equals(code)).findFirst();
            if (match.isEmpty()) throw RegistrationFields.invalid("formData.destinationCodes");
            selected.add(match.get());
        }
        return selected.stream().sorted(java.util.Comparator.comparingLong(Destination::id)).map(value -> {
            var locked = destination(value.code(),"formData.destinationCodes");
            if (locked.id()!=value.id()) throw new ApiFailure(409,"VERSION_CONFLICT","Destination catalogue changed.");
            return locked;
        }).toList();
    }
    List<Category> categories(String restriction) {
        return jdbc.query("SELECT id,code,name FROM visitor_categories WHERE active=TRUE ORDER BY id",
                (rs, n) -> new Category(rs.getLong("id"), rs.getString("code"), rs.getString("name"))).stream()
                .filter(value -> RegistrationFields.CATEGORIES.contains(value.code()) && (restriction == null || restriction.equals(Long.toString(value.id())))).toList();
    }
    List<Destination> destinations() {
        return jdbc.query("SELECT id,code,name,destination_kind FROM destinations WHERE active=TRUE ORDER BY id",
                (rs, n) -> new Destination(rs.getLong("id"), rs.getString("code"), rs.getString("name"), rs.getString("destination_kind"))).stream()
                .filter(value -> RegistrationFields.selectableCode(value.code())).toList();
    }

    /** Internal non-locking discovery cannot authorize reads or distinguish a hidden object's state. */
    @Override public ReviewCoordinates discover(String registrationId) {
        var rows = jdbc.query("SELECT id FROM visitor_registrations WHERE id=? AND environment=?",
                (rs, n) -> new ReviewCoordinates(Long.toString(rs.getLong(1))), id(registrationId), environment);
        if (rows.isEmpty()) { throw notFound(); } return rows.getFirst();
    }

    /** Allows terminal states for the caller's second replay check; only recordDecision enforces SUBMITTED/version. */
    @Override public LockedRegistration lock(ReviewCoordinates coordinates) {
        RegistrationReadPort.ReadScope.requireTransaction();
        // Lock only the registration root; a joined FOR UPDATE would also lock destination rows out of order.
        var rows = jdbc.query("SELECT id,category_code,status,version,environment FROM visitor_registrations WHERE id=? AND environment=? FOR UPDATE",
                (rs, n) -> new LockedProjection(rs.getLong("id"), rs.getString("category_code"),
                        rs.getString("status"), rs.getLong("version"), rs.getString("environment")), id(coordinates.id()), environment);
        if (rows.isEmpty()) { throw notFound(); }
        var value = rows.getFirst();
        return LockedRegistration.capture(coordinates, value.category(), value.status(), value.version(), value.environment());
    }

    /** Exact receipt rejection occurs before ANY SQL; actor/time/source cannot be supplied in an HTTP decision. */
    @Override public SafeResult recordDecision(LockedRegistration receipt, long expectedVersion, String owner, Decision decision) {
        if (receipt == null) { throw new IllegalStateException("Lock the registration before recording a decision"); }
        receipt.consumeReceipt();
        var rows = jdbc.query(ROW + "WHERE r.id=?", this::row, id(receipt.coordinates().id()));
        if (rows.isEmpty()) { throw notFound(); }
        var value = rows.getFirst();
        // The caller already holds the complete prefix. These are current projections, not late reverse-order locks.
        var actors = jdbc.query("SELECT a.actor_id,u.role,u.active,u.password_change_required FROM auth_session_contexts a JOIN users u ON u.id=a.actor_id "
                        + "JOIN app_session_bindings b ON b.id=a.binding_id WHERE a.id=? AND a.state='ACTIVE' "
                        + "AND b.current_owner_context_id=a.id AND b.generation=a.generation AND b.invalidated_at IS NULL "
                        + "AND a.captured_security_epoch=u.security_epoch AND a.absolute_expires_at>? AND a.confirmed_idle_expires_at>?",
                (rs, n) -> new Actor(rs.getLong(1), rs.getString(2), rs.getBoolean(3), rs.getBoolean(4)), owner, DatabaseTime.sql(clock.instant()), DatabaseTime.sql(clock.instant()));
        if (actors.isEmpty() || !actors.getFirst().active()) { throw ApiFailure.unauthenticated(); }
        Actor actor = actors.getFirst();
        if (!actor.role().equals("COUNTER_STAFF")) { throw new ApiFailure(403, "ACCESS_DENIED", "Counter Staff access is required."); }
        // Account status is the single access switch; password setup and environment remain mandatory.
        if (actor.setupRequired() || !environment.equals(value.environment())) { throw notFound(); }
        if (!value.source().equals("SYNTHETIC") || !Set.of("development", "synthetic", "test").contains(value.environment())) { throw new ApiFailure(409, "INTEGRATION_DISABLED", "Only synthetic review is enabled."); }
        var change = RegistrationDecisions.apply(value.category(), value.status(), value.version(), expectedVersion, decision);
        boolean verify = change.status().equals("VERIFIED"), penjaga = value.category().equals("PENJAGA");
        String evidence = verify ? json.writeValueAsString(new ManualEvidence(change.methodCode(), change.basisCodes())) : null;
        int updated = jdbc.update("UPDATE visitor_registrations SET status=?,version=?,reviewer_id=?,reviewed_at=?,review_source=?,review_evidence=?,reject_reason=?,"
                        + "mrn_verified=?,ward_verified=? WHERE id=? AND status='SUBMITTED' AND version=?",
                change.status(), change.version(), actor.id(), DatabaseTime.sql(clock.instant()), change.source(), evidence, change.reasonCode(),
                penjaga ? verify : null, penjaga ? verify : null, value.id(), expectedVersion);
        if (updated != 1) { throw new ApiFailure(409, "VERSION_CONFLICT", "Registration changed. Refresh before reviewing."); }
        return new SafeResult(Long.toString(value.id()), value.reference(), change.status(), change.version());
    }

    /** Capture current staff authority in the same transaction as the masked read. */
    @Override public ReadScope captureReadScope(String owner) {
        ReadScope.requireTransaction();
        try { capabilities.lockOwners(List.of(owner), null); }
        catch (ApiFailure denied) { if (denied.status() == 410) { throw notFound(); } throw denied; }
        return ReadScope.capture();
    }

    /** Inactive destinations remain available as historical labels. */
    @Override public QueuePage readMaskedQueue(ReadScope scope, ReadQuery query) {
        if (scope == null) { throw new IllegalStateException("Capture the read scope before querying"); }
        scope.consume();
        var parameters = new ArrayList<Object>(List.of(environment));
        String conditions = "WHERE r.environment=?";
        if (query.category() != null) { conditions += " AND r.category_code=?"; parameters.add(query.category()); }
        if (query.status() != null) { conditions += " AND r.status=?"; parameters.add(query.status()); }
        String querySql = ROW + conditions;
        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM visitor_registrations r " + conditions, Long.class, parameters.toArray());
        parameters.add(query.pageSize()); parameters.add((long) query.page() * query.pageSize());
        var items = jdbc.query(querySql + " ORDER BY r.submitted_at DESC,r.id DESC LIMIT ? OFFSET ?", this::row, parameters.toArray())
                .stream().map(this::item).toList();
        return new QueuePage(items, total == null ? 0 : total, query.page(), query.pageSize(), TIME.format(clock.instant()));
    }
    @Override public Detail readMaskedDetail(ReadScope scope, String registrationId) {
        if (scope == null) { throw new IllegalStateException("Capture the read scope before querying"); }
        scope.consume();
        var rows = jdbc.query(SCOPED + " AND r.id=?", this::row, environment, id(registrationId));
        if (rows.isEmpty()) { throw notFound(); }
        var value = rows.getFirst(); var base = item(value); boolean penjaga = value.category().equals("PENJAGA");
        return new Detail(base.id(), base.publicReference(), base.categoryCode(), base.maskedVisitorName(), base.destinationLabel(),
                base.status(), base.version(), base.submittedAt(), RegistrationMasking.identification(text(value.form(), "identificationNumber")),
                RegistrationMasking.phone(text(value.form(), "phone")), penjaga ? RegistrationMasking.identification(text(value.form(), "mrn")) : null,
                penjaga ? allowed(value.mode(), Set.of("mock", "manual")) : null,
                penjaga ? allowed(value.feedback(), Set.of("NOT_CHECKED", "MATCH", "NO_MATCH", "TIMEOUT", "UNAVAILABLE")) : null,
                allowed(value.environment(), Set.of("development", "synthetic", "test")), allowed(value.source(), Set.of("SYNTHETIC")), metadata(value));
    }

    /** Exact staff scope is consumed before SQL; the caller audits this bounded reveal before response commit. */
    @Override public ReviewFields readReviewFields(ReadScope scope, String registrationId, long expectedVersion) {
        if (scope == null) throw new IllegalStateException("Capture the staff scope before revealing review fields");
        scope.consume();
        var rows = jdbc.query(SCOPED + " AND r.id=?", this::row,environment,id(registrationId));
        if (rows.isEmpty()) throw notFound();
        var value = rows.getFirst();
        if (value.version()!=expectedVersion) throw new ApiFailure(409,"VERSION_CONFLICT","Registration changed. Refresh before reviewing.");
        String schema = jdbc.queryForObject("SELECT field_schema_version FROM visitor_registrations WHERE id=?",String.class,value.id());
        var definitions = RegistrationFields.storedFields(value.category(), schema);
        if (definitions.isEmpty()) throw new IllegalStateException("Unsupported stored registration schema");
        var fields = new ArrayList<ReviewField>();
        for (var definition : definitions) {
            if (definition.name().equals("destinationCodes")) continue;
            String content = text(value.form(),definition.name());
            if (!content.isEmpty()) fields.add(new ReviewField(definition.name(),definition.label(),content));
        }
        // Only server-created patient snapshots join the Penjaga reveal; none appear in default queue/detail/CSV.
        if (!RegistrationFields.LEGACY_VERSION.equals(schema) && value.category().equals("PENJAGA")) {
            for (String name : List.of("patientName","bed","patientSource","patientResolvedAt")) {
                String content = text(value.form(),name);
                if (!content.isEmpty()) fields.add(new ReviewField(name,name,content));
            }
        }
        var locations = jdbc.query("SELECT rd.destination_code,rd.destination_name FROM registration_destinations rd JOIN destinations d ON d.id=rd.destination_id WHERE rd.registration_id=? ORDER BY d.id",
                (rs,n)->rs.getString(1)+" · "+RegistrationMasking.destination(rs.getString(2)),value.id());
        if (!locations.isEmpty()) fields.add(new ReviewField("destinations","Requested locations",String.join(", ",locations)));
        var terms = jdbc.query("SELECT policy_version,captured_at FROM registration_consents WHERE registration_id=? AND purpose='PASS_TERMS'",
                (rs,n)->new Consent(rs.getString(1),TIME.format(instant(rs,"captured_at"))),value.id());
        return new ReviewFields(registrationId,value.version(),schema,fields,terms.isEmpty()?null:terms.getFirst());
    }

    private QueueItem item(RootRow value) {
        return new QueueItem(Long.toString(value.id()), value.reference(), allowed(value.category(), RegistrationFields.CATEGORIES),
                RegistrationMasking.name(text(value.form(), "fullName")), RegistrationMasking.destination(value.destination()),
                allowed(value.status(), Set.of("SUBMITTED", "VERIFIED", "REJECTED", "CANCELLED")), RegistrationVersions.checked(value.version()), TIME.format(value.submitted()),
                RegistrationMasking.displayName(text(value.form(), "fullName")));
    }
    private ReviewMetadata metadata(RootRow value) {
        if (value.reviewer() == null) { return null; }
        boolean verify = value.status().equals("VERIFIED");
        List<String> bases = verify ? value.evidence().path("basisCodes").valueStream().map(JsonNode::asString).toList() : List.of();
        String method = verify ? value.evidence().path("methodCode").asString() : null;
        if (verify) { SyntheticReviewRules.verify(value.category().equals("PENJAGA"), true,
                value.category().equals("PENJAGA") ? true : null, value.category().equals("PENJAGA") ? true : null, new ManualEvidence(method, bases)); }
        String reason = verify ? null : allowed(value.reason(), Set.of("INFORMATION_INCOMPLETE", "IDENTITY_NOT_CONFIRMED", "MRN_WARD_NOT_CONFIRMED", "INFORMATION_NOT_CONFIRMED"));
        return new ReviewMetadata(Long.toString(value.reviewer()), TIME.format(value.reviewed()),
                allowed(value.reviewSource(), Set.of("SYNTHETIC_MANUAL", "LOCAL")), method, bases, reason);
    }
    private RootRow row(ResultSet rs, int n) throws SQLException {
        long reviewer = rs.getLong("reviewer_id"); Long actor = rs.wasNull() ? null : reviewer;
        String evidence = rs.getString("review_evidence");
        return new RootRow(rs.getLong("id"), rs.getString("public_reference"), rs.getString("category_code"),
                rs.getString("status"), rs.getLong("version"), rs.getString("environment"), rs.getString("data_origin"),
                rs.getString("destination_label"), json.readTree(rs.getString("form_data")), rs.getString("mrn_mode"), rs.getString("mrn_feedback"),
                instant(rs, "submitted_at"), actor, instant(rs, "reviewed_at"), rs.getString("review_source"),
                evidence == null ? null : json.readTree(evidence), rs.getString("reject_reason"));
    }
    private Instant instant(ResultSet rs, String field) throws SQLException { return DatabaseTime.instant(rs.getObject(field, LocalDateTime.class)); }
    /** Validate without spending M02's receipt; final consumption remains after parent/ack insertion in this exact transaction. */
    static void assertGrantReceipt(GrantAccess access) {
        ReadScope.requireTransaction();
        Object marker = access == null ? null : org.springframework.transaction.support.TransactionSynchronizationManager.getResource(access);
        if (!(marker instanceof org.springframework.transaction.support.TransactionSynchronization)
                || org.springframework.transaction.support.TransactionSynchronizationManager.getSynchronizations().stream().noneMatch(value -> value == marker)) {
            throw new IllegalStateException("Lock this grant in the current transaction before creating a registration");
        }
    }
    private String text(JsonNode form, String field) { return form.path(field).isString() ? form.path(field).asString() : ""; }
    private String allowed(String value, Set<String> options) { if (value == null || !options.contains(value)) { throw new IllegalStateException("Invalid internal registration projection"); } return value; }
    private long id(String value) {
        try { if (value == null || !value.matches("[1-9][0-9]{0,18}")) { throw new IllegalArgumentException(); } return Long.parseLong(value); }
        catch (RuntimeException failure) { throw notFound(); }
    }
    private ApiFailure notFound() { return new ApiFailure(404, "NOT_FOUND", "This registration is not available."); }
    /** Public metadata does not include form/contact data. */
    public record Category(long id, String code, String label) { }
    public record Destination(long id, String code, String label, String kind) { }
    private record Actor(long id, String role, boolean active, boolean setupRequired) { }
    private record LockedProjection(long id, String category, String status, long version, String environment) { }
    /** Internal persistence projection is never serialized or formatted as a diagnostic. */
    private record RootRow(long id, String reference, String category, String status, long version, String environment,
            String source, String destination, JsonNode form, String mode, String feedback, Instant submitted,
            Long reviewer, Instant reviewed, String reviewSource, JsonNode evidence, String reason) {
        @Override public String toString() { return "RootRow[REDACTED]"; }
    }
}
