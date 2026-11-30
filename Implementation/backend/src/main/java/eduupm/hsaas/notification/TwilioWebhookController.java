package eduupm.hsaas.notification;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
import com.twilio.security.RequestValidator;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;
import eduupm.hsaas.common.ApiFailure;
import eduupm.hsaas.config.FoundationProperties;

/** Only exact signed form callbacks bypass browser CSRF; no raw receipt or inbound content is retained. */
@RestController
@ConditionalOnProperty(name="hsaas.registration.enabled",havingValue="true")
public class TwilioWebhookController {
    private final NotificationProperties properties;
    private final FoundationProperties foundation;
    private final NotificationService service;
    public TwilioWebhookController(NotificationProperties properties,FoundationProperties foundation,NotificationService service) {
        this.properties=properties; this.foundation=foundation; this.service=service;
    }
    @PostMapping(value="/api/integrations/whatsapp/status/{id}/{token}",consumes="application/x-www-form-urlencoded")
    public void status(@PathVariable String id,@PathVariable String token,@RequestBody String raw,HttpServletRequest request,HttpServletResponse response) {
        var parameters=verified(raw,request,response);
        if(!id.matches("[0-9a-f-]{36}") || !token.matches("[0-9a-f-]{36}")) denied();
        service.receipt(id,token,parameters); response.setStatus(204);
    }
    @PostMapping(value="/api/integrations/whatsapp/inbound",consumes="application/x-www-form-urlencoded")
    public void inbound(@RequestBody String raw,HttpServletRequest request,HttpServletResponse response) {
        service.inbound(verified(raw,request,response));
        // An empty response acknowledges receipt without sending a WhatsApp auto-reply.
        response.setStatus(204);
    }
    private Map<String,String> verified(String raw,HttpServletRequest request,HttpServletResponse response) {
        response.setHeader("Cache-Control","no-store"); response.setHeader("Referrer-Policy","no-referrer");
        if(!properties.ready(foundation) || properties.callbackBaseUrl()==null || properties.callbackBaseUrl().isBlank())
            throw new ApiFailure(409,"INTEGRATION_DISABLED","Webhook is not enabled.");
        String signature=request.getHeader("X-Twilio-Signature");
        if(raw==null || raw.length()>32768 || request.getQueryString()!=null || signature==null || signature.length()>128) denied();
        var parameters=new TreeMap<String,String>();
        try {
            for(String field:raw.split("&",-1)) {
                int equals=field.indexOf('='); if(equals<1) denied();
                String name=URLDecoder.decode(field.substring(0,equals),StandardCharsets.UTF_8),value=URLDecoder.decode(field.substring(equals+1),StandardCharsets.UTF_8);
                if(name.length()>128 || value.length()>16384 || parameters.size()>=100 || parameters.putIfAbsent(name,value)!=null) denied();
            }
        } catch(IllegalArgumentException failure) { denied(); }
        // Use the configured external URL verbatim, never Host or untrusted forwarded headers.
        if(!new RequestValidator(properties.authToken()).validate(properties.callbackBaseUrl()+request.getServletPath(),parameters,signature)
                || !Objects.equals(properties.accountSid(),parameters.get("AccountSid"))) denied();
        return parameters;
    }
    private static void denied() { throw new ApiFailure(403,"WEBHOOK_INVALID","Webhook is not permitted."); }
}
