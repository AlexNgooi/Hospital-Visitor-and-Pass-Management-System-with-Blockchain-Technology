import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "../../lib/api-client";
import { auditDetailSchema, type AuditDetail } from "./contracts";

/** Personal detail reads happen only in a selection handler; no mount/poll effect silently reveals visitor names. */
export function useAuditDetails() {
  const [data, setData] = useState<AuditDetail | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<unknown>(null);
  const sequence = useRef(0), pending = useRef<{ id: string; controller: AbortController } | null>(null);
  const clear = useCallback(() => { sequence.current++; pending.current?.controller.abort(); pending.current = null; setData(null); setError(null); setBusy(false); }, []);
  useEffect(() => apiClient.onSessionExpired(clear), [clear]);
  useEffect(() => () => { sequence.current++; pending.current?.controller.abort(); }, []);
  const open = useCallback(async (id: string) => {
    if (pending.current?.id === id) return;
    pending.current?.controller.abort(); const controller = new AbortController(), ticket = ++sequence.current;
    pending.current = { id, controller }; setData(null); setError(null); setBusy(true);
    try {
      const result = await apiClient.post(`/api/admin/audit-events/${id}/details`, {}, auditDetailSchema, { authRequired: true, signal: controller.signal });
      if (!controller.signal.aborted && sequence.current === ticket) setData(result);
    } catch (failure) { if (!controller.signal.aborted && sequence.current === ticket) setError(failure); }
    finally { if (sequence.current === ticket) { pending.current = null; setBusy(false); } }
  }, []);
  return { data, busy, error, open, clear };
}
