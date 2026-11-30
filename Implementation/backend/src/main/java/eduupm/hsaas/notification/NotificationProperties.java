package eduupm.hsaas.notification;

import java.net.URI;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;
import eduupm.hsaas.config.FoundationProperties;

/** Secrets stay server-side; Tryout cannot send the actual HSAAS message and fails closed. */
@ConfigurationProperties("hsaas.whatsapp")
public record NotificationProperties(String accountType, String deliveryMode, String accountSid, String authToken,
        String from, String contentSid, String callbackBaseUrl, String returnLocation, boolean workerEnabled) {
    public static final String POLICY="whatsapp-pass-details-v1";
    public static final String TEMPLATE="combined-pass-details-v1";
    public static final String POLICY_TEXT="Pilihan: butiran pass dihantar ke nombor WhatsApp saya melalui Twilio. "
            +"Nama, kategori, rujukan pendaftaran, butiran pass dan lokasi akan dikongsi dengan WhatsApp/Twilio. "
            +"Saya boleh mendaftar tanpa bersetuju dan meminta kakitangan menghentikan mesej yang belum dihantar. "
            +"Mesej yang telah diserahkan kepada penyedia tidak boleh ditarik balik.";
    public boolean enabled(FoundationProperties foundation) { return "twilio".equals(foundation.notificationMode()); }
    public boolean ready(FoundationProperties foundation) { return enabled(foundation) && !"tryout".equals(accountType); }
    public String capability(FoundationProperties foundation) {
        return !enabled(foundation)?"NOT_ENABLED":ready(foundation)?"AVAILABLE":"TRYOUT_RESTRICTED";
    }
    /** Validate only explicitly enabled configuration; no secret or raw value enters diagnostics. */
    public void validate(FoundationProperties foundation) {
        if(!enabled(foundation)) return;
        if(!Set.of("synthetic","test").contains(foundation.environment())
                || !Set.of("tryout","sandbox-api","approved-template").contains(accountType)) invalid();
        if("tryout".equals(accountType)) { if(workerEnabled) invalid(); return; }
        if(accountSid==null || !accountSid.matches("AC[0-9a-fA-F]{32}") || authToken==null || authToken.isBlank()
                || from==null || !from.matches("whatsapp:\\+[1-9][0-9]{7,14}")
                || returnLocation==null || returnLocation.isBlank() || returnLocation.length()>120
                || returnLocation.chars().anyMatch(Character::isISOControl)) invalid();
        if("sandbox-api".equals(accountType) && !"session".equals(deliveryMode)) invalid();
        if("approved-template".equals(accountType) && (!"template".equals(deliveryMode)
                || contentSid==null || !contentSid.matches("HX[0-9a-fA-F]{32}"))) invalid();
        // Empty callback deliberately permits local-only testing, whose delivery remains unverified.
        if(callbackBaseUrl!=null && !callbackBaseUrl.isBlank()) {
            try {
                var uri=URI.create(callbackBaseUrl);
                if(!"https".equals(uri.getScheme()) || uri.getHost()==null || uri.getUserInfo()!=null
                        || uri.getQuery()!=null || uri.getFragment()!=null || (uri.getPath()!=null && !uri.getPath().isEmpty()) || callbackBaseUrl.endsWith("/")) invalid();
            } catch(IllegalArgumentException failure) { invalid(); }
        }
    }
    private static void invalid() { throw new IllegalStateException("Invalid WhatsApp configuration; consult MANUAL_WHATSAPP.md"); }
    @Override public String toString() { return "NotificationProperties[REDACTED]"; }
}
