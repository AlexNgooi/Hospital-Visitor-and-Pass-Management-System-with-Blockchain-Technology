package eduupm.hsaas.notification;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** Single-attempt HTTP transport: timeouts, malformed replies and server errors are submission-unknown. */
@Component
public final class TwilioAdapter {
    private final NotificationProperties properties;
    private final JsonMapper json;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NEVER).build();
    public TwilioAdapter(NotificationProperties properties, JsonMapper json) { this.properties=properties; this.json=json; }
    public Result submit(String recipient, String body, Map<String,String> variables, String callback) {
        outsideTransaction();
        var form=new LinkedHashMap<String,String>();
        form.put("To","whatsapp:"+recipient); form.put("From",properties.from());
        if(properties.trialDemo()) {
            // The new free Tryout API permits ContentSid but no Body or ContentVariables, even for empty variables.
            if(!properties.allowsRecipient(recipient)) return new Result(null,"FAILED","TRIAL_RECIPIENT_MISMATCH");
            form.put("ContentSid",properties.contentSid());
        } else if("template".equals(properties.deliveryMode())) {
            form.put("ContentSid",properties.contentSid()); form.put("ContentVariables",json.writeValueAsString(variables));
        } else form.put("Body",body);
        if(callback!=null) form.put("StatusCallback",callback);
        var encoded=form.entrySet().stream().map(entry->encode(entry.getKey())+"="+encode(entry.getValue()))
                .collect(java.util.stream.Collectors.joining("&"));
        var request=base(".json").header("Content-Type","application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(encoded)).build();
        return call(request,true);
    }
    /** Explicit reconciliation reads an already-bound SID only; it never creates another message. */
    public Result inspect(String sid) {
        outsideTransaction();
        if(sid==null || !sid.matches("SM[0-9a-fA-F]{32}")) return new Result(null,null,"SID_UNAVAILABLE");
        return call(base("/"+sid+".json").GET().build(),false);
    }
    /** Verify the provider's creation time: delayed/replayed webhook arrival must not extend a service window. */
    public java.time.Instant inboundTime(String sid,String from,String to) {
        outsideTransaction();
        try {
            var response=http.send(base("/"+sid+".json").GET().build(),HttpResponse.BodyHandlers.ofInputStream());
            String body;
            try(var stream=response.body()) { body=new String(stream.readNBytes(65537),StandardCharsets.UTF_8); }
            if(response.statusCode()!=200 || body.length()>65536) return null;
            var node=json.readTree(body);
            if(!sid.equals(node.path("sid").asString()) || !properties.accountSid().equals(node.path("account_sid").asString())
                    || !"inbound".equals(node.path("direction").asString()) || !from.equals(node.path("from").asString())
                    || !to.equals(node.path("to").asString())) return null;
            return java.time.ZonedDateTime.parse(node.path("date_created").asString(),java.time.format.DateTimeFormatter.RFC_1123_DATE_TIME).toInstant();
        } catch(InterruptedException failure) { Thread.currentThread().interrupt(); return null; }
        catch(Exception failure) { return null; }
    }
    private HttpRequest.Builder base(String suffix) {
        String authorization=Base64.getEncoder().encodeToString((properties.accountSid()+":"+properties.authToken()).getBytes(StandardCharsets.UTF_8));
        return HttpRequest.newBuilder(URI.create("https://api.twilio.com/2010-04-01/Accounts/"+properties.accountSid()+"/Messages"+suffix))
                .timeout(Duration.ofSeconds(10)).header("Authorization","Basic "+authorization).header("Accept","application/json");
    }
    private Result call(HttpRequest request, boolean submitting) {
        try {
            // Bound response data in memory; neither provider bodies nor exceptions enter application diagnostics.
            var response=http.send(request,HttpResponse.BodyHandlers.ofInputStream());
            String body;
            try(var stream=response.body()) { body=new String(stream.readNBytes(65537),StandardCharsets.UTF_8); }
            if(body.length()>65536) return new Result(null,null,"PROVIDER_RESPONSE_INVALID");
            if(response.statusCode()>=400 && response.statusCode()<500 && response.statusCode()!=408) {
                // Keep only the finite numeric error code so account/template restrictions can be diagnosed without bodies.
                String error="PROVIDER_HTTP_"+response.statusCode();
                try { int code=json.readTree(body).path("code").asInt(0); if(code>=100 && code<=99999999) error="TWILIO_"+code; }
                catch(Exception ignored) { /* Invalid error JSON retains the sanitized HTTP status. */ }
                return new Result(null,submitting?"FAILED":null,error);
            }
            if(response.statusCode()<200 || response.statusCode()>=300) return new Result(null,null,"PROVIDER_UNCERTAIN");
            var node=json.readTree(body); String sid=node.path("sid").asString("");
            if(!sid.matches("SM[0-9a-fA-F]{32}") || !properties.accountSid().equals(node.path("account_sid").asString()))
                return new Result(null,null,"PROVIDER_RESPONSE_INVALID");
            String status=NotificationStatus.provider(node.path("status").asString());
            int code=node.path("error_code").asInt(0);
            return new Result(sid,status,code>=100 && code<=99999999?"TWILIO_"+code:status==null?"PROVIDER_STATUS_UNKNOWN":null);
        } catch(InterruptedException failure) {
            Thread.currentThread().interrupt(); return new Result(null,null,"PROVIDER_INTERRUPTED");
        } catch(Exception failure) { return new Result(null,null,"PROVIDER_UNCERTAIN"); }
    }
    private static String encode(String value) { return URLEncoder.encode(value,StandardCharsets.UTF_8); }
    private static void outsideTransaction() {
        if(TransactionSynchronizationManager.isActualTransactionActive()) throw new IllegalStateException("Provider calls must run outside database transactions");
    }
    public record Result(String sid, String status, String error) { }
}
