import { formatMyt } from "../../lib/time";
import type { AuditEvent } from "./contracts";

/** Display helpers keep finite business vocabulary separate from view rendering. */
const states: Record<string, string> = { AVAILABLE: "Available", ISSUED: "Issued", RETURNED: "Returned", OVERDUE: "Overdue", LOST: "Lost", DISABLED: "Disabled", RESTORED: "Restored", SUBMITTED: "Submitted", VERIFIED: "Approved", REJECTED: "Rejected", CANCELLED: "Cancelled", ACTIVE: "Active", INACTIVE: "Inactive" };
const categories: Record<string, string> = { EXECUTIVE: "Executive", PENJAGA: "Penjaga", VENDOR: "Vendor", CONTRACTOR: "Contractor" };
export type Staff = { id: string; fullName: string; login: string };

/** Only finite server-recorded destination actions become readable labels; historical reason text stays separate. */
const destinationActions: Record<string, string> = {
  ADD_DESTINATION: "Add destination", UPDATE_DESTINATION_TYPE: "Update destination type",
  CHANGE_DESTINATION_NAME: "Change name", DESTINATION_ACTIVE: "Active destination", DESTINATION_INACTIVE: "Inactive destination",
};
export function destinationActionLabel(value: string) {
  return value.split(",").map(code => Object.hasOwn(destinationActions, code) ? destinationActions[code] : "").filter(Boolean).join(" · ");
}
export function destinationHistoryActions(currentValue: string | null) {
  try {
    const snapshot: unknown = JSON.parse(currentValue ?? "null");
    if (!snapshot || typeof snapshot !== "object" || !("destination_actions" in snapshot) || typeof snapshot.destination_actions !== "string") return null;
    return destinationActionLabel(snapshot.destination_actions) || null;
  } catch { return null; }
}

export function staffLabel(id: string | null, users: Staff[], action?: string) {
  if (id === null) return action === "REGISTRATION_SUBMITTED" ? "Visitor self-registration" : "System";
  const person = users.find(user => user.id === id);
  return person ? person.fullName === person.login ? person.fullName : `${person.fullName} (${person.login})` : `Staff ID ${id}`;
}
export function auditValue(value: string | null, format: string, users: Staff[] = []) {
  if (value === null) return format === "HOURS" || format === "TIME" ? "No deadline / not applicable" : "—";
  if (format === "DESTINATION_ACTIONS") return destinationActionLabel(value) || "Not recorded";
  if (format === "TIME") return formatMyt(value);
  if (format === "STAFF") return staffLabel(value, users);
  if (format === "STATE") return states[value] ?? value;
  if (format === "CATEGORY") return categories[value] ?? value;
  if (format === "ROLE") return value === "COUNTER_STAFF" ? "Counter staff" : value === "ADMIN" ? "Administrator" : value;
  if (format === "BOOLEAN") return value === "true" ? "Yes" : "No";
  if (format === "ACTIVE") return value === "true" ? "Active" : "Inactive";
  if (format === "CODE") return value.replaceAll("_", " ").toLowerCase();
  return value;
}

export function activityLabel(event: AuditEvent, fallback: string) {
  if (event.action !== "ADMIN_CHANGED") return event.action === "REPORT_VIEWED" && event.target.startsWith("REGISTRATION:") ? "Registration details viewed" : fallback;
  if (event.target.startsWith("DESTINATION:") && event.recordedActions) {
    const recorded = destinationActionLabel(event.recordedActions);
    if (recorded) return recorded;
  }
  let snapshot: Record<string, unknown> = {};
  try { snapshot = JSON.parse(event.snapshot) as Record<string, unknown>; } catch { /* The raw event still has a safe fallback label. */ }
  const kind = event.target.split(":")[0];
  const subject = kind === "USER" ? "Staff account" : kind === "DESTINATION" ? "Destination" : kind === "CATEGORY" ? "Visitor type" : kind === "SETTING" ? "Return rule" : "Administration";
  if (snapshot.previousVersion === null && snapshot.version === 0) return `${subject} created`;
  if (snapshot.previousState !== snapshot.state && snapshot.state === "INACTIVE") return `${subject} disabled`;
  if (snapshot.previousState !== snapshot.state && snapshot.state === "ACTIVE") return `${subject} enabled`;
  return `${subject} updated`;
}
