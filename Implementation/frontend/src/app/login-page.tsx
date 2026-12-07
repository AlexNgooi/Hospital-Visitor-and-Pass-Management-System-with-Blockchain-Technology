import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
} from "lucide-react";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { ToastNotice } from "../components/ui/toast";
import { Button, InputField } from "../components/ui/primitives";
import { canonicalLogin } from "../lib/contracts";
import { ClientError, safeError } from "../lib/errors";
import { useAuth } from "./auth-context";
import { PasswordSetupPage } from "./password-setup-page";
import { AuthScreen } from "./auth-screen";

/** Staff-only login; role and staff access come exclusively from the server response. */
export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [checkedSession, setCheckedSession] = useState(false);
  const checking = auth.state.kind === "loading";
  const logoutUnresolved =
    auth.logoutState.kind === "pending" || auth.logoutState.kind === "unknown";
  const disabled = busy || checking || auth.mutationPending || logoutUnresolved;
  if (auth.state.kind === "authenticated" && auth.state.user.passwordChangeRequired) return <PasswordSetupPage />;
  if (auth.state.kind === "authenticated")
    return (
      <Navigate
        to={auth.state.user.role === "ADMIN" ? "/admin" : "/staff"}
        replace
      />
    );

  /** Never trim passwords or preserve them after a request, including unknown outcomes. */
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (disabled) return;
    setMessage("");
    setCheckedSession(false);
    const nextErrors: Record<string, string> = {};
    const login = canonicalLogin(account);
    if (!login)
      nextErrors.login =
        "Use 3–64 letters, numbers, dots, underscores or hyphens. Start with a letter or number.";
    if (!password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    setAttempt((value) => value + 1);
    if (Object.keys(nextErrors).length || !login) {
      requestAnimationFrame(() => document.getElementById(Object.keys(nextErrors)[0])?.focus());
      return;
    }
    setBusy(true);
    try {
      const user = await auth.login(login, password);
      navigate(user.role === "ADMIN" ? "/admin" : "/staff", { replace: true });
    } catch (error) {
      setMessage(safeError(error));
      if (error instanceof ClientError && error.code === "VALIDATION_FAILED") {
        setErrors(
          Object.fromEntries(
            error.fields
              .filter((name) => ["login", "password"].includes(name))
              .map((name) => [name, "Please check this field."]),
          ),
        );
      }
    } finally {
      setPassword("");
      setVisible(false);
      setBusy(false);
    }
  }
  return (
    <AuthScreen>
      <span className="label-chip">
        <LockKeyhole size={14} aria-hidden="true" /> STAFF PORTAL
      </span>
      <h1 id="auth-heading">Welcome back</h1>
      <p className="auth-intro">Sign in to your HSAAS workspace.</p>
      {location.state?.passwordSetupComplete === true && <ToastNotice tone="success">Password saved. Sign in using your personal password.</ToastNotice>}
      {/* Transient feedback is shared; invalid controls retain their accessible descriptions. */}
      {auth.state.kind === "anonymous" && auth.state.expired && <ToastNotice tone="info">Your session has ended. Sign in again.</ToastNotice>}
      {auth.state.kind === "error" && <ToastNotice placement="top-left">Unable to check your current session.</ToastNotice>}
      {checkedSession && auth.state.kind === "anonymous" && auth.logoutState.kind === "idle" && <ToastNotice tone="info">No authorised staff session was found. You can sign in.</ToastNotice>}
      {auth.logoutState.kind === "pending" && <ToastNotice tone="info">Signing out… Local staff access has been cleared.</ToastNotice>}
      {auth.logoutState.kind === "unknown" && <ToastNotice placement="top-left" title="Server sign-out could not be confirmed." action={<Button variant="secondary" disabled={auth.mutationPending || checking} onClick={() => { void auth.logout().catch(() => {}); }}>Retry sign out</Button>}>Local staff access remains cleared. {auth.logoutState.message}</ToastNotice>}
      {auth.logoutState.kind === "confirmed" && <ToastNotice tone="success">Local staff access is cleared. Your staff session is no longer authorised.</ToastNotice>}
      {(message || Object.keys(errors).length > 0) && <ToastNotice placement="top-left" revision={attempt} title="Check your sign-in details">
        {message || Object.values(errors).join(" ")}
      </ToastNotice>}
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <InputField
          id="login"
          label="Username / Staff account"
          placeholder="Enter your staff account"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={account}
          onChange={(event) => setAccount(event.target.value)}
          error={errors.login}
          disabled={disabled}
        />
        <div className="password-field">
          <InputField
            id="password"
            label="Password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            disabled={disabled}
          />
          <button
            className="password-toggle"
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((value) => !value)}
            disabled={disabled}
          >
            {visible ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
        {/* Both explicit actions share a row without shrinking their touch targets or changing auth behavior. */}
        <div className="auth-actions">
          <Button
            type="submit"
            busy={busy}
            disabled={disabled}
          >
            {busy ? "Signing in…" : "Sign in"}
            {!busy && <ArrowRight size={18} aria-hidden="true" />}
          </Button>
          {/* Always available for ambiguous login and post-login CSRF failures; never replays login. */}
          <Button
            variant="secondary"
            onClick={() => {
              // A read resolves the ambiguous result without resubmitting credentials or retaining stale copy.
              setCheckedSession(true);
              setMessage("");
              auth.refresh();
            }}
            disabled={auth.mutationPending}
            busy={checking}
          >
            {logoutUnresolved
              ? "Check sign-out status"
              : "Check current session"}
          </Button>
        </div>
      </form>
      <p className="auth-help">
        Use the account provided by your administrator. For account or password help, contact your administrator in person.
      </p>
      <p className="auth-note">HSAAS · Secure staff workspace</p>
    </AuthScreen>
  );
}
