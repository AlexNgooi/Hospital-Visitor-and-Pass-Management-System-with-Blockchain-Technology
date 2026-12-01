import { createServer, request as forward } from 'node:http';

/** Operator-started loopback gateway: a tunnel may reach only the two signed Twilio POST routes. */
if (process.argv.length !== 3 || process.argv[2] !== '--serve') {
  console.error('User-run only: node Implementation/scripts/whatsapp-webhook-gateway.mjs --serve');
  process.exitCode = 1;
} else {
  const callback = /^\/api\/integrations\/whatsapp\/(?:inbound|status\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
  const reply = (response, status) => {
    if (response.destroyed || response.writableEnded) return;
    if (!response.headersSent) response.writeHead(status, { 'Cache-Control': 'no-store', Connection: 'close' });
    response.end();
  };
  const server = createServer((incoming, outgoing) => {
    // Compare the raw target: queries, encoded separators, extra segments and redirects are never admitted.
    if (incoming.method !== 'POST' || !callback.test(incoming.url ?? '')) return reply(outgoing, 404);
    const count = name => incoming.rawHeaders.filter((value, index) => index % 2 === 0 && value.toLowerCase() === name).length;
    if (count('content-type') !== 1 || count('x-twilio-signature') !== 1
        || !/^application\/x-www-form-urlencoded(?:\s*;\s*charset=utf-8)?$/i.test(incoming.headers['content-type'] ?? ''))
      return reply(outgoing, 400);
    const chunks = [];
    let size = 0, rejected = false;
    incoming.on('data', chunk => {
      if (rejected) return;
      size += chunk.length;
      if (size > 65536) { rejected = true; chunks.length = 0; reply(outgoing, 413); }
      else if (!rejected) chunks.push(chunk);
    });
    incoming.on('error', () => reply(outgoing, 400));
    incoming.on('end', () => {
      if (rejected || outgoing.destroyed || outgoing.writableEnded) return;
      // Keep the exact form bytes/signature; never forward cookies, Authorization, Host or proxy headers.
      const body = Buffer.concat(chunks);
      const upstream = forward({ host: '127.0.0.1', port: 18407, method: 'POST', path: incoming.url,
        headers: { 'Content-Type': incoming.headers['content-type'], 'X-Twilio-Signature': incoming.headers['x-twilio-signature'],
          'Content-Length': body.length }, timeout: 15000 }, response => {
        // The signed handlers return empty acknowledgements. Discard any backend body/headers to avoid leakage.
        response.resume();
        response.on('end', () => reply(outgoing, response.statusCode >= 300 && response.statusCode < 400 ? 502 : response.statusCode ?? 502));
        response.on('error', () => reply(outgoing, 502));
      });
      upstream.on('timeout', () => upstream.destroy());
      upstream.on('error', () => reply(outgoing, 502));
      outgoing.on('close', () => upstream.destroy());
      upstream.end(body);
    });
  });
  server.maxConnections = 50;
  server.headersTimeout = 10000;
  server.requestTimeout = 20000;
  server.on('clientError', (_error, socket) => socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'));
  server.on('error', () => { console.error('Webhook gateway unavailable. Check loopback port 15419.'); process.exitCode = 1; });
  server.listen(15419, '127.0.0.1', () => console.log('Webhook gateway listening on 127.0.0.1:15419. No tunnel started. Ctrl+C stops it.'));
}
