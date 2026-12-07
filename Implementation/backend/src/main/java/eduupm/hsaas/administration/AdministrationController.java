package eduupm.hsaas.administration;

import java.util.List;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.*;
import eduupm.hsaas.administration.AdministrationService.*;

/** Administrator-only JSON adapters keep CSRF/session protection and never bind an actor or authority from the client. */
@RestController
@RequestMapping("/api/admin")
public class AdministrationController {
    private final AdministrationService service;
    public AdministrationController(AdministrationService service){this.service=service;}
    @GetMapping("/users") public List<UserView> users(HttpServletRequest request,HttpServletResponse response){return service.users(AdminAccess.proof(request,response));}
    @PostMapping("/users") public eduupm.hsaas.auth.TemporaryPasswords.Handover create(@RequestBody CreateUser input,HttpServletRequest request,HttpServletResponse response){return service.create(AdminAccess.proof(request,response),input);}
    @PatchMapping("/users/{id}") public Map<String,Boolean> update(@PathVariable String id,@RequestBody UserChange input,HttpServletRequest request,HttpServletResponse response){service.update(AdminAccess.proof(request,response),id,input);return Map.of("saved",true);}
    @GetMapping("/{kind:categories|destinations}") public List<Reference> references(@PathVariable String kind,HttpServletRequest request,HttpServletResponse response){return service.references(AdminAccess.proof(request,response),kind);}
    @PostMapping("/destinations") public Map<String,Boolean> createReference(@RequestBody ReferenceCreate input,HttpServletRequest request,HttpServletResponse response){service.createReference(AdminAccess.proof(request,response),input);return Map.of("saved",true);}
    @PatchMapping("/categories/{id}") public Map<String,Boolean> reference(@PathVariable String id,@RequestBody ReferenceChange input,HttpServletRequest request,HttpServletResponse response){service.reference(AdminAccess.proof(request,response),"categories",id,input);return Map.of("saved",true);}
    /** Destination action descriptions are derived by the service, never supplied as a client reason. */
    @PatchMapping("/destinations/{id}") public Map<String,Boolean> destination(@PathVariable String id,@RequestBody DestinationChange input,HttpServletRequest request,HttpServletResponse response){service.destination(AdminAccess.proof(request,response),id,input);return Map.of("saved",true);}
    @GetMapping("/settings") public List<Setting> settings(HttpServletRequest request,HttpServletResponse response){return service.settings(AdminAccess.proof(request,response));}
    /** Parse the explicit nullable choice before mutation; omission must never silently remove future deadlines. */
    @PatchMapping("/settings/{id}") public Map<String,Boolean> setting(@PathVariable String id,@RequestBody String input,HttpServletRequest request,HttpServletResponse response){service.setting(AdminAccess.proof(request,response),id,input);return Map.of("saved",true);}
}
