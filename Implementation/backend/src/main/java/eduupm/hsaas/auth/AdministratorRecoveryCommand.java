package eduupm.hsaas.auth;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;
import org.springframework.web.context.WebApplicationContext;

/** Local console recovery has no HTTP route and is never enabled by normal startup. */
@Component
@ConditionalOnProperty(name="hsaas.recovery.enabled",havingValue="true")
public class AdministratorRecoveryCommand implements ApplicationRunner {
    private final PasswordSetupService service;
    private final ConfigurableApplicationContext context;
    public AdministratorRecoveryCommand(PasswordSetupService service,ConfigurableApplicationContext context) { this.service=service;this.context=context; }
    @Override public void run(ApplicationArguments arguments) {
        var console=System.console();
        if(context instanceof WebApplicationContext || console==null) throw new IllegalStateException("Recovery requires an offline interactive console");
        try {
            String login=console.readLine("Sole administrator account: ");
            if(login==null) throw new IllegalStateException("Recovery cancelled");
            String canonical=LoginNames.canonical(login);
            String confirmation=console.readLine("Type RESET %s to replace this password and revoke all sessions: ",canonical);
            if(!("RESET "+canonical).equals(confirmation)) throw new IllegalStateException("Recovery cancelled");
            var handover=service.recoverSingleAdministrator(canonical);
            console.printf("Temporary password (shown once): %s%nExpires at: %s%n",handover.temporaryPassword(),handover.expiresAt());
        } finally { context.close(); }
    }
}
