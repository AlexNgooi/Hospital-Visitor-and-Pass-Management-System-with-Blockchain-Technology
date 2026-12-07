package eduupm.hsaas.auth;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;
import org.springframework.web.context.WebApplicationContext;

/** Explicit offline-only initializer; normal Web startup never reads or creates credentials. */
@Component
@ConditionalOnProperty(name="hsaas.bootstrap.enabled",havingValue="true")
public class BootstrapCommand implements ApplicationRunner {
    private final BootstrapService service;
    private final ApplicationContext context;
    private final TemporaryPasswords temporary;
    public BootstrapCommand(BootstrapService service,ApplicationContext context,TemporaryPasswords temporary) { this.service=service; this.context=context; this.temporary=temporary; }
    /** Requires a real console and displays a generated setup-only password once after commit. */
    @Override public void run(ApplicationArguments arguments) {
        var console=System.console();
        if(context instanceof WebApplicationContext || console==null) { throw new IllegalStateException("Bootstrap requires an offline interactive console"); }
        String login=console.readLine("Staff account: ");
        if(login==null) { throw new IllegalStateException("Bootstrap input cancelled"); }
        var issued=temporary.issue(); service.initializeTemporary(login,issued);
        console.printf("Initial administrator created.%nTemporary password (shown once): %s%nExpires at: %s%n",issued.secret(),issued.expiresAt());
        // This one-shot command releases pools and scheduled maintenance instead of becoming a daemon.
        ((ConfigurableApplicationContext)context).close();
    }
}
