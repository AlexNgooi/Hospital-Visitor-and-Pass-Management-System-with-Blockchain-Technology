package eduupm.hsaas.notification;

/** Delivery evidence is monotonic; late queued/sent/failure callbacks cannot erase delivery proof. */
public final class NotificationStatus {
    private NotificationStatus() { }
    public static String provider(String value) {
        if(value==null) return null;
        return switch(value) {
            case "accepted","queued","sending","scheduled" -> "ACCEPTED";
            case "sent" -> "SENT";
            case "delivered","read" -> "DELIVERED";
            case "failed","undelivered","canceled" -> "FAILED";
            default -> null;
        };
    }
    public static String merge(String current, String incoming) {
        if(incoming==null || "CANCELLED".equals(current) || "DELIVERED".equals(current)) return current;
        if("DELIVERED".equals(incoming)) return incoming;
        if("FAILED".equals(current)) return current;
        if("FAILED".equals(incoming)) return incoming;
        if("SENT".equals(current)) return current;
        return incoming;
    }
}
