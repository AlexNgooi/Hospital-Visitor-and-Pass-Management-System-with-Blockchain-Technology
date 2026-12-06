package eduupm.hsaas.administration;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;

/** Administrator-scoped local audit reads include explicitly audited name-only detail access. */
@RestController
public class AuditReadController {
    private final AuditReadService service;
    public AuditReadController(AuditReadService service){this.service=service;}
    @GetMapping("/api/admin/audit-events") public AuditReadService.Page events(@RequestParam MultiValueMap<String,String> parameters,HttpServletRequest request,HttpServletResponse response){return service.read(AdminAccess.proof(request,response),parameters);}
    /** Explicit selection can reveal only an audited visitor name, never registration identity/contact/patient fields. */
    @PostMapping("/api/admin/audit-events/{id}/details") public AuditReadService.Detail detail(@PathVariable String id,@RequestBody String body,HttpServletRequest request,HttpServletResponse response){
        if(!body.matches("\\s*\\{\\s*}\\s*"))throw AdminInputs.invalid();
        return service.detail(AdminAccess.proof(request,response),id);
    }
}
