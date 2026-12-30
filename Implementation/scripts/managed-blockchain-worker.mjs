/** One owned worker restarts with bounded backoff; its availability never blocks an application command. */
export class ManagedBlockchainWorker {
  constructor(spawnWorker, report) {
    this.spawnWorker = spawnWorker;
    this.report = report;
    this.stopped = false;
    this.failures = 0;
  }
  start() {
    if (this.stopped || this.child) return;
    let child;
    try { child = this.spawnWorker(); }
    catch { this.retry(); return; }
    this.child = child;
    let ready = false;
    const deadline = setTimeout(() => {
      this.report('Blockchain worker startup timed out; restarting. Business operations remain available.');
      child.kill();
    }, 20000);
    child.on('message', message => {
      if (message?.type !== 'worker-ready' || this.stopped || ready) return;
      ready = true;
      clearTimeout(deadline);
      // Reset backoff only after sustained uptime, not a rapid ready/crash cycle.
      this.stableTimer = setTimeout(() => { this.failures = 0; }, 60000);
      this.report(message.active ? 'Pass token worker connected.' : 'Pass token worker connected in local-only mode.');
    });
    child.once('close', () => {
      clearTimeout(deadline);
      clearTimeout(this.stableTimer);
      this.child = undefined;
      if (this.stopped) return;
      this.retry();
    });
  }
  retry() {
    if (this.stopped) return;
    const delay = Math.min(60000, 5000 * 2 ** Math.min(this.failures++, 4));
    this.report(`Blockchain worker unavailable; retrying in ${delay / 1000}s. Business operations remain available. See blockchain-worker.log.`);
    this.retryTimer = setTimeout(() => this.start(), delay);
  }
  /** IPC asks the worker to finish its current durable job before a bounded forced stop. */
  async stop() {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    clearTimeout(this.stableTimer);
    const child = this.child;
    if (!child) return;
    const closed = new Promise(accept => child.once('close', accept));
    if (child.connected) child.send({ type: 'worker-stop' }, () => {});
    else child.kill();
    const force = setTimeout(() => child.kill(), 15000);
    let timeout;
    try {
      await Promise.race([closed, new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Worker did not stop')), 20000); })]);
    } finally { clearTimeout(force); clearTimeout(timeout); }
  }
}
