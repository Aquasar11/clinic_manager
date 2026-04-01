import { useState } from "react";
import type { Person, PersonInput } from "@/types";
import { DRUG_TYPES } from "@/types";
import { addPerson, updatePerson } from "@/lib/api";

interface Props {
  person?: Person;
  onSaved: (p: Person) => void;
  onCancel: () => void;
}

const empty: PersonInput = {
  name: "", family_name: "", national_number: "",
  file_number: undefined, phone_number: "", father_name: "",
  age: undefined, gender: undefined, notes: "",
  formal_drug_type: undefined,
};

export default function PersonForm({ person, onSaved, onCancel }: Props) {
  const [form, setForm] = useState<PersonInput>(
    person
      ? {
          name: person.name, family_name: person.family_name,
          national_number: person.national_number,
          file_number: person.file_number, phone_number: person.phone_number ?? "",
          father_name: person.father_name ?? "", age: person.age,
          gender: person.gender, notes: person.notes ?? "",
          formal_drug_type: person.formal_drug_type,
        }
      : empty
  );
  const [errors, setErrors] = useState<Partial<Record<keyof PersonInput, string>>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (k: keyof PersonInput, v: unknown) =>
    setForm((f) => ({ ...f, [k]: v }));

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.family_name.trim()) e.family_name = "Required";
    if (!/^\d{10}$/.test(form.national_number)) e.national_number = "Must be exactly 10 digits";
    if (form.age !== undefined && (form.age < 1 || form.age > 120)) e.age = "1–120";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError("");
    try {
      const data: PersonInput = {
        ...form,
        phone_number: form.phone_number?.trim() || undefined,
        father_name: form.father_name?.trim() || undefined,
        notes: form.notes?.trim() || undefined,
      };
      const saved = person
        ? await updatePerson(person.id, data)
        : await addPerson(data);
      onSaved(saved);
    } catch (err: unknown) {
      setServerError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Name *" error={errors.name}>
          <input className={inp(!!errors.name)} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="First name" />
        </Field>
        <Field label="Family Name *" error={errors.family_name}>
          <input className={inp(!!errors.family_name)} value={form.family_name} onChange={(e) => set("family_name", e.target.value)} placeholder="Last name" />
        </Field>
        <Field label="National Number *" error={errors.national_number}>
          <input className={inp(!!errors.national_number)} value={form.national_number} onChange={(e) => set("national_number", e.target.value)} placeholder="10 digits" maxLength={10} style={{ fontFamily: "monospace" }} />
        </Field>
        <Field label="File Number">
          <input type="number" className={inp(false)} value={form.file_number ?? ""} onChange={(e) => set("file_number", e.target.value ? Number(e.target.value) : undefined)} placeholder="Optional" min={1} max={999999999} />
        </Field>
        <Field label="Phone Number">
          <input className={inp(false)} value={form.phone_number ?? ""} onChange={(e) => set("phone_number", e.target.value)} placeholder="e.g. 09121234567" />
        </Field>
        <Field label="Father's Name">
          <input className={inp(false)} value={form.father_name ?? ""} onChange={(e) => set("father_name", e.target.value)} placeholder="Father's first name" />
        </Field>
        <Field label="Age" error={errors.age}>
          <input type="number" className={inp(!!errors.age)} value={form.age ?? ""} onChange={(e) => set("age", e.target.value ? Number(e.target.value) : undefined)} placeholder="Years" min={1} max={120} />
        </Field>
        <Field label="Gender">
          <select className={inp(false)} value={form.gender ?? ""} onChange={(e) => set("gender", e.target.value || undefined)}>
            <option value="">— Select —</option>
            <option value="M">Male</option>
            <option value="F">Female</option>
          </select>
        </Field>
        <Field label="Formal Drug Type">
          <select className={inp(false)} value={form.formal_drug_type ?? ""} onChange={(e) => set("formal_drug_type", e.target.value || undefined)}>
            <option value="">— None —</option>
            {DRUG_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Notes" className="col-span-2">
          <textarea className={inp(false) + " resize-y"} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={2} placeholder="Any notes..." />
        </Field>
      </div>

      {serverError && <p className="text-red-600 text-sm bg-red-50 rounded p-2">{serverError}</p>}

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-slate-300 rounded-md text-sm hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:opacity-50">
          {saving ? "Saving..." : person ? "Update Person" : "Save Person"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  );
}

function inp(hasError: boolean) {
  return `border rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${hasError ? "border-red-400" : "border-slate-300"} w-full`;
}
