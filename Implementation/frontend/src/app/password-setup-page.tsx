import { useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { useAuth } from "./auth-context";
import { Button, InputField } from "../components/ui/primitives";
import { apiClient } from "../lib/api-client";
import { ClientError, safeError } from "../lib/errors";
import { ToastNotice } from "../components/ui/toast";
import { useNavigate } from "react-router-dom";

/** Pending ADMIN and COUNTER_STAFF accounts share a setup-only screen outside the business shell. */
export function PasswordSetupPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState(""), [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false), [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(""), [outcome, setOutcome] = useState<"idle" | "saved" | "unknown">("idle");
  const lock = useRef(false);
  if (auth.state.kind !== "authenticated") return null;
  const user = auth.state.user;
  /** The successful password transaction revokes this session; logout then clears local identity as well. */
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || outcome !== "idle") return;
    if (password.length < 12 || new TextEncoder().encode(password).length > 72 || password !== confirmation) {
      setMessage("Use matching passwords of at least 12 characters and at most 72 UTF-8 bytes."); return;
    }
    lock.current = true; setBusy(true); setMessage("");
    const body = { password, confirmPassword: confirmation };
    setPassword(""); setConfirmation(""); setVisible(false);
    try {
      await apiClient.post("/api/auth/password/setup", body, undefined, { authRequired: true });
      apiClient.invalidateCsrf(); setOutcome("saved");
      // Local sign-out is immediate; an uncertain server logout still leaves the committed password epoch revoked.
      await auth.logout().catch(() => {});
      navigate("/login", { replace: true, state: { passwordSetupComplete: true } });
    } catch (error) {
      const unknown = !(error instanceof ClientError) || error.kind !== "api" || error.status === 503;
      setOutcome(unknown ? "unknown" : "idle");
      setMessage(unknown ? "The result could not be confirmed. Return to sign in and try your personal password. If it was not saved, use your temporary password before it expires." : safeError(error));
    } finally { lock.current = false; setBusy(false); }
  }
  return <main className="initial-password-page" id="main-content"><section className="admin-card password-setup-card">
    <span className="label-chip"><LockKeyhole size={14} aria-hidden="true" /> COMPLETE YOUR ACCOUNT</span>
    <h1>{outcome === "saved" ? "Your password is ready" : "Set your own password"}</h1>
    <p className="muted">{outcome === "saved" ? "Your temporary password and previous sessions are no longer valid. Sign in again using your personal password." : "Choose a private password before accessing your workspace. Your administrator cannot view it."}</p>
    <p className="password-setup-identity">Signed in as <strong>{user.login}</strong> · {user.role === "ADMIN" ? "Administrator" : "Counter staff"}</p>
    {message && <ToastNotice title="Password setup">{message}</ToastNotice>}
    {outcome === "idle" && <form onSubmit={submit} aria-busy={busy}>
      {[{ id: "setup-password", label: "New password", value: password, change: setPassword }, { id: "setup-confirmation", label: "Confirm new password", value: confirmation, change: setConfirmation }].map(field => <div className="password-field" key={field.id}>
        <InputField id={field.id} label={field.label} type={visible ? "text" : "password"} required minLength={12} maxLength={72} autoComplete="new-password" value={field.value} disabled={busy} onChange={event => { field.change(event.target.value); setMessage(""); }} hint={field.id === "setup-password" ? "Use at least 12 characters and at most 72 UTF-8 bytes. Password managers and paste are supported." : undefined} />
        <button type="button" className="password-toggle" aria-label={visible ? "Hide passwords" : "Show passwords"} aria-controls="setup-password setup-confirmation" aria-pressed={visible} disabled={busy} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button>
      </div>)}
      <Button type="submit" busy={busy} className="password-setup-submit">Save password & return to sign in</Button>
    </form>}
    <Button variant={outcome === "idle" ? "ghost" : "primary"} disabled={busy || auth.mutationPending} onClick={() => { void auth.logout().catch(() => {}); }}>{outcome === "idle" ? "Sign out" : "Return to sign in"}</Button>
    <p className="password-setup-security"><ShieldCheck size={17} aria-hidden="true" />Your workspace is available only after password setup and a new sign-in.</p>
  </section></main>;
}
