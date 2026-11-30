import { SuiGrpcClient } from '@mysten/sui/grpc';

/** Operator-invoked public deployment inspection performs reads only, without database or wallet access. */
async function inspect() {
  const registry = process.env.SUI_REGISTRY_ID;
  if (!registry || !/^0x[0-9a-f]{64}$/.test(registry)) throw new Error();
  const client = new SuiGrpcClient({ network: 'testnet', baseUrl: 'https://fullnode.testnet.sui.io:443' });
  const chain = await client.getChainIdentifier({ signal: AbortSignal.timeout(10000) });
  const { object } = await client.getObject({ objectId: registry, include: { json: true }, signal: AbortSignal.timeout(10000) });
  console.log(JSON.stringify({ network: 'testnet', chainIdentifier: chain.chainIdentifier, registryId: object.objectId,
    type: object.type, publisher: object.json?.publisher, schema: object.json?.schema }, null, 2));
}
inspect().catch(() => { console.error('Deployment inspection failed. Check the explicit Testnet registry and connection.'); process.exitCode = 1; });
