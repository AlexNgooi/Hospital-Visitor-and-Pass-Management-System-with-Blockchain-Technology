import { useEffect, useRef, useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Eye, EyeOff, Plus, RefreshCw, ShieldCheck, X } from "lucide-react";
import { ToastNotice } from "../../components/ui/toast";
import { preserveToastInteraction } from "../../components/ui/dialog-feedback";
import { useAuth } from "../../app/auth-context";
import { Button, InputField } from "../../components/ui/primitives";
import { apiClient } from "../../lib/api-client";
import { savedSchema, usersSchema, type User } from "./contracts";
import { LoadNotice } from "./data";
import { useRemote, useSave } from "./hooks";
import { AdminFilterDialog } from "./filter-dialog";

/** The directory is horizontal; creation remains an explicit, focus-managed modal action. */
export function AccountPage() {
  const { state } = useAuth();
  if (state.kind !== "authenticated" || state.user.role !== "ADMIN") return null;
  return <AccountWorkspace key={state.user.id} currentUserId={state.user.id} />;
}
function AccountWorkspace({ currentUserId }: { currentUserId: string }) {
  const users = useRemote("/api/admin/users", usersSchema);
  const save = useSave(users.reload);
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const [search, setSearch] = useState(""), [role, setRole] = useState(""), [status, setStatus] = useState("");
  const createButton = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null), restoreFocus = useRef(false);
  useEffect(() => {
    if (!editing && !save.busy && !users.busy && restoreFocus.current) {
      const target = opener.current?.isConnected && !opener.current.disabled ? opener.current : heading.current;
      target?.focus(); restoreFocus.current = false;
    }
  }, [editing, save.busy, users.busy]);
  const activeAdmins = users.data?.filter(user => user.role === "ADMIN" && user.active && !user.passwordRequired).length;
  const rows = users.data?.filter(user => `${user.fullName} ${user.login}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()) && (!role || user.role === role) && (!status || String(user.active) === status));
  const blocked = save.busy || users.busy || Boolean(users.error);
  /** Radix closes after its focus scope unmounts; restore immediately unless another dialog is opening. */
  function restoreAccountFocus(event: Event) {
    event.preventDefault();
    requestAnimationFrame(() => {
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      const target = opener.current?.isConnected && !opener.current.disabled ? opener.current : heading.current;
      target?.focus(); restoreFocus.current = save.busy || users.busy;
    });
  }
  return <div className="admin-page admin-directory admin-task-page">
    <header className="admin-heading"><div><h1 ref={heading} tabIndex={-1}>Staff management</h1><p>Manage staff accounts and access.</p></div><div className="admin-actions">
      <AdminFilterDialog title="Filter staff" description="Search staff names or logins and choose an account type and status." disabled={save.busy}>
        {close => <StaffFilters search={search} role={role} status={status} onCancel={close} onApply={value => { setSearch(value.search); setRole(value.role); setStatus(value.status); close(); }} />}
      </AdminFilterDialog><Button variant="secondary" disabled={save.busy || users.busy} onClick={users.reload}><RefreshCw size={17} aria-hidden="true" />Refresh</Button><Button ref={createButton} disabled={blocked} onClick={event => { opener.current = event.currentTarget; setEditing("new"); }}><Plus size={18} aria-hidden="true" />Create account</Button></div></header>
    <LoadNotice busy={users.busy} error={users.error} reload={users.reload} />
    {save.message && <ToastNotice tone={save.tone}>{save.message}</ToastNotice>}
    <p className="admin-applied-summary">{search ? `Search: ${search}` : "All names"} · {role === "ADMIN" ? "Administrator" : role === "COUNTER_STAFF" ? "Counter staff" : "All account types"} · {status === "true" ? "Active" : status === "false" ? "Inactive" : "All statuses"}</p>
    <section className="admin-card admin-directory-card admin-task-fill">
      {users.data && <><div className="admin-table-scroll" role="region" aria-label="Staff accounts" tabIndex={0}><table><thead><tr><th>Name</th><th>Account type</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {rows?.map(user => <tr key={user.id}><td><div className="admin-person"><span className="admin-initials" aria-hidden="true">{user.fullName.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase()}</span><span><strong>{user.fullName}</strong>{user.id === currentUserId && <small> · You</small>}<small>{user.login}{user.passwordRequired ? " · Admin must set password" : ""}</small></span></div></td><td>{user.role === "ADMIN" ? "Administrator" : "Counter staff"}</td><td><span className={`admin-status ${user.active ? "status-active" : "status-inactive"}`}>{user.active ? "Active" : "Inactive"}</span></td><td><Button variant="secondary" disabled={blocked} onClick={event => { opener.current = event.currentTarget; setEditing(user); }}>Edit</Button></td></tr>)}
      </tbody></table></div>{!rows?.length && <p className="admin-empty">No accounts match these filters.</p>}<div className="admin-table-footer"><span>{rows?.length} of {users.data.length} staff accounts</span><span><ShieldCheck size={17} aria-hidden="true" />The last administrator with a usable password is protected.</span></div></>}
    </section>
    <Dialog.Root open={editing !== null} onOpenChange={open => { if (!open && !save.busy) setEditing(null); }}><Dialog.Portal><Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content className="dialog-content admin-dialog admin-account-dialog" onInteractOutside={preserveToastInteraction} onEscapeKeyDown={event => { if (save.busy) event.preventDefault(); }} onPointerDownOutside={event => { if (save.busy) event.preventDefault(); }} onCloseAutoFocus={restoreAccountFocus}>
        <div className="admin-dialog-heading"><Dialog.Title>{editing === "new" ? "Create staff account" : "Edit staff account"}</Dialog.Title><Dialog.Close asChild><Button variant="ghost" disabled={save.busy} aria-label="Close account form"><X size={21} aria-hidden="true" /></Button></Dialog.Close></div>
        <Dialog.Description>{editing === "new" ? "Set a password and share the sign-in details with the staff member." : "Update staff details, account type, access or password."}</Dialog.Description>
        {editing && <AccountForm key={editing === "new" ? "new" : `${editing.id}:${editing.version}`} user={editing === "new" ? null : editing} busy={save.busy} lastAdmin={editing !== "new" && editing.active && !editing.passwordRequired && editing.role === "ADMIN" && activeAdmins === 1} onCancel={() => setEditing(null)} onSubmit={body => {
          void save.run(async () => {
            if (editing === "new") await apiClient.post("/api/admin/users", body, savedSchema, { authRequired: true });
            else await apiClient.command(`/api/admin/users/${editing.id}`, body, savedSchema, { method: "PATCH", authRequired: true }).execute();
          }, () => setEditing(null));
        }} />}
        {save.message && <p className="admin-inline-error" role="status">{save.message}</p>}
      </Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}

/** One account status controls sign-in and role access; security changes require confirmation. */
function AccountForm({ user, busy, lastAdmin, onCancel, onSubmit }: { user: User | null; busy: boolean; lastAdmin: boolean; onCancel: () => void; onSubmit: (body: unknown) => void }) {
  const [name, setName] = useState(user?.fullName ?? ""), [login, setLogin] = useState(user?.login ?? "");
  const [password, setPassword] = useState(""), [confirmation, setConfirmation] = useState(""), [error, setError] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false), [confirmationVisible, setConfirmationVisible] = useState(false);
  const [role, setRole] = useState(user?.role ?? "COUNTER_STAFF"), [active, setActive] = useState(user?.active ?? true), [confirmed, setConfirmed] = useState(false);
  const policyChanged = Boolean(user && (user.role !== role || user.active !== active));
  const passwordEntered = password.length > 0 || confirmation.length > 0;
  const passwordRequired = !user || user.passwordRequired || passwordEntered;
  const securityChanged = Boolean(user && (policyChanged || passwordEntered));
  const changed = !user || policyChanged || user.fullName !== name || passwordEntered;
  /** Secrets exist only in this mounted form and one request; clearing inputs also covers uncertain outcomes. */
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || securityChanged && !confirmed) return;
    if (passwordRequired && (password.length < 12 || new TextEncoder().encode(password).length > 72 || password !== confirmation)) {
      setError("Use matching passwords of at least 12 characters and at most 72 UTF-8 bytes."); return;
    }
    const credentials = passwordRequired ? { password, confirmPassword: confirmation } : {};
    const body = user ? { version: user.version, role, active, fullName: name, ...credentials } : { login, fullName: name, role, ...credentials };
    setPassword(""); setConfirmation(""); setPasswordVisible(false); setConfirmationVisible(false); setError(""); setConfirmed(false);
    onSubmit(body);
  }
  return <form onSubmit={submit} aria-busy={busy}>
    <InputField id="staff-full-name" label="Full name" required maxLength={120} autoComplete="name" value={name} disabled={busy} onChange={event => setName(event.target.value)} />
    <InputField id="staff-login" label="Staff login" required pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,63}" maxLength={64} autoComplete="off" value={login} disabled={busy || Boolean(user)} onChange={event => setLogin(event.target.value)} />
    {/* Match the login eye controls while keeping each secret hidden until its own explicit toggle. */}
    <div className="password-field">
      <InputField id="staff-password" label={user ? "New password" : "Password"} type={passwordVisible ? "text" : "password"} required={passwordRequired} minLength={12} maxLength={72} autoComplete="new-password" hint={user && !user.passwordRequired ? "Leave both password fields empty to keep the current password." : "Use at least 12 characters and at most 72 UTF-8 bytes."} value={password} disabled={busy} onChange={event => { setPassword(event.target.value); setConfirmed(false); setError(""); }} />
      <button className="password-toggle" type="button" aria-label={passwordVisible ? "Hide password" : "Show password"} aria-controls="staff-password" aria-pressed={passwordVisible} disabled={busy} onClick={() => setPasswordVisible(value => !value)}>
        {passwordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
    <div className="password-field">
      <InputField id="staff-confirm-password" label="Confirm password" type={confirmationVisible ? "text" : "password"} required={passwordRequired} minLength={12} maxLength={72} autoComplete="new-password" value={confirmation} disabled={busy} onChange={event => { setConfirmation(event.target.value); setConfirmed(false); setError(""); }} />
      <button className="password-toggle" type="button" aria-label={confirmationVisible ? "Hide confirm password" : "Show confirm password"} aria-controls="staff-confirm-password" aria-pressed={confirmationVisible} disabled={busy} onClick={() => setConfirmationVisible(value => !value)}>
        {confirmationVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
    {user?.passwordRequired && <p className="muted">This account is awaiting an administrator-set password. Set one before the staff member can sign in.</p>}
    {error && <p className="admin-inline-error" role="alert">{error}</p>}
    <label className="admin-field">Account type<select disabled={busy || lastAdmin} value={role} onChange={event => { setRole(event.target.value as User["role"]); setConfirmed(false); }}><option value="COUNTER_STAFF">Counter staff</option><option value="ADMIN">Administrator</option></select></label>
    {user ? <><label className="admin-field">Account status<select value={String(active)} disabled={busy || lastAdmin} aria-describedby="staff-status-help" onChange={event => { setActive(event.target.value === "true"); setConfirmed(false); }}><option value="true">Active</option><option value="false">Inactive</option></select></label><p id="staff-status-help" className="muted">{role === "COUNTER_STAFF" ? "Active: can sign in and manage visitors and passes with the administrator-set password. Inactive: cannot sign in or use staff features." : "Active: can sign in and use administrator features. Inactive: cannot sign in or use administrator features."}</p><p className="muted">Saving account changes revokes existing sessions.</p>{lastAdmin && <p className="muted">The last ready administrator cannot be disabled or demoted.</p>}</> : <p className="muted">The account starts Active. Staff can sign in immediately with the password you set.</p>}
    {securityChanged && <label className="admin-check"><input type="checkbox" required checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} />I confirm this account type/status or password change and session revocation.</label>}
    <div className="dialog-actions"><Button variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button><Button type="submit" busy={busy} disabled={!changed || securityChanged && !confirmed}>{user ? "Save changes" : "Create account"}</Button></div>
  </form>;
}

/** Search remains memory-only and covers the complete authorized staff directory, not a visible row subset. */
function StaffFilters({ search, role, status, onApply, onCancel }: { search: string; role: string; status: string; onApply: (value: { search: string; role: string; status: string }) => void; onCancel: () => void }) {
  const [draftSearch, setSearch] = useState(search), [draftRole, setRole] = useState(role), [draftStatus, setStatus] = useState(status);
  return <form className="admin-filter-form" onSubmit={event => { event.preventDefault(); onApply({ search: draftSearch.trim(), role: draftRole, status: draftStatus }); }}>
    <InputField id="staff-filter-search" label="Search name or login" type="search" maxLength={120} autoComplete="off" value={draftSearch} onChange={event => setSearch(event.target.value)} />
    <label className="admin-field">Account type<select value={draftRole} onChange={event => setRole(event.target.value)}><option value="">All account types</option><option value="ADMIN">Administrator</option><option value="COUNTER_STAFF">Counter staff</option></select></label>
    <label className="admin-field">Status<select value={draftStatus} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select></label>
    <div className="dialog-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit">Apply filters</Button></div>
  </form>;
}
