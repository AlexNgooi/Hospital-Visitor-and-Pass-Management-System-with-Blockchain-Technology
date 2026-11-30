package eduupm.hsaas.notification;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;
import eduupm.hsaas.administration.AdminAccess;
import eduupm.hsaas.common.ApiFailure;

/** Both roles use current server session proofs; browser writes retain the existing CSRF boundary. */
@RestController
@ConditionalOnProperty(name="hsaas.registration.enabled",havingValue="true")
public class NotificationController {
    private final NotificationService service;
    public NotificationController(NotificationService service) { this.service=service; }
    @GetMapping({"/api/admin/notifications","/api/staff/notifications"})
    public NotificationService.Page list(@RequestParam(defaultValue="0") String page,HttpServletRequest request,HttpServletResponse response) {
        if(!page.matches("0|[1-9][0-9]{0,3}")) throw new ApiFailure(400,"VALIDATION_FAILED","Invalid page.");
        return service.list(AdminAccess.proof(request,response),Integer.parseInt(page));
    }
    @PostMapping(value={"/api/admin/notifications/{id}/reconcile","/api/staff/notifications/{id}/reconcile"},consumes="application/json")
    public Done reconcile(@PathVariable String id,@RequestBody Reconcile body,HttpServletRequest request,HttpServletResponse response) {
        if(body.expectedVersion()==null || body.expectedVersion()<0 || body.expectedVersion()>9007199254740991L)
            throw new ApiFailure(400,"VALIDATION_FAILED","Refresh notification status.");
        service.reconcile(AdminAccess.proof(request,response),id,body.expectedVersion()); return new Done(true);
    }
    @PostMapping(value={"/api/admin/notifications/consents/{registration}/revoke","/api/staff/notifications/consents/{registration}/revoke"},consumes="application/json")
    public Done revoke(@PathVariable String registration,@RequestBody Revoke body,HttpServletRequest request,HttpServletResponse response) {
        if(!registration.matches("[1-9][0-9]{0,17}") || !Boolean.TRUE.equals(body.confirmed())) throw new ApiFailure(400,"VALIDATION_FAILED","Confirm the stop request.");
        service.revoke(AdminAccess.proof(request,response),Long.parseLong(registration)); return new Done(true);
    }
    public record Reconcile(Long expectedVersion) { }
    public record Revoke(Boolean confirmed) { }
    public record Done(boolean recorded) { }
}
