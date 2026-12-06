package eduupm.hsaas.registration;

import java.util.List;
import java.util.Map;
import java.time.Instant;
import eduupm.hsaas.auth.AccountChanges.Proof;

/** Root-owned, name-only admin projection; callers audit explicit views/exports before returning personal data. */
public interface RegistrationReportingPort {
    Map<String, String> reportNames(Proof proof, String environment, List<String> registrationIds);
    /** Structural registration context never reads form JSON; names still require an explicit audited view. */
    default Map<String, AuditReference> auditReferences(Proof proof,String environment,List<String> registrationIds) { return Map.of(); }
    record AuditReference(String id,String reference,String category,String status,Instant submittedAt,Instant reviewedAt,
            String reviewedBy,String rejectionReason,List<String> destinations) { }
}
