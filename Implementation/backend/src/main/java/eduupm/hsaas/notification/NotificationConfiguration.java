package eduupm.hsaas.notification;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;
import eduupm.hsaas.config.FoundationProperties;

/** Configuration is inert until explicit server mode and local worker opt-in are both supplied. */
@Configuration(proxyBeanMethods=false)
@EnableConfigurationProperties(NotificationProperties.class)
@EnableScheduling
public class NotificationConfiguration {
    @Bean public NotificationPropertiesValidation notificationValidation(NotificationProperties properties, FoundationProperties foundation) {
        properties.validate(foundation); return new NotificationPropertiesValidation();
    }
    public static final class NotificationPropertiesValidation { }
}
