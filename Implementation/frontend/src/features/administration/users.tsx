import { useEffect, useRef, useState } from "react";
import { Plus, RefreshCw, Settings, ShieldCheck } from "lucide-react";
import { useAuth } from "../../app/auth-context";
import { Button, InputField } from "../../components/ui/primitives";
import { usersSchema, type User } from "./contracts";
import { LoadNotice } from "./data";
import { useRemote } from "./hooks";
import { AdminFilterDialog } from "./filter-dialog";
import { AccountDialog } from "./account-dialog";

/** The directory is horizontal; creation remains an explicit, focus-managed modal action. */
export function AccountPage() {
  const { state } = useAuth();
  if (state.kind !== "authenticated" || state.user.role !== "ADMIN") return null;
  return <AccountWorkspace key={state.user.id} currentUserId={state.user.id} />;
}
function AccountWorkspace({ currentUserId }: { currentUserId: string }) {
  const users = useRemote("/api/admin/users", usersSchema);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const [search, setSearch] = useState(""), [role, setRole] = useState(""), [status, setStatus] = useState("");
  const createButton = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null), restoreFocus = useRef(false);
  useEffect(() => {
    if (!editing && !busy && !users.busy && restoreFocus.current) {
      const target = opener.current?.isConnected && !opener.current.disabled ? opener.current : heading.current;
      target?.focus(); restoreFocus.current = false;
    }
  }, [editing, busy, users.busy]);
  const activeAdmins = users.data?.filter(user => user.role === "ADMIN" && user.active && !user.passwordRequired).length;
  const rows = users.data?.filter(user => `${user.fullName} ${user.login}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()) && (!role || user.role === role) && (!status || String(user.active) === status));
  const blocked = busy || users.busy || Boolean(users.error);
  /** Radix closes after its focus scope unmounts; restore immediately unless another dialog is opening. */
  function restoreAccountFocus(event: Event) {
    event.preventDefault();
    requestAnimationFrame(() => {
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      const target = opener.current?.isConnected && !opener.current.disabled ? opener.current : heading.current;
      target?.focus(); restoreFocus.current = busy || users.busy;
    });
  }
  return <div className="admin-page admin-directory admin-task-page">
    <header className="admin-heading"><div><h1 ref={heading} tabIndex={-1}>Staff management</h1><p>Manage staff accounts and access.</p></div><div className="admin-actions">
      <AdminFilterDialog title="Filter staff" description="Search staff names or logins and choose an account type and status." disabled={busy}>
        {close => <StaffFilters search={search} role={role} status={status} onCancel={close} onApply={value => { setSearch(value.search); setRole(value.role); setStatus(value.status); close(); }} />}
      </AdminFilterDialog><Button variant="secondary" disabled={busy || users.busy} onClick={users.reload}><RefreshCw size={17} aria-hidden="true" />Refresh</Button><Button ref={createButton} disabled={blocked} onClick={event => { opener.current = event.currentTarget; setEditing("new"); }}><Plus size={18} aria-hidden="true" />Create account</Button></div></header>
    <LoadNotice busy={users.busy} error={users.error} reload={users.reload} />
    <p className="admin-applied-summary">{search ? `Search: ${search}` : "All names"} · {role === "ADMIN" ? "Administrator" : role === "COUNTER_STAFF" ? "Counter staff" : "All account types"} · {status === "true" ? "Active" : status === "false" ? "Inactive" : "All statuses"}</p>
    <section className="admin-card admin-directory-card admin-task-fill">
      {users.data && <><div className="admin-table-scroll" role="region" aria-label="Staff accounts" tabIndex={0}><table><thead><tr><th>Name</th><th>Account type</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {rows?.map(user => <tr key={user.id}><td><div className="admin-person"><span className="admin-initials" aria-hidden="true">{user.fullName.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase()}</span><span><strong>{user.fullName}</strong>{user.id === currentUserId && <small> · You</small>}<small>{user.login}{user.passwordRequired ? " · Personal password setup required" : ""}</small></span></div></td><td>{user.role === "ADMIN" ? "Administrator" : "Counter staff"}</td><td><span className={`admin-status ${user.active ? "status-active" : "status-inactive"}`}>{user.active ? "Active" : "Inactive"}</span></td>
          <td><Button className="lc-icon-button" variant="secondary" disabled={blocked} title="Edit" aria-label={`Edit staff account ${user.login}`} aria-haspopup="dialog"
            onClick={event => { opener.current = event.currentTarget; setEditing(user); }}><Settings size={18} aria-hidden="true" /></Button></td>
        </tr>)}
      </tbody></table></div>{!rows?.length && <p className="admin-empty">No accounts match these filters.</p>}<div className="admin-table-footer"><span>{rows?.length} of {users.data.length} staff accounts</span><span><ShieldCheck size={17} aria-hidden="true" />The last administrator with a usable password is protected.</span></div></>}
    </section>
    {editing && <AccountDialog key={editing === "new" ? "new" : `${editing.id}:${editing.version}`} user={editing === "new" ? null : editing} self={editing !== "new" && editing.id === currentUserId} lastAdmin={editing !== "new" && editing.active && !editing.passwordRequired && editing.role === "ADMIN" && activeAdmins === 1} onBusy={setBusy} onClose={() => { setEditing(null); setBusy(false); }} reload={users.reload} restoreFocus={restoreAccountFocus} />}
  </div>;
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
