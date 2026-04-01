import { useState, useEffect } from "react";
import type { Brand, DrugInput, PersonDrug } from "@/types";
import { DRUG_TYPES, DRUG_FORMS } from "@/types";
import { addFormalDrug, addRealDrug, getStock } from "@/lib/api";
import { todayShamsi, isValidShamsi } from "@/lib/dates";
import BrandSelect from "./BrandSelect";

interface Props {
  personId: number;
  recordType: "formal" | "real";
  brands: Brand[];
  onSaved: (d: PersonDrug) => void;
  onCancel: () => void;
  onBrandAdded: (b: Brand) => void;
}

export default function DrugForm({ personId, recordType, brands, onSaved, onCancel, onBrandAdded }: Props) {
  const [form, setForm] = useState<DrugInput>({
    person_id: personId, record_type: recordType,
    drug_type: "Methadone", brand_id: 0, form: "Syrup",
    dosage: 0, amount: 0, date: todayShamsi(), price: undefined,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [availableStock, setAvailableStock] = useState<number | null>(null);

  // Fetch available stock when relevant fields change (real only)
  useEffect(() => {
    if (recordType !== "real" || !form.brand_id || !form.dosage) {
      setAvailableStock(null);
      return;
    }
    getStock(form.drug_type, form.brand_id, form.form, form.dosage)
      .then(setAvailableStock)
      .catch(() => setAvailableStock(null));
  }, [recordType, form.drug_type, form.brand_id, form.form, form.dosage]);

  const set = (k: keyof DrugInput, v: unknown) =>
    setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.brand_id) e.brand_id = "Required";
    if (!form.dosage || form.dosage <= 0) e.dosage = "Must be > 0";
    if (!form.amount || form.amount <= 0) e.amount = "Must be > 0";
    if (!isValidShamsi(form.date)) e.date = "Invalid date (YYYY/MM/DD)";
    if (recordType === "real" && (!form.price || form.price <= 0)) e.price = "Required for real records";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError("");
    try {
      const saved = recordType === "real"
        ? await addRealDrug(form)
        : await addFormalDrug(form);
      onSaved(saved);
    } catch (err: unknown) {
      setServerError(String(err));
    } finally {
      setSaving(false);
    }
  };

  const isReal = recordType === "real";
  const accent = isReal ? "bg-emerald-600 hover:bg-emerald-700" : "bg-indigo-600 hover:bg-indigo-700";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {isReal && availableStock !== null && (
        <div className={`rounded-md px-3 py-2 text-sm ${availableStock === 0 ? "bg-red-50 text-red-700 border border-red-200" : "bg-blue-50 text-blue-700 border border-blue-200"}`}>
          Available stock for selected drug: <strong>{availableStock.toLocaleString()}</strong> {form.form === "Syrup" ? "cc" : "units"}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Type *">
          <select className={inp(false)} value={form.drug_type} onChange={(e) => set("drug_type", e.target.value)}>
            {DRUG_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Brand *" error={errors.brand_id}>
          <BrandSelect brands={brands} value={form.brand_id || ""} onChange={(id) => set("brand_id", id)} onBrandAdded={onBrandAdded} error={errors.brand_id} />
        </Field>
        <Field label="Form *">
          <select className={inp(false)} value={form.form} onChange={(e) => set("form", e.target.value)}>
            {DRUG_FORMS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </Field>
        <Field label="Dosage *" error={errors.dosage}>
          <input type="number" className={inp(!!errors.dosage)} value={form.dosage || ""} onChange={(e) => set("dosage", Number(e.target.value))} placeholder={form.form === "Syrup" ? "mg/cc" : "mg"} min={0} max={1000000} />
        </Field>
        <Field label="Amount *" error={errors.amount}>
          <input type="number" className={inp(!!errors.amount)} value={form.amount || ""} onChange={(e) => set("amount", Number(e.target.value))} min={0} max={1000000000} />
        </Field>
        <Field label="Date *" error={errors.date}>
          <input className={inp(!!errors.date) + " font-mono"} value={form.date} onChange={(e) => set("date", e.target.value)} maxLength={10} />
        </Field>
        {isReal && (
          <Field label="Price (Toman) *" error={errors.price} className="col-span-2">
            <input type="number" className={inp(!!errors.price)} value={form.price ?? ""} onChange={(e) => set("price", e.target.value ? Number(e.target.value) : undefined)} placeholder="Will be added to debt" min={0} max={10000000000} />
          </Field>
        )}
      </div>

      {serverError && (
        <p className="text-red-600 text-sm bg-red-50 rounded-md p-2 border border-red-200">{serverError}</p>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-slate-300 rounded-md text-sm hover:bg-slate-50">Cancel</button>
        <button type="submit" disabled={saving} className={`px-4 py-2 text-white rounded-md text-sm disabled:opacity-50 ${accent}`}>
          {saving ? "Saving..." : isReal ? "Save Real Drug" : "Save Formal Drug"}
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
  return `border rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${hasError ? "border-red-400" : "border-slate-300"} w-full bg-white`;
}
