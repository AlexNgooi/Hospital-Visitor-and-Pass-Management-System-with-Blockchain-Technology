import { ToastNotice } from "../../components/ui/toast";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Info } from "lucide-react";
import { Button, StatusPanel } from "../../components/ui/primitives";
import { ClientError, safeError } from "../../lib/errors";
import type { Command } from "../../lib/api-client";
import { RegistrationEntry } from "../registration-qr/entry";
import type { EntryGrant, QrPort } from "../registration-qr/contracts";
import type { EntryVault } from "../../app/entry-token";
import { entryVault } from "../../app/entry";
import { LocationSelect } from "./location-select";
import { RegistrationField, RegistrationFieldError } from "./registration-field";
import { registrationPort, type RegistrationPort, type RegistrationSchema, type FieldName, type FieldSpec,
  type Feedback, type Receipt, type Submission } from "./contracts";
import "./registration.css";

interface Draft {
  readonly context: string; readonly category: string; readonly values: Partial<Record<FieldName, string>>;
  readonly step: number; readonly acknowledged: boolean; readonly termsAcknowledged: boolean; readonly feedback: Feedback | null;
}
interface Pending { readonly command: Command<Receipt>; readonly original: Draft }
const common = new Set<FieldName>(["fullName", "identificationType", "identificationNumber", "phone"]);
/** Mirror the server's Malaysian mobile prefixes without changing the original submission. */
function phoneForReview(value: string): string {
  const compact = value.replace(/[\p{Zs}-]/gu, "");
  if (/^01[0-9]{8,9}$/.test(compact)) return "+60" + compact.slice(1);
  if (/^1[0-9]{8,9}$/.test(compact)) return "+60" + compact;
  if (/^601[0-9]{8,9}$/.test(compact)) return "+" + compact;
  return compact;
}

const contextKey = (entry: EntryGrant) => entry.formContext.grantReference + ":" + entry.formContext.bindingVersion;
const stepTitles = ["Maklumat pelawat", "Butiran lawatan", "Semak pendaftaran"];
const compactStepLabels = ["Pelawat", "Lawatan", "Semak"];

