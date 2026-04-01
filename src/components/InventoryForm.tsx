import { useState } from "react";
import type { Brand, InventoryInput, InventoryRow } from "@/types";
import { DRUG_TYPES, DRUG_FORMS } from "@/types";
import { addInventory } from "@/lib/api";
import { todayShamsi, isValidShamsi } from "@/lib/dates";
import BrandSelect from "./BrandSelect";

interface Props {
  brands: Brand[];
  onSaved: (row: InventoryRow) => void;
  onCancel: () => void;
  onBrandAdded: (b: Brand) => void;
}

export default function InventoryForm({ brands, onSaved, onCancel, onBrandAdded }: Props) {
  const [form, setForm] = useState<InventoryInput>({
    drug_type: "Methadone", brand_id: 0, form: "Syrup",
    dosage: 0, amount: 0, date: todayShamsi(), price: undefined,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (k: keyof InventoryInput, v: unknown) =>
    setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.brand_id) e.brand_id = "Required";
    if (!form.dosage || form.dosage <= 0) e.dosage = "Must be > 0";
    if (!form.amount || form.amount <= 0) e.amount = "Must be > 0";
    if (!isValidShamsi(form.date)) e.date = "Invalid date (YYYY/MM/DD)";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError("");
    try {
      const row = await addInventory(form);
      onSaved(row);
    } catch (err: unknown) {
      setServerError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
          <input type="number" className={inp(!!errors.amount)} value={form.amount || ""} onChange={(e) => set("amount", Number(e.target.value))} placeholder={form.form === "Syrup" ? "Total cc" : "Total units"} min={0} max={1000000000} />
        </Field>
        <Field label="Date *" error={errors.date}>
          <input className={inp(!!errors.date) + " font-mono"} value={form.date} onChange={(e) => set("date", e.target.value)} placeholder={todayShamsi()} maxLength={10} />
        </Field>
        <Field label="Price (Toman)" className="col-span-2">
          <input type="number" className={inp(false)} value={form.price ?? ""} onChange={(e) => set("price", e.target.value ? Number(e.target.value) : undefined)} placeholder="Total purchase price" min={0} max={10000000000} />
        </Field>
      </div>

      {serverError && <p className="text-red-600 text-sm bg-red-50 rounded p-2">{serverError}</p>}

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-slate-300 rounded-md text-sm hover:bg-slate-50">Cancel</button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:opacity-50">
          {saving ? "Saving..." : "Save"}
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
