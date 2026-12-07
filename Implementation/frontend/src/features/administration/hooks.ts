import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { apiClient } from "../../lib/api-client";
import { ClientError, safeError } from "../../lib/errors";

/** Protected reads abort on unmount/filter change; failed polling keeps the last successful result visibly stale. */
export function useRemote<T>(path: string, schema: z.ZodType<T>, poll = 0, backgroundPolling = false) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(true);
  const [received, setReceived] = useState(0);
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(Date.now);
  const previousPath = useRef(path);
  useEffect(() => {
    if (previousPath.current !== path) { setData(null); setError(null); setReceived(0); previousPath.current = path; }
    let alive = true, inFlight = false, unauthorized = false;
    const controller = new AbortController();
    async function load(background = false) {
      // Proof status reads stay quiet and pause in hidden tabs; commands remain explicit and never poll.
      if (inFlight || unauthorized || background && backgroundPolling && document.hidden) return;
      inFlight = true;
      if (!background || !backgroundPolling) setBusy(true);
      try { const value = await apiClient.get(path, schema, { authRequired: true, signal: controller.signal }); if (alive) { setData(value); setError(null); setReceived(Date.now()); } }
      catch (failure) { if (alive && !controller.signal.aborted) { setError(failure); if (failure instanceof ClientError && (failure.status === 401 || failure.status === 403)) { setData(null); unauthorized = true; } } }
      finally { inFlight = false; if (alive && (!background || !backgroundPolling)) setBusy(false); }
    }
    void load();
    const interval = poll ? window.setInterval(() => { void load(true); }, poll) : undefined;
    const tick = poll ? window.setInterval(() => setNow(Date.now()), 1000) : undefined;
    const resume = () => { if (!document.hidden) void load(true); };
    if (poll && backgroundPolling) document.addEventListener('visibilitychange', resume);
    return () => { alive = false; controller.abort(); window.clearInterval(interval); window.clearInterval(tick); document.removeEventListener('visibilitychange', resume); };
  }, [path, schema, poll, backgroundPolling, revision]);
  return { data, error, busy, stale: Boolean(error) || Boolean(poll && received && now - received > 10000), reload: () => setRevision((value) => value + 1) };
}

/** Network-uncertain commands never retry automatically; a deliberate refresh lets an administrator inspect the committed version. */
export function useSave(reload: () => void) {
  const [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const lock = useRef(false);
  const [tone, setTone] = useState<"success" | "error">("success");
  async function run(action: () => Promise<unknown>, done?: () => void) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMessage("");
    try { await action(); setTone("success"); setMessage("Saved. Refreshing current data."); done?.(); reload(); }
    catch (error) { setTone("error"); setMessage(error instanceof ClientError && error.code === "LAST_ADMIN_REQUIRED" ? "Keep at least one active administrator." : error instanceof ClientError && error.code === "LOGIN_UNAVAILABLE" ? "That login is already in use. Refresh the account list." : error instanceof ClientError && error.kind !== "api" ? `${safeError(error)} Outcome unknown. Inspect refreshed data before submitting another change.` : safeError(error)); reload(); }
    finally { lock.current = false; setBusy(false); }
  }
  return { busy, message, tone, run };
}
