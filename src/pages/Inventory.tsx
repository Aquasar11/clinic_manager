import { useState, useEffect, useCallback } from "react";
import type { InventoryGroupRow, Brand } from "@/types";
import { DRUG_TYPES } from "@/types";
import { getInventoryGrouped, getBrands } from "@/lib/api";
import { currentMonthPrefix } from "@/lib/dates";
import Modal from "@/components/Modal";
import InventoryForm from "@/components/InventoryForm";

function amountLabel(form: string, amount: number): string {
  return form === "Syrup" ? `${amount.toLocaleString()} cc` : `${amount.toLocaleString()} units`;
}

function dosageLabel(form: string, dosage: number): string {
  return form === "Syrup" ? "—" : `${dosage} mg`;
}

export default function Inventory() {
  const [rows, setRows] = useState<InventoryGroupRow[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [formFilter, setFormFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(DRUG_TYPES));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, b] = await Promise.all([
        getInventoryGrouped(typeFilter || undefined, formFilter || undefined, currentMonthPrefix()),
        getBrands(),
      ]);
      setRows(data);
      setBrands(b);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, formFilter]);

  useEffect(() => { load(); }, [load]);

  const toggleExpand = (type: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  // Group rows by drug_type
  const grouped = DRUG_TYPES.reduce<Record<string, InventoryGroupRow[]>>((acc, t) => {
    acc[t] = rows.filter((r) => r.drug_type === t);
    return acc;
  }, {});

  // Apply type filter to visible groups
  const visibleTypes = typeFilter ? [typeFilter] : DRUG_TYPES;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Inventory</h1>
          <p className="text-sm text-slate-500 mt-0.5">Drug stock management</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          + Add to Inventory
        </button>
      </div>

      <div className="flex gap-3 mb-4">
        <select
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">All Types</option>
          {DRUG_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
          value={formFilter}
          onChange={(e) => setFormFilter(e.target.value)}
        >
          <option value="">All Forms</option>
          <option>Syrup</option>
          <option>Tablet</option>
        </select>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading...</div>
      ) : (
        <div className="space-y-3">
          {visibleTypes.map((drugType) => {
            const typeRows = grouped[drugType] ?? [];
            const isOpen = expanded.has(drugType);
            const totalRemaining = typeRows.reduce((s, r) => s + r.total_remaining, 0);
            const totalDispensed = typeRows.reduce((s, r) => s + r.monthly_dispensed, 0);
            const hasNegative = typeRows.some((r) => r.total_remaining < 0);

            return (
              <div key={drugType} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {/* Group header — always shown */}
                <button
                  onClick={() => toggleExpand(drugType)}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-800">{isOpen ? "▼" : "▶"}</span>
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">{drugType}</span>
                    {typeRows.length === 0 && (
                      <span className="text-xs text-slate-400">No stock</span>
                    )}
                  </div>
                  {typeRows.length > 0 && (
                    <div className="flex items-center gap-6 text-sm">
                      <div className="text-right">
                        <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Remaining</div>
                        <div className={`font-bold ${hasNegative ? "text-red-600" : totalRemaining === 0 ? "text-amber-600" : "text-emerald-600"}`}>
                          {totalRemaining.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Dispensed This Month</div>
                        <div className="font-semibold text-slate-700">{totalDispensed.toLocaleString()}</div>
                      </div>
                    </div>
                  )}
                </button>

                {/* Expanded detail rows */}
                {isOpen && typeRows.length > 0 && (
                  <div className="border-t border-slate-100">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                          <Th>Brand</Th>
                          <Th>Form</Th>
                          <Th>Dosage</Th>
                          <Th>Remaining</Th>
                          <Th>Dispensed This Month</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {typeRows.map((r, i) => {
                          const isNeg = r.total_remaining < 0;
                          const isLow = !isNeg && r.total_remaining === 0;
                          return (
                            <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                              <td className="px-4 py-2.5 text-sm font-medium">{r.brand_name}</td>
                              <td className="px-4 py-2.5 text-sm text-slate-600">{r.form}</td>
                              <td className="px-4 py-2.5 text-sm text-slate-600">{dosageLabel(r.form, r.dosage)}</td>
                              <td className="px-4 py-2.5">
                                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${isNeg ? "bg-red-100 text-red-700" : isLow ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
                                  {isNeg && "⚠ "}{amountLabel(r.form, r.total_remaining)}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-sm text-slate-600">{amountLabel(r.form, r.monthly_dispensed)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <Modal title="Add Drug to Inventory" onClose={() => setShowAdd(false)}>
          <InventoryForm
            brands={brands}
            onSaved={() => { setShowAdd(false); load(); }}
            onCancel={() => setShowAdd(false)}
            onBrandAdded={(b) => setBrands((bs) => [...bs, b])}
          />
        </Modal>
      )}
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{children}</th>;
}
