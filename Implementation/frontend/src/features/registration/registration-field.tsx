import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";

export function RegistrationFieldError({ id, children, icon = false }: { id: string; children: string; icon?: boolean }) {
  return <p id={id} className="registration-field-error">
    {icon && <TriangleAlert size={16} aria-hidden="true" />}
    {children}
  </p>;
}

/** Keep every visible validation message attached to its field through the same ID. */
export function RegistrationField({ id, label, hint, error, children }: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: (control: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const description = [hint && id + "-hint", error && id + "-error"].filter(Boolean).join(" ");

  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {hint && <p className="field-hint" id={id + "-hint"}>{hint}</p>}
    <div className="registration-control">
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": description || undefined })}
      {error && <TriangleAlert className="registration-control-error" size={18} aria-hidden="true" />}
    </div>
    {error && <RegistrationFieldError id={id + "-error"}>{error}</RegistrationFieldError>}
  </div>;
}
