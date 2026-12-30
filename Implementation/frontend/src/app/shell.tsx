import { preserveToastInteraction } from "../components/ui/dialog-feedback";
import { useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Button } from "../components/ui/primitives";
import { useAuth } from "./auth-context";
import { homeIcon as HomeIcon, type FeatureSlot } from "./features";
import { RegistrationQrDisplay } from "../features/registration-qr/display";
import { ReportsPage } from "../features/administration/reports";
import { RegistrationReview } from "../features/counter/review/page";

/** On-demand navigation supports the combined overview and optional independent staff tabs. */
export function WorkspaceShell({ slots }: { slots: readonly FeatureSlot[] }) {
  const { state, logout } = useAuth();
  const location = useLocation();
  const [drawer, setDrawer] = useState({
    path: location.pathname,
    open: false,
  });
  if (state.kind !== "authenticated") return null;
  const { user } = state;
  const isStaff = user.role === "COUNTER_STAFF";
  // Staff queues and the four admin task surfaces use separate viewport frames; supporting pages reflow naturally.
  const queueSurface = isStaff && /^\/staff(?:\/(?:registrations|passes))?\/?$/.test(location.pathname);
  const overview = isStaff && /^\/staff\/?$/.test(location.pathname);
  const adminTasks = !isStaff && /^\/admin\/(?:users|cards|destinations|audit|settings)\/?$/.test(location.pathname);
  const adminOverview = !isStaff && /^\/admin\/?$/.test(location.pathname);
  const passes = isStaff && /^\/staff\/passes\/?$/.test(location.pathname);
  const base = isStaff ? "/staff" : "/admin";
  const navigation = slots.filter((slot) => slot.role === user.role && (isStaff || ["/admin/users", "/admin/cards", "/admin/destinations", "/admin/audit"].includes(slot.path)))
    .sort((a, b) => isStaff ? 0 : ["/admin/users", "/admin/cards", "/admin/destinations", "/admin/audit"].indexOf(a.path) - ["/admin/users", "/admin/cards", "/admin/destinations", "/admin/audit"].indexOf(b.path));
  // Resolve header labels from the same role-filtered routes, including the staff overview and trailing slashes.
  const currentPath = location.pathname.replace(/\/+$/, "");
  const current =
    navigation.find((slot) => slot.path === currentPath)?.label ??
    (currentPath === base ? "Overview" : currentPath === "/admin/settings" ? "Pass settings" : currentPath === "/admin/reports" ? "Overview" : currentPath === "/admin/report-details" ? "Report details" : "Workspace overview");
  const roleLabel = isStaff ? "Counter Staff" : "Administrator";
  const initials = user.login.slice(0, 2).toUpperCase();
  function signOut() {
    // Provider owns pending/UNKNOWN recovery after this protected shell immediately unmounts.
    void logout().catch(() => {});
  }
  const nav = (
    <>
      <Link to={base} className="shell-brand" onClick={() => setDrawer({ path: location.pathname, open: false })}>
        <img src="/brand/logo-upm.png" alt="UPM · Hospital Sultan Abdul Aziz Shah" width="716" height="300" />
        <small>Visitor &amp; Pass Management</small>
      </Link>
      <span className="nav-caption">
        {isStaff ? "COUNTER WORKSPACE" : "ADMINISTRATION"}
      </span>
      <nav
        aria-label={isStaff ? "Counter navigation" : "Administrator navigation"}
      >
        <NavLink to={base} end className={({ isActive }) => `nav-link${isActive || !isStaff && currentPath === "/admin/report-details" ? " active" : ""}`} onClick={() => setDrawer({ path: location.pathname, open: false })}>
          <HomeIcon size={19} aria-hidden="true" />
          Overview
        </NavLink>
        {navigation.map(({ path, label, icon: Icon }) => (
          <div className="nav-row" key={path}>
            <NavLink to={path} className="nav-link" onClick={() => setDrawer({ path: location.pathname, open: false })}>
              {Icon && <Icon size={19} aria-hidden="true" />}
              {label}
            </NavLink>
            <Link to={path}
              target="_blank" rel="noopener noreferrer" className="nav-new-tab"
              onClick={() => setDrawer({ path: location.pathname, open: false })}
              aria-label={`Open ${label} in a new tab`} title={`Open ${label} in a new tab`}>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        ))}
      </nav>
      {/* The account footer repeats the top bar's existing identity and sign-out action inside the drawer. */}
      <div className="sidebar-footer">
        <span className="account-avatar" aria-hidden="true">{initials}</span>
        <span className="account-name">{user.login}<small>{roleLabel}</small></span>
        <Button variant="ghost" onClick={signOut} aria-label="Sign out">
          <LogOut size={17} aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </>
  );
  return (
    <div className={`workspace workspace-drawer-layout${isStaff ? " workspace-staff" : " workspace-admin"}${adminOverview ? " workspace-admin-overview" : ""}${adminTasks ? " workspace-admin-tasks" : ""}${queueSurface ? ` workspace-viewport ${overview ? "workspace-dashboard" : passes ? "workspace-passes" : "workspace-review"}` : ""}`}>
      {/* Both roles use the existing on-demand drawer, leaving the full workspace width available. */}
      <div className="workspace-body">
        <header className="topbar">
          <Dialog.Root
            open={drawer.open && drawer.path === location.pathname}
            onOpenChange={(open) =>
              setDrawer({ path: location.pathname, open })
            }
          >
            <Dialog.Trigger asChild>
              <Button
                variant="ghost"
                className="workspace-menu"
                aria-label="Open navigation"
              >
                <Menu size={21} aria-hidden="true" />
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content onInteractOutside={preserveToastInteraction} className="mobile-drawer">
                <Dialog.Title className="sr-only">
                  Workspace navigation
                </Dialog.Title>
                <Dialog.Description className="sr-only">
                  Navigate within your authorised role.
                </Dialog.Description>
                <Dialog.Close asChild>
                  <Button
                    variant="ghost"
                    className="drawer-close"
                    aria-label="Close navigation"
                  >
                    <X size={20} aria-hidden="true" />
                  </Button>
                </Dialog.Close>
                {nav}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          {/* A persistent location marker shares the administrator header pattern across all staff pages. */}
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span>{isStaff ? "Counter staff" : "Administration"}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong aria-current="page">{current}</strong>
          </nav>
          <div className="account-tools">
            <div className="account-avatar" aria-hidden="true">
              {initials}
            </div>
            <span className="account-name">
              {user.login}
              <small>{roleLabel}</small>
            </span>
            <Button variant="ghost" onClick={signOut} aria-label="Sign out">
              <LogOut size={18} aria-hidden="true" />
              <span className="signout-label">Sign out</span>
            </Button>
          </div>
        </header>
        <main id="main-content" className="workspace-main">
          <Outlet />
        </main>
        <footer className="workspace-footer">
          HSAAS · Hospital Sultan Abdul Aziz Shah
          <span>Secure staff workspace</span>
        </footer>
      </div>
    </div>
  );
}

/** Prioritise real role-specific work; links always come from the registered feature slots. */
export function WorkspaceOverview(_props: {
  slots: readonly FeatureSlot[];
}) {
  const { state } = useAuth();
  if (state.kind !== "authenticated") return null;
  const staff = state.user.role === "COUNTER_STAFF";
  // Staff work is live on the overview; administrator shortcuts retain their existing role-specific layout.
  if (staff) return <div className="workspace-overview staff-overview">
    <header className="page-heading overview-heading"><div><h1>Overview</h1><p>Visitor registration and pass issuance, in one place.</p></div></header>
    <div className="staff-overview-grid"><RegistrationQrDisplay compact /><RegistrationReview embedded /></div>
  </div>;
  return <ReportsPage />;
}

export function VisitorFrame({ children }: { children: ReactNode }) {
  return (
    <main className="visitor-frame" id="main-content" lang="ms">
      <header className="visitor-brand visitor-header">
        <img className="visitor-header-logo" src="/brand/logo-upm.png" alt="UPM · Hospital Sultan Abdul Aziz Shah" width="716" height="300" />
        <span>Pendaftaran pelawat</span>
      </header>
      {children}
    </main>
  );
}
