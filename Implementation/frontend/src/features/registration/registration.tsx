import { ToastNotice } from "../../components/ui/toast";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Button, InputField, StatusPanel } from "../../components/ui/primitives";
import { ClientError, safeError } from "../../lib/errors";
import type { Command } from "../../lib/api-client";
import { RegistrationEntry } from "../registration-qr/entry";
import type { EntryGrant, QrPort } from "../registration-qr/contracts";
import type { EntryVault } from "../../app/entry-token";
import { entryVault } from "../../app/entry";
import { registrationPort, type RegistrationPort, type RegistrationSchema, type FieldName, type FieldSpec,
  type Feedback, type Receipt, type Submission } from "./contracts";
import "./registration.css";

interface Draft {
  readonly context: string; readonly category: string; readonly values: Partial<Record<FieldName, string>>;
  readonly whatsappOptedIn?: boolean; readonly step: number; readonly acknowledged: boolean; readonly termsAcknowledged: boolean; readonly feedback: Feedback | null;
}
interface Pending { readonly command: Command<Receipt>; readonly original: Draft }
const common = new Set<FieldName>(["fullName", "identificationType", "identificationNumber", "phone"]);
const contextKey = (entry: EntryGrant) => entry.formContext.grantReference + ":" + entry.formContext.bindingVersion;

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
      <p className="muted">Pengesahan kakitangan masih diperlukan. Notifikasi WhatsApp bergantung pada persetujuan, konfigurasi dan status penghantaran.</p>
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
  </div>;
}

