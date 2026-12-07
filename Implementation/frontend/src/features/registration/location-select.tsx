import { useRef } from "react";
import { Minus } from "lucide-react";
import { Button } from "../../components/ui/primitives";
import type { FieldSpec, RegistrationSchema } from "./contracts";

/** A native dropdown adds locations without changing the existing ordered multi-location draft or request. */
export function LocationSelect({ field, value, destinations, error, onChange }: {
  field: FieldSpec; value: string; destinations: RegistrationSchema["destinations"]; error?: string; onChange: (value: string) => void;
}) {
  const picker = useRef<HTMLSelectElement>(null);
  const selected = value.split(",").filter(Boolean), id = `registration-${field.name}`;
  const description = [field.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return <div className="field registration-locations">
    <label htmlFor={id}>{field.label}</label>
    {field.hint && <p className="muted registration-location-hint" id={`${id}-hint`}>{field.hint}</p>}
    <select ref={picker} id={id} value="" aria-invalid={Boolean(error)} aria-describedby={description || undefined}
      onChange={event => {
        const code = event.target.value;
        if (selected.length < 50 && !selected.includes(code) && destinations.some(destination => destination.code === code))
          onChange([...selected, code].join(","));
      }}>
      <option value="">{selected.length ? "Tambah lokasi" : "Pilih lokasi"}</option>
      {destinations.filter(destination => !selected.includes(destination.code)).map(destination =>
        <option key={destination.code} value={destination.code} disabled={selected.length >= 50}>{destination.label}</option>)}
    </select>
    {selected.length > 0 && <ul className="registration-selected-locations" aria-label="Lokasi dipilih">{selected.map(code => {
      const label = destinations.find(destination => destination.code === code)?.label ?? code;
      return <li className="registration-selected-location" key={code}>
        <span>{label}</span>
        <Button variant="ghost" className="registration-remove-location" aria-label={`Buang lokasi ${label}`} title={`Buang ${label}`} onClick={() => {
          onChange(selected.filter(current => current !== code).join(","));
          picker.current?.focus();
        }}><Minus size={18} aria-hidden="true" /></Button>
      </li>;
    })}</ul>}
    {selected.length >= 50 && <p className="muted registration-location-hint">Maksimum 50 lokasi. Buang satu lokasi sebelum menambah yang lain.</p>}
    {destinations.length === 0 && <p role="status" className="muted registration-location-hint">Tiada lokasi tersedia. Sila dapatkan bantuan di kaunter.</p>}
    {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
  </div>;
}