/** Transport, parse and server failures may have committed; UNKNOWN requires an explicit same-command retry. */
function uncertain(error: unknown) {
  return !(error instanceof ClientError) || error.kind !== "api" || error.status === undefined || error.status >= 500;
}
/** Recovery is outside M02's disabled fieldset; dispatch unmounts grant polling and completion clears sensitive draft memory. */
export function RegistrationPage({ port = registrationPort, entryPort, vault }: {
  port?: RegistrationPort; entryPort?: QrPort; vault?: EntryVault;
}) {
  const [draft, setDraft] = useState<Draft | null>(null), [pending, setPending] = useState<Pending | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState(false), [unknown, setUnknown] = useState(false), [message, setMessage] = useState("");
  const activeVault = vault ?? entryVault;
  const incomingEntry = useSyncExternalStore(activeVault.subscribe, activeVault.read);
  const dispatching = useRef(false), heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (pending || receipt) heading.current?.focus(); }, [pending, receipt]);
  useEffect(() => {
    // A new scan may only change the hash after completion; no page reload or reused consumed grant is needed.
    // Pending/UNKNOWN commands keep their original handle; only a confirmed receipt can yield to the new scan.
    if (!receipt || !incomingEntry) return;
    let current = true;
    queueMicrotask(() => {
      if (current && activeVault.read() === incomingEntry) { setReceipt(null); setDraft(null); setMessage(""); }
    });
    return () => { current = false; };
  }, [receipt, incomingEntry, activeVault]);
  /** Later errors never discard an uncertain command or adopt another tab's new form/body/key. */
  const execute = async (operation: Pending, recovery: boolean) => {
    if (dispatching.current) return;
    dispatching.current = true;setBusy(true);setMessage("");
    try {
      const value = await operation.command.execute();
      setReceipt(value);setPending(null);setDraft(null);setUnknown(false);
    } catch (error) {
      if (recovery || uncertain(error)) {
        setUnknown(true);setMessage("Hasil belum dapat disahkan. Cuba semula permohonan asal atau dapatkan bantuan di kaunter.");
      } else {
        // A known rejection made no root write; retain the draft only for the same original context.
        const expiredFeedback = error instanceof ClientError && ["MRN_VALIDATION_EXPIRED", "MRN_VALIDATION_CHANGED"].includes(error.code ?? "");
        setDraft(expiredFeedback ? { ...operation.original, feedback: null } : operation.original);
        setPending(null);setUnknown(false);
        setMessage(expiredFeedback ? "Semakan MRN tamat. Semak semula atau teruskan untuk pengesahan manual." : safeError(error, "ms"));
      }
    } finally { dispatching.current = false;setBusy(false); }
  };
  const submit = (body: Submission, original: Draft) => {
    if (dispatching.current) return;
    const operation: Pending = Object.freeze({ command: port.submission(body), original });
    setPending(operation);setUnknown(false);setMessage("");void execute(operation, false);
  };
  return <div className="registration-page">
    {receipt ? <section className="registration-result" aria-live="polite">
      <CheckCircle2 size={40} aria-hidden="true" /><span className="eyebrow">DEMO · DATA SINTETIK</span>
      <h1 ref={heading} tabIndex={-1}>Pendaftaran diterima</h1>
      <p>Tunjukkan rujukan ini di kaunter untuk pengesahan.</p>
      <p className="registration-reference">{receipt.publicReference}</p>
      <p className="muted">Pengesahan kakitangan masih diperlukan sebelum pass dikeluarkan.</p>
      <p className="muted">Untuk pendaftaran seterusnya, imbas QR semasa di kaunter. Halaman kaunter tidak perlu dimuat semula.</p>
    </section> : pending ? <section className="registration-result" aria-live="polite">
      <span className="eyebrow">HSAAS · PENDAFTARAN</span>
      <h1 ref={heading} tabIndex={-1}>{unknown ? "Hasil belum disahkan" : "Menghantar pendaftaran"}</h1>
      <p>Sila tunggu sehingga rujukan pendaftaran diterima.</p>{message && <ToastNotice>{message}</ToastNotice>}
      {unknown && <><Button busy={busy} onClick={() => void execute(pending, true)}>Cuba semula permohonan asal</Button>
        <p className="muted">Jangan mulakan pendaftaran baharu. Percubaan ini menggunakan permohonan asal yang sama.</p></>}
      {busy && <p role="status">Sedang menyemak hasil…</p>}
    </section> : <>
      {message && <ToastNotice>{message}</ToastNotice>}
      <RegistrationEntry compact port={entryPort} vault={activeVault}>{entry => <RegistrationForm key={contextKey(entry)} entry={entry} port={port}
        initial={draft?.context === contextKey(entry) ? draft : null} onDraft={setDraft} onSubmit={submit} />}</RegistrationEntry>
    </>}
    <footer className="registration-footer">Hospital Sultan Abdul Aziz Shah · UPM</footer>
  </div>;
}