/** Three steps keep fields in memory, with toast validation and focus on the first invalid control. */
function RegistrationForm({ entry, port, initial, onDraft, onSubmit }: {
  entry: EntryGrant; port: RegistrationPort; initial: Draft | null;
  onDraft: (draft: Draft) => void; onSubmit: (body: Submission, draft: Draft) => void;
}) {
  const [schema, setSchema] = useState<RegistrationSchema | null>(null), [loading, setLoading] = useState(true), [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [category, setCategory] = useState(initial?.category ?? ""), [values, setValues] = useState(initial?.values ?? {});
  const [step, setStep] = useState(initial?.step ?? 0), [acknowledged, setAcknowledged] = useState(initial?.acknowledged ?? false);
  const [whatsappOptedIn, setWhatsappOptedIn] = useState(initial?.whatsappOptedIn ?? false);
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
  useEffect(() => { onDraft({ context: contextKey(entry), category, values, step, acknowledged, termsAcknowledged, whatsappOptedIn, feedback }); },
    [entry, category, values, step, acknowledged, termsAcknowledged, whatsappOptedIn, feedback, onDraft]);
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
        && (field.rule !== "IDENTIFICATION" || ((values.identificationType ?? "IC") === "IC"
          ? /^(?:[0-9]{12}|[0-9]{6}-[0-9]{2}-[0-9]{4})$/.test(normalized) : /^[A-Za-z0-9][A-Za-z0-9-]{4,29}$/.test(normalized)))
        && (field.rule !== "PHONE" || /^\+[0-9]{8,15}$/.test(normalized))
        && (field.rule !== "ENUM" || field.options.some(option => option.value === normalized))
        && (field.kind !== "DESTINATION" || selectableDestinations.some(option => option.code === normalized));
      if (!valid) next[field.name] = "Semak maklumat ini.";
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
      ...(schema.whatsapp && whatsappOptedIn ? { whatsappOptIn: { granted: true as const, policyVersion: schema.whatsapp.policyVersion } } : {}),
      formData, privacyAcknowledgement: { acknowledged: true, policyVersion: schema.privacy.policyVersion },
      ...(current.code === "PENJAGA" ? { termsAcknowledgement: { acknowledged: true as const, policyVersion: schema.terms.policyVersion } } : {}),
      ...(current.code === "PENJAGA" && feedback?.validationToken ? { mrnValidationToken: feedback.validationToken } : {}) };
    onSubmit(body, { context: contextKey(entry), category, values, step, acknowledged, termsAcknowledged, whatsappOptedIn, feedback });
  };
  const changeCategory = (value: string) => {
    mrnRequest.current?.controller.abort();mrnRequest.current=null;automaticMrnKey.current=null;
    revision.current++;setCategory(value);setFeedback(null);setFeedbackError("");setAcknowledged(false);setTermsAcknowledged(false);setWhatsappOptedIn(false);setChecking(false);setErrors({});
    // Retain common fields only: another category cannot inherit hidden MRN/company/purpose properties.
    setValues(previous => ({ ...Object.fromEntries(Object.entries(previous).filter(([name]) => common.has(name as FieldName))),
      identificationType: value === "EXECUTIVE" ? previous.identificationType ?? "IC" : "IC" }));
  };
  const feedbackText = feedback?.feedback === "MATCH" ? "Padanan demo. Pengesahan manual kakitangan masih diperlukan."
    : feedback?.feedback === "NO_MATCH" ? "Tiada padanan demo. Semak input atau teruskan untuk pengesahan manual."
    : feedback ? "Semakan demo tidak tersedia. Teruskan untuk pengesahan manual." : feedbackError;
  return <div className="registration-form">
    <p className="registration-demo"><ShieldCheck size={16} aria-hidden="true" />DEMO sahaja · Gunakan data sintetik.</p>
    {Object.values(errors).some(Boolean) && <ToastNotice revision={errorRevision} title="Sila semak maklumat borang">
      {Object.entries(errors).filter(([, error]) => error).map(([name, error]) => <p key={name}>{definitions.find(field => field.name === name)?.label ?? (name === "termsAcknowledgement" ? "Terma kad penjaga" : "Notis demo")}: {error}</p>)}
    </ToastNotice>}
    <div className="registration-step"><span>Langkah {step + 1} / 3</span>
      <h3 ref={stage} tabIndex={-1}>{step === 0 ? "Maklumat pelawat" : step === 1 ? "Butiran lawatan" : "Semak pendaftaran"}</h3></div>
    {step === 0 && <div className="field"><label htmlFor="registration-category">Kategori pelawat</label>
      <select id="registration-category" value={category} onChange={event => changeCategory(event.target.value)}>
        {schema.categories.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select></div>}
    <div className="registration-fields">{visible.filter(field => !(category === "PENJAGA" && feedback?.patient && field.name === "wardCode")).map(field =>
      field.kind === "DESTINATIONS" ? <fieldset className="registration-locations" key={field.name} id={"registration-" + field.name} tabIndex={-1}
        aria-describedby={errors[field.name] ? "registration-" + field.name + "-error" : undefined}>
        <legend>{field.label}</legend><p className="muted">{field.hint}</p>
        {selectableDestinations.map(location => {
          const selected = (values.destinationCodes ?? "").split(",").filter(Boolean);
          return <label key={location.code}><input type="checkbox" checked={selected.includes(location.code)}
            onChange={event => update("destinationCodes", (event.target.checked ? [...selected, location.code] : selected.filter(code => code !== location.code)).join(","))} />{location.label}</label>;
        })}
        {errors[field.name] && <span className="feedback-sr-only" id={"registration-" + field.name + "-error"}>{errors[field.name]}</span>}</fieldset>
      : field.kind === "SELECT" || field.kind === "DESTINATION"
      ? <div className="field" key={field.name}><label htmlFor={"registration-" + field.name}>{field.label}</label>
        <select id={"registration-" + field.name} value={values[field.name] ?? (field.name === "identificationType" ? "IC" : "")}
          aria-invalid={Boolean(errors[field.name])} aria-describedby={errors[field.name] ? "registration-" + field.name + "-error" : undefined}
          onChange={event => update(field.name, event.target.value)}>
          {field.name !== "identificationType" && <option value="">Pilih {field.label.toLowerCase()}</option>}
          {(field.kind === "DESTINATION" ? selectableDestinations.map(item => ({value:item.code,label:item.label})) : field.options)
            .map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
        {errors[field.name] && <span className="feedback-sr-only" id={"registration-" + field.name + "-error"}>{errors[field.name]}</span>}</div>
      : <InputField key={field.name} id={"registration-" + field.name} label={field.label} value={values[field.name] ?? ""}
        type={field.kind === "PHONE" ? "tel" : "text"} autoComplete="off"
        hint={errors[field.name] ? undefined : field.rule === "DEMO_MRN" ? "Contoh sintetik: DEMO-MRN-4821"
          : field.rule === "PHONE" ? "Contoh sintetik: +999123456789" : field.hint || undefined}
        error={errors[field.name]} onChange={event => update(field.name, event.target.value)}
        onBlur={field.name === "mrn" ? () => void checkMrn(true) : undefined} />)}</div>
    {step === 1 && category === "PENJAGA" && <div className="registration-mrn">
      <Button variant="secondary" busy={checking} onClick={() => void checkMrn()}>Semak MRN demo</Button>
      <p className="muted">MRN yang lengkap disemak automatik apabila anda meninggalkan medan. Gunakan butang untuk cuba semula atau teruskan untuk pengesahan manual.</p>
      {checking && <p role="status">Semakan MRN demo sedang dijalankan…</p>}{feedbackText && <ToastNotice tone={feedbackError ? "error" : "info"}>{feedbackText}</ToastNotice>}
      {feedback?.patient && <dl className="registration-review" aria-label="Pesakit MOCK / SYNTHETIC">
        <div><dt>Nama pesakit (MOCK / SYNTHETIC)</dt><dd>{feedback.patient.patientName}</dd></div>
        <div><dt>Wad / Katil</dt><dd>{feedback.patient.wardLabel} / {feedback.patient.bed ?? "Tidak tersedia"}</dd></div>
      </dl>}</div>}
    {step === 2 && <><div className="registration-review-region" tabIndex={0} role="region" aria-label="Ringkasan pendaftaran, tatal untuk butiran">
      <dl className="registration-review">{definitions.map(field => <div key={field.name}>
      <dt>{field.name === "relationship" ? "Hubungan"
        : field.name.endsWith("Purpose") ? "Tujuan" : field.label}</dt>
      <dd>{field.name === "identificationType" ? values.identificationType ?? "IC" : field.kind === "DESTINATIONS"
        ? (values[field.name] ?? "").split(",").map(code => schema.destinations.find(item => item.code === code)?.label).join(", ")
        : field.kind === "DESTINATION" ? field.name === "wardCode" && feedback?.patient ? feedback.patient.wardLabel
        : schema.destinations.find(destination => destination.code === values[field.name])?.label : values[field.name]}</dd></div>)}</dl></div>
      {category === "PENJAGA" && <>
        {feedback?.patient && <p>MOCK / SYNTHETIC · {feedback.patient.patientName} · {feedback.patient.wardLabel} / {feedback.patient.bed ?? "Tidak tersedia"}</p>}
        <p className="registration-policy">{schema.terms.text}</p>
        <div className="registration-ack"><input id="registration-termsAcknowledgement" type="checkbox" checked={termsAcknowledged}
          aria-invalid={Boolean(errors.termsAcknowledgement)} aria-describedby={errors.termsAcknowledgement ? "registration-terms-error" : undefined}
          onChange={event => {setTermsAcknowledged(event.target.checked);setErrors(previous => ({...previous,termsAcknowledgement:undefined}));}} />
          <label htmlFor="registration-termsAcknowledgement">Saya bersetuju dengan terma kad akses penjaga.</label></div>
        {errors.termsAcknowledgement && <p id="registration-terms-error" className="feedback-sr-only">{errors.termsAcknowledgement}</p>}
      </>}
      <p className="registration-policy">{schema.privacy.text}</p>
      <div className="registration-ack"><input id="registration-privacyAcknowledgement" type="checkbox" checked={acknowledged}
        aria-invalid={Boolean(errors.privacyAcknowledgement)} aria-describedby={errors.privacyAcknowledgement ? "registration-privacy-error" : undefined}
        onChange={event => {setAcknowledged(event.target.checked);setErrors(previous => ({...previous,privacyAcknowledgement:undefined}));}} />
        <label htmlFor="registration-privacyAcknowledgement">Saya telah membaca dan mengakui notis demo ini.</label></div>
      {/* Optional provider consent is never inferred from privacy or pass terms. */}
      {schema.whatsapp && <section aria-label="WhatsApp pilihan">
        <p className="registration-policy">{schema.whatsapp.text}</p>
        <p className="muted">Satu mesej bagi setiap pass yang dikeluarkan. Berbilang pass menerima berbilang mesej.</p>
        <div className="registration-ack"><input id="registration-whatsapp" type="checkbox" checked={whatsappOptedIn}
          onChange={event => setWhatsappOptedIn(event.target.checked)} />
          <label htmlFor="registration-whatsapp">{schema.whatsapp.policyVersion === "whatsapp-trial-demo-v1" ? "Pilihan: Saya bersetuju menerima mesej ujian pratakrif Twilio melalui WhatsApp." : "Pilihan: Saya bersetuju menerima butiran pass melalui WhatsApp."}</label></div>
      </section>}
      {schema.notificationStatus === "TRYOUT_RESTRICTED" && <p className="muted">WhatsApp HSAAS belum tersedia dalam akaun Tryout ini. Pendaftaran masih boleh diteruskan.</p>}
      {errors.privacyAcknowledgement && <p id="registration-privacy-error" className="feedback-sr-only">{errors.privacyAcknowledgement}</p>}</>}
    <div className="registration-actions">{step > 0 && <Button variant="secondary" onClick={() => {setErrors({});setStep(step - 1);}}>Kembali</Button>}
      <Button disabled={checking} onClick={step === 2 ? send : next}>{step === 2 ? "Hantar pendaftaran" : "Seterusnya"}</Button></div>
  </div>;
}
