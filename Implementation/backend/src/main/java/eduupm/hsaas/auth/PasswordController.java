package eduupm.hsaas.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.*;
import eduupm.hsaas.administration.AdminAccess;
import eduupm.hsaas.administration.AdminInputs;
import org.springframework.security.core.context.SecurityContextHolder;

/** Browser writes retain CSRF, no-store responses and server-derived identity proofs. */
@RestController
public class PasswordController {
    private final PasswordSetupService service;
    public PasswordController(PasswordSetupService service) { this.service=service; }
    @PostMapping("/api/admin/users/{id}/password/reset")
    public TemporaryPasswords.Handover reset(@PathVariable String id,@RequestBody PasswordSetupService.Reset input,
            HttpServletRequest request,HttpServletResponse response) {
        var proof=AdminAccess.proof(request,response);
        if(input==null) throw AdminInputs.invalid();
        return service.reset(proof,AdminInputs.id(id),AdminInputs.version(input.version()),input,request.getRemoteAddr());
    }
    /** The committed epoch barrier ends all sessions even if framework deletion or response delivery fails. */
    @PostMapping("/api/auth/password/setup")
    public void complete(@RequestBody PasswordSetupService.Setup input,HttpServletRequest request,HttpServletResponse response) {
        service.complete(AdminAccess.proof(request,response),input);
        request.getSession(false).invalidate(); SecurityContextHolder.clearContext(); response.setStatus(204);
    }
}
