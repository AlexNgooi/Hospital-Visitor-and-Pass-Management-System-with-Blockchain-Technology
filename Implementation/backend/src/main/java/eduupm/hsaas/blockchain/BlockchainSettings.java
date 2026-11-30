package eduupm.hsaas.blockchain;

import eduupm.hsaas.config.FoundationProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Enabling capture requires an explicit immutable Testnet deployment binding, never wallet secrets. */
@Component
public class BlockchainSettings {
    public final boolean enabled;
    public final String chain, packageId, registry;
    public BlockchainSettings(FoundationProperties properties,
            @Value("${SUI_CHAIN_IDENTIFIER:}") String chain,
            @Value("${SUI_PACKAGE_ID:}") String packageId,
            @Value("${SUI_REGISTRY_ID:}") String registry) {
        enabled="testnet".equals(properties.blockchainMode());
        this.chain=chain; this.packageId=packageId; this.registry=registry;
        if(enabled && (!chain.matches("[1-9A-HJ-NP-Za-km-z]{32,44}") || !packageId.matches("0x[0-9a-f]{64}") || !registry.matches("0x[0-9a-f]{64}")))
            throw new IllegalStateException("Testnet capture requires explicit chain/package/registry identifiers");
    }
}
