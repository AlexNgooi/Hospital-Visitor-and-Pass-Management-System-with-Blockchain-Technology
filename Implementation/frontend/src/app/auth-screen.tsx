import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import "./auth-screen.css";

/** Share the hospital brand and form shell across both authentication steps. */
export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <div className="auth-screen">
      <aside className="auth-brand" aria-label="HSAAS">
        <span className="auth-brand-name">HSAAS</span>
        <p className="auth-brand-title">Visitor &amp; Pass Management</p>
        <p>Hospital Sultan Abdul Aziz Shah · UPM</p>
        <p className="auth-brand-access"><ShieldCheck size={20} aria-hidden="true" />Authorised staff access</p>
      </aside>
      <main className="auth-main" id="main-content">
        <section className="auth-card" aria-labelledby="auth-heading">
          <img className="auth-logo" src="/brand/logo-upm.png" width={716} height={300} alt="Universiti Putra Malaysia · Hospital Sultan Abdul Aziz Shah" />
          {children}
        </section>
      </main>
    </div>
  );
}
