import { useState } from "react";
import type { Payment, PaymentInput } from "@/types";
import { addPayment } from "@/lib/api";
import { todayShamsi, isValidShamsi, formatToman } from "@/lib/dates";

interface Props {
  personId: number;
  currentDebt: number;
  onSaved: (p: Payment) => void;
  onCancel: () => void;
}

export default function PaymentForm({ personId, currentDebt, onSaved, onCancel }: Props) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayShamsi());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!amount || Number(amount) <= 0) e.amount = "Must be greater than zero";
    if (!isValidShamsi(date)) e.date = "Invalid date (YYYY/MM/DD)";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError("");
    try {
      const data: PaymentInput = { person_id: personId, amount: Number(amount), date };
      const saved = await addPayment(data);
      onSaved(saved);
    } catch (err: unknown) {
      setServerError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <p className="text-sm text-slate-500">
        Current debt: <span className="font-semibold text-amber-600">{formatToman(currentDebt)}</span>
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Amount (Toman) *</label>
          <input
            type="number"
            className={`border rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full ${errors.amount ? "border-red-400" : "border-slate-300"}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 500000"
            min={1}
            max={10000000000}
          />
          {errors.amount && <p className="text-red-500 text-xs">{errors.amount}</p>}
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Date *</label>
          <input
            className={`border rounded-md px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500 w-full ${errors.date ? "border-red-400" : "border-slate-300"}`}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            maxLength={10}
          />
          {errors.date && <p className="text-red-500 text-xs">{errors.date}</p>}
        </div>
      </div>

      {serverError && <p className="text-red-600 text-sm bg-red-50 rounded p-2">{serverError}</p>}

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-slate-300 rounded-md text-sm hover:bg-slate-50">Cancel</button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:opacity-50">
          {saving ? "Saving..." : "Save Payment"}
        </button>
      </div>
    </form>
  );
}