/** Three steps keep fields in memory and focus the first control with an inline validation error. */
function RegistrationForm({ entry, port, initial, onDraft, onSubmit }: {
  entry: EntryGrant; port: RegistrationPort; initial: Draft | null;
  onDraft: (draft: Draft) => void; onSubmit: (body: Submission, draft: Draft) => void;
}) {
  const [schema, setSchema] = useState<RegistrationSchema | null>(null), [loading, setLoading] = useState(true), [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [category, setCategory] = useState(initial?.category ?? ""), [values, setValues] = useState(initial?.values ?? {});
  const [step, setStep] = useState(initial?.step ?? 0), [acknowledged, setAcknowledged] = useState(initial?.acknowledged ?? false);
  const [termsAcknowledged, setTermsAcknowledged] = useState(initial?.termsAcknowledged ?? false);
  const [feedback, setFeedback] = useState<Feedback | null>(initial?.feedback ?? null), [checking, setChecking] = useState(false), [feedbackError, setFeedbackError] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldName | "privacyAcknowledgement" | "termsAcknowledgement", string>>>({});
  const [errorRevision,setErrorRevision] = useState(0);
  const stage = useRef<HTMLHeadingElement>(null), revision = useRef(0), focusedErrorRevision=useRef(0);
  const mrnRequest = useRef<{ key: string; controller: AbortController } | null>(null);
  const automaticMrnKey = useRef<string | null>(null);
  useEffect(() => {
    let alive = true;const abort = new AbortController();
    void port.schema(entry.formContext, abort.signal).then(value => {
      if (!alive) return;
      if (value.formContext.grantReference !== entry.formContext.grantReference
          || value.formContext.bindingVersion !== entry.formContext.bindingVersion) throw new ClientError("invalid-response");
      setSchema(value);setCategory(current => value.categories.some(item => item.code === current) ? current : value.categories[0].code);
    }).catch(error => { if (alive) setLoadError(safeError(error, "ms")); }).finally(() => { if (alive) setLoading(false); });
    // This ref is a non-DOM request fence shared by the effect and event callbacks.
    const fence = revision, activeMrn = mrnRequest;
    return () => { alive = false;abort.abort();fence.current++;activeMrn.current?.controller.abort();activeMrn.current=null; };
  }, [entry, port, loadAttempt]);
  const current = schema?.categories.find(item => item.code === category);
  useEffect(() => { onDraft({ context: contextKey(entry), category, values, step, acknowledged, termsAcknowledged, feedback }); },
    [entry, category, values, step, acknowledged, termsAcknowledged, feedback, onDraft]);
  useEffect(() => { stage.current?.focus(); }, [step]);
  useEffect(() => {
    // Focus only after a validation gesture; clearing one field must not steal focus while other errors remain.
    if(focusedErrorRevision.current!==errorRevision) {
      focusedErrorRevision.current=errorRevision;
      const first = Object.entries(errors).find(([, error]) => error)?.[0];
      if(first) document.getElementById("registration-" + first)?.focus();
    }
  }, [errors,errorRevision]);
  if (loading) return <p role="status">Memuatkan borang…</p>;
  if (!schema || !current) return <StatusPanel kind="error" title="Borang tidak tersedia"
    action={<Button variant="secondary" onClick={() => {
      // Retry metadata explicitly under the original context, with the effect's abort fence; the parent still guards availability.
      setLoading(true);setLoadError("");setLoadAttempt(attempt => attempt + 1);
    }}>Cuba semula borang</Button>}>{loadError || "Sila dapatkan bantuan di kaunter."}</StatusPanel>;
  const selectableDestinations = schema.destinations.filter(item => !["EXECUTIVE", "PENJAGA"].includes(category) || item.kind === "WARD");
  const definitions = current.fields, visible = definitions.filter(field => step === 0 ? common.has(field.name) : step === 1 && !common.has(field.name));
  const update = (name: FieldName, value: string) => {
    setValues(previous => ({ ...previous, [name]: value }));setErrors(previous => ({ ...previous, [name]: undefined }));
    if (name === "mrn" || name === "wardCode") {
      mrnRequest.current?.controller.abort();mrnRequest.current=null;
      revision.current++;setFeedback(null);setFeedbackError("");setChecking(false);
      if (name === "mrn") automaticMrnKey.current=null;
      // A changed MRN cannot retain a ward inherited from a previous successful patient lookup.
      if (name === "mrn" && feedback?.patient) setValues(previous => ({ ...previous, wardCode: "" }));
    }
  };
  const validation = (fields: FieldSpec[]) => {
    const next: typeof errors = {};
    for (const field of fields) {
      if (field.name === "wardCode" && category === "PENJAGA" && feedback?.patient) continue;
      const raw = values[field.name] ?? (field.name === "identificationType" ? "IC" : "");
      if (field.kind === "DESTINATIONS") {
        const selected = raw ? raw.split(",") : [];
        if (!selected.length || selected.length > 50 || new Set(selected).size !== selected.length
            || selected.some(code => !selectableDestinations.some(item => item.code === code))) next[field.name] = "Pilih sekurang-kurangnya satu lokasi.";
        continue;
      }
      // Mirror the server's printable Character.isWhitespace/isSpaceChar union after rejecting original controls.
      const normalized = raw.normalize("NFC").replace(/^[\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+|[\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+$/gu,"");
      const valid = normalized.length > 0 && Array.from(normalized).length <= field.maxLength && !/[\p{Cc}\p{Cf}\p{Cs}]/u.test(raw)
        && (field.rule !== "DEMO_ID" || /^DEMO-[A-Z0-9]{4,24}$/.test(normalized))
        && (field.rule !== "DEMO_MRN" || /^DEMO-MRN-[A-Z0-9]{4,16}$/.test(normalized))
        && (field.rule !== "MRN" || /^[A-Za-z0-9][A-Za-z0-9-]{0,24}$/.test(normalized))
        && (field.rule !== "IDENTIFICATION" || ((values.identificationType ?? "IC") === "IC"
          ? /^(?:[0-9]{12}|[0-9]{6}-[0-9]{2}-[0-9]{4})$/.test(normalized) : /^[A-Za-z0-9][A-Za-z0-9-]{4,29}$/.test(normalized)))
        && (field.rule !== "PHONE" || /^\+[0-9]{8,15}$/.test(phoneForReview(normalized)))
        && (field.rule !== "ENUM" || field.options.some(option => option.value === normalized))
        && (field.kind !== "DESTINATION" || selectableDestinations.some(option => option.code === normalized));
      if (!valid) next[field.name] = field.rule === "PHONE"
        ? "Masukkan nombor telefon seperti 0123456789 atau +60123456789."
        : "Semak maklumat ini.";
    }
    return next;
  };
  const reportErrors = (invalid: typeof errors) => { setErrors(invalid);setErrorRevision(value => value + 1); };
  const next = () => { const invalid = validation(visible);reportErrors(invalid);if (!Object.keys(invalid).length) setStep(step + 1); };
  /** Valid MRN blur looks up once; manual retry shares the same in-flight fence and never duplicates that request. */
  const checkMrn = async (automatic = false) => {
    if (category !== "PENJAGA" || step !== 1) return;
    const invalid = validation(definitions.filter(field => field.name === "mrn"));
    if (!automatic) reportErrors(invalid);
    if (Object.keys(invalid).length) return;
    // This normalization is only for deduplication; transport still sends the original input to server validation.
    const mrn = values.mrn!.normalize("NFC").trim(), key = contextKey(entry) + ":" + mrn;
    if (mrnRequest.current?.key === key || (automatic && automaticMrnKey.current === key)) return;
    mrnRequest.current?.controller.abort();
    const controller = new AbortController();mrnRequest.current={key,controller};automaticMrnKey.current=key;
    const captured = ++revision.current;setChecking(true);setFeedback(null);setFeedbackError("");
    try { const result = await port.feedback(entry.formContext, values.mrn!, controller.signal);if (revision.current === captured) setFeedback(result); }
    catch { if (revision.current === captured) setFeedbackError("Semakan tidak tersedia. Pengesahan manual di kaunter masih boleh diteruskan."); }
    finally {
      if (revision.current === captured) setChecking(false);
      if (mrnRequest.current?.controller === controller) mrnRequest.current=null;
    }
  };
  const send = () => {
    const invalid = validation(definitions);if (!acknowledged) invalid.privacyAcknowledgement = "Baca dan akui notis demo sebelum menghantar.";
    if (category === "PENJAGA" && !termsAcknowledged) invalid.termsAcknowledgement = "Baca dan setujui terma kad penjaga.";
    reportErrors(invalid);
    if (Object.keys(invalid).length) {
      if (definitions.some(field => invalid[field.name])) setStep(definitions.some(field => common.has(field.name) && invalid[field.name]) ? 0 : 1);
      return;
    }
    // Whitelist the selected category and preserve raw input for the server's original-value HMAC.
    const formData = Object.fromEntries(definitions.filter(field => !(current.code === "PENJAGA" && feedback?.patient && field.name === "wardCode"))
      .map(field => [field.name, field.kind === "DESTINATIONS" ? (values[field.name] ?? "").split(",")
        : values[field.name] ?? (field.name === "identificationType" ? "IC" : "")]));
    const body: Submission = { formContext: entry.formContext, categoryCode: current.code, fieldSchemaVersion: schema.fieldSchemaVersion,
      formData, privacyAcknowledgement: { acknowledged: true, policyVersion: schema.privacy.policyVersion },
      ...(current.code === "PENJAGA" ? { termsAcknowledgement: { acknowledged: true as const, policyVersion: schema.terms.policyVersion } } : {}),
      ...(current.code === "PENJAGA" && feedback?.validationToken ? { mrnValidationToken: feedback.validationToken } : {}) };
    onSubmit(body, { context: contextKey(entry), category, values, step, acknowledged, termsAcknowledged, feedback });
  };
  const changeCategory = (value: string) => {
    mrnRequest.current?.controller.abort();mrnRequest.current=null;automaticMrnKey.current=null;
    revision.current++;setCategory(value);setFeedback(null);setFeedbackError("");setAcknowledged(false);setTermsAcknowledged(false);setChecking(false);setErrors({});
    // Retain common fields only: another category cannot inherit hidden MRN/company/purpose properties.
    setValues(previous => ({ ...Object.fromEntries(Object.entries(previous).filter(([name]) => common.has(name as FieldName))),
      identificationType: value === "EXECUTIVE" ? previous.identificationType ?? "IC" : "IC" }));
  };
  const feedbackText = feedback?.feedback === "MATCH" ? "Rekod pesakit ditemui. Pengesahan kakitangan masih diperlukan."
    : feedback?.feedback === "NO_MATCH" ? "Tiada rekod kemasukan aktif ditemui. Semak MRN atau dapatkan bantuan di kaunter."
    : feedback ? "Semakan MRN tidak tersedia. Teruskan untuk pengesahan manual." : feedbackError;
  return <div className="registration-form">
    <ol className="registration-stepper" role="list" aria-label="Kemajuan pendaftaran">
      {stepTitles.map((title, index) => <li key={title} aria-current={index === step ? "step" : undefined}
        data-complete={index < step}>
        <span className="registration-step-number" aria-hidden="true">{index < step ? <Check size={18} /> : index + 1}</span>
        {index < step && <span className="feedback-sr-only">Selesai: </span>}
        <span className="registration-step-name">{title}</span>
        <span className="registration-step-compact" aria-hidden="true">{compactStepLabels[index]}</span>
      </li>)}
    </ol>
    <div className="registration-step">
      <span>Langkah {step + 1} / {stepTitles.length}</span>
      <h3 ref={stage} tabIndex={-1}>{stepTitles[step]}</h3>
    </div>
    {step === 0 && <RegistrationField id="registration-category" label="Kategori pelawat">
      {control => <select {...control} value={category} onChange={event => changeCategory(event.target.value)}>
        {schema.categories.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>}
    </RegistrationField>}
    {step === 1 && <p className="registration-category"><span className="feedback-sr-only">Kategori pelawat: </span>{current.label}</p>}
    <div className="registration-fields">
      {visible.filter(field => !(category === "PENJAGA" && feedback?.patient && field.name === "wardCode")).map(field => {
        if (field.kind === "DESTINATIONS")
          return <LocationSelect key={field.name} field={field} value={values[field.name] ?? ""}
            destinations={selectableDestinations} error={errors[field.name]} onChange={value => update(field.name, value)} />;

        const id = "registration-" + field.name;
        if (field.kind === "SELECT" || field.kind === "DESTINATION") {
          const options = field.kind === "DESTINATION"
            ? selectableDestinations.map(item => ({ value: item.code, label: item.label }))
            : field.options;
          return <RegistrationField key={field.name} id={id} label={field.label} error={errors[field.name]}>
            {control => <select {...control} value={values[field.name] ?? (field.name === "identificationType" ? "IC" : "")}
              onChange={event => update(field.name, event.target.value)}>
              {field.name !== "identificationType" && <option value="">Pilih {field.label.toLowerCase()}</option>}
              {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>}
          </RegistrationField>;
        }

        const hint = field.rule === "DEMO_MRN" ? "Contoh sintetik: DEMO-MRN-4821"
          : field.hint;
        // IC accepts digits without separators. Keep the full keyboard for MRN and driving licences.
        const isIc = field.rule === "IDENTIFICATION" && (values.identificationType ?? "IC") === "IC";
        return <RegistrationField key={field.name} id={id} label={field.label}
          hint={errors[field.name] ? undefined : hint} error={errors[field.name]}>
          {control => <input {...control} value={values[field.name] ?? ""} type={field.kind === "PHONE" ? "tel" : "text"}
            inputMode={isIc ? "numeric" : undefined} autoComplete="off"
            onChange={event => update(field.name, event.target.value)}
            onBlur={field.name === "mrn" ? () => void checkMrn(true) : undefined} />}
        </RegistrationField>;
      })}
    </div>
    {step === 1 && category === "PENJAGA" && <div className="registration-mrn">
      <Button variant="secondary" busy={checking} onClick={() => void checkMrn()}>Semak MRN</Button>
      <p className="muted">MRN yang lengkap disemak automatik apabila anda meninggalkan medan. Gunakan butang untuk cuba semula atau teruskan untuk pengesahan manual.</p>
      {checking && <p role="status">Semakan MRN sedang dijalankan…</p>}
      {feedbackText && <p className="registration-mrn-feedback" role={feedbackError ? "alert" : "status"}>{feedbackText}</p>}
      {feedback?.patient && <section className="registration-mrn-result" aria-label="Maklumat pesakit">
        <span className="registration-mrn-source">Semakan MRN</span>
        <h4><CheckCircle2 size={20} aria-hidden="true" />Rekod pesakit ditemui</h4>
        <dl>
          <div><dt>Nama pesakit</dt><dd>{feedback.patient.patientName}</dd></div>
          <div><dt>Wad / Katil</dt><dd>{feedback.patient.wardLabel} / {feedback.patient.bed ?? "Tidak tersedia"}</dd></div>
        </dl>
        <p>Maklumat ini akan disemak oleh petugas kaunter.</p>
      </section>}
    </div>}
    {step === 2 && <><div className="registration-review-region" role="region" aria-label="Ringkasan pendaftaran">
      <dl className="registration-review">
      <div><dt>Kategori pelawat</dt><dd>{current.label}</dd></div>
      {definitions.map(field => <div key={field.name}>
      <dt>{field.name === "relationship" ? "Hubungan"
        : field.name.endsWith("Purpose") ? "Tujuan" : field.label}</dt>
      <dd>{field.rule === "PHONE" ? phoneForReview(values[field.name] ?? "")
        : field.name === "identificationType" ? values.identificationType ?? "IC" : field.kind === "DESTINATIONS"
        ? (values[field.name] ?? "").split(",").map(code => schema.destinations.find(item => item.code === code)?.label).join(", ")
        : field.kind === "DESTINATION" ? field.name === "wardCode" && feedback?.patient ? feedback.patient.wardLabel
        : schema.destinations.find(destination => destination.code === values[field.name])?.label : values[field.name]}</dd></div>)}</dl></div>
      {category === "PENJAGA" && <>
        {feedback?.patient && <p>{feedback.patient.patientName} · {feedback.patient.wardLabel} / {feedback.patient.bed ?? "Tidak tersedia"}</p>}
        <p className="registration-policy">{schema.terms.text}</p>
        <div className="registration-ack"><input id="registration-termsAcknowledgement" type="checkbox" checked={termsAcknowledged}
          aria-invalid={Boolean(errors.termsAcknowledgement)} aria-describedby={errors.termsAcknowledgement ? "registration-terms-error" : undefined}
          onChange={event => {setTermsAcknowledged(event.target.checked);setErrors(previous => ({...previous,termsAcknowledgement:undefined}));}} />
          <label htmlFor="registration-termsAcknowledgement">Saya bersetuju dengan terma kad akses penjaga.</label></div>
        {errors.termsAcknowledgement && <RegistrationFieldError id="registration-terms-error" icon>{errors.termsAcknowledgement}</RegistrationFieldError>}
      </>}
      <p className="registration-policy">{schema.privacy.text}</p>
      <div className="registration-ack"><input id="registration-privacyAcknowledgement" type="checkbox" checked={acknowledged}
        aria-invalid={Boolean(errors.privacyAcknowledgement)} aria-describedby={errors.privacyAcknowledgement ? "registration-privacy-error" : undefined}
        onChange={event => {setAcknowledged(event.target.checked);setErrors(previous => ({...previous,privacyAcknowledgement:undefined}));}} />
        <label htmlFor="registration-privacyAcknowledgement">Saya telah membaca dan mengakui notis demo ini.</label></div>
      {errors.privacyAcknowledgement && <RegistrationFieldError id="registration-privacy-error" icon>{errors.privacyAcknowledgement}</RegistrationFieldError>}</>}
    {step < 2 && <p className="registration-demo"><Info size={17} aria-hidden="true" />DEMO sahaja · Gunakan data sintetik.</p>}
    <div className="registration-actions">
      {step > 0 && <Button variant="secondary" onClick={() => {setErrors({});setStep(step - 1);}}><ArrowLeft size={17} aria-hidden="true" />Kembali</Button>}
      <Button disabled={checking} onClick={step === 2 ? send : next}>
        {step === 2 ? "Hantar pendaftaran" : <>Seterusnya<ArrowRight size={17} aria-hidden="true" /></>}
      </Button>
    </div>
  </div>;
}
