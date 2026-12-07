import { z } from "zod";

/** Feature-local schemas validate every backend projection without modifying generated/shared contracts. */
export const id = z.string().regex(/^[1-9][0-9]{0,18}$/);
export const version = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const referenceSchema = z.object({ id, code: z.string(), name: z.string(), active: z.boolean(), version, kind: z.enum(["WARD", "OTHER"]).nullable() });
export const referencesSchema = z.array(referenceSchema);
export type Reference = z.infer<typeof referenceSchema>;
export const usersSchema = z.array(z.object({ id, login: z.string(), role: z.enum(["ADMIN", "COUNTER_STAFF"]), active: z.boolean(), version, fullName: z.string(), passwordRequired: z.boolean() }));
export type User = z.infer<typeof usersSchema>[number];
/** A secret is accepted only from the deliberate create/reset response and is never part of User. */
export const handoverSchema = z.object({ login: z.string().regex(/^[a-z0-9][a-z0-9._-]{2,63}$/), temporaryPassword: z.string().regex(/^[A-Za-z0-9_-]{24}$/), expiresAt: z.iso.datetime() });
export type Handover = z.infer<typeof handoverSchema>;
/** Null is an explicit default without a deadline; zero and placeholder dates are never accepted. */
export const settingsSchema = z.array(z.object({ id, key: z.string(), value: z.number().int().min(1).max(720).nullable(), version }));
export const savedSchema = z.object({ saved: z.literal(true) });
export const capabilitiesSchema = z.object({ environment: z.string(), readerMode: z.string(), mrnMode: z.string(), notificationStatus: z.literal("NOT_ENABLED"), blockchainStatus: z.enum(["NOT_ENABLED", "TESTNET_CONFIGURED"]), auditStatus: z.enum(["LOCAL_ONLY", "LOCAL_WITH_TESTNET_PROOFS"]) });
/** Nullable actual return and deadline fields preserve open/lost history without inventing timestamps. */
export const passReportRowSchema = z.object({ reference: z.string(), passReference: z.string(), cardCode: z.string(), category: z.string(), destination: z.string(), status: z.enum(["OPEN", "OVERDUE", "RETURNED", "LOST"]), issuedAt: z.iso.datetime(), issuedBy: id, dueAt: z.iso.datetime().nullable(), returnedAt: z.iso.datetime().nullable(), returnedBy: id.nullable(), closedAt: z.iso.datetime().nullable(), closedBy: id.nullable(), operationMethod: z.string(), origin: z.string() });
export const reportSchema = z.object({ from: z.string(), to: z.string(), serverUpdatedAt: z.iso.datetime(), timezone: z.literal("Asia/Kuala_Lumpur"), origin: z.string(), metrics: z.array(z.object({ metric: z.string(), label: z.string(), amount: z.number().int().nonnegative() })), preview: z.array(z.object({ reference: z.string(), visitor: z.string(), category: z.string(), destination: z.string(), status: z.string(), submittedAt: z.iso.datetime() })), passPreview: z.array(passReportRowSchema) });
export type Report = z.infer<typeof reportSchema>;
export const exportSchema = z.object({ id: z.uuid(), filename: z.string().regex(/^hsaas-(masked|passes|compiled|registrations|activities|summary)-\d{4}-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.csv$/), csv: z.string(), rowCount: z.number().int().nonnegative(), serverUpdatedAt: z.iso.datetime() });
/** Human context explicitly distinguishes frozen facts, stable references and current-directory lookups. */
const auditBasis = z.enum(["RECORDED", "REFERENCE", "CURRENT", "UNAVAILABLE"]);
export const auditFactSchema = z.object({ label: z.string(), value: z.string().nullable(), format: z.enum(["TEXT", "TIME", "STAFF", "STATE", "CATEGORY", "ROLE", "CODE"]), basis: auditBasis });
export const auditContextSchema = z.object({ title: z.string(), kind: z.string(), basis: auditBasis, facts: z.array(auditFactSchema), registrationId: id.nullable() });
export const auditEventSchema = z.object({ id: z.uuid(), action: z.string(), target: z.string(), actorId: id.nullable(), snapshot: z.string(), occurredAt: z.iso.datetime(), context: auditContextSchema.nullable().optional(), recordedActions: z.string().nullable().optional() });
export const auditDeltaSchema = z.object({ label: z.string(), before: z.string().nullable(), after: z.string().nullable(), format: z.string(), beforeKnown: z.boolean(), afterKnown: z.boolean(), basis: z.enum(["EVENT", "HISTORY"]) });
export const auditDetailSchema = z.object({ event: auditEventSchema, changes: z.array(auditDeltaSchema), visitorName: z.string().nullable() });
export const auditSchema = z.object({ serverUpdatedAt: z.iso.datetime(), auditStatus: z.literal("LOCAL_ONLY"), moreEvents: z.boolean(), moreHistory: z.boolean(), events: z.array(auditEventSchema), changes: z.array(z.object({ id, kind: z.string(), target: z.string(), previousVersion: version.nullable(), version, previousValue: z.string().nullable(), currentValue: z.string().nullable(), reason: z.string(), actorId: id, occurredAt: z.iso.datetime(), context: auditContextSchema.nullable().optional() })) });
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type AuditContext = z.infer<typeof auditContextSchema>;
export type AuditDetail = z.infer<typeof auditDetailSchema>;
export const reasons = ["POLICY_UPDATE", "STAFF_ONBOARDING", "ACCESS_REVIEW", "REFERENCE_CORRECTION", "OPERATIONS_CHANGE"] as const;
export type Reason = typeof reasons[number];
