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

  // Group rows by drug_type
  const grouped = DRUG_TYPES.reduce<Record<string, InventoryGroupRow[]>>((acc, t) => {
    acc[t] = rows.filter((r) => r.drug_type === t);
    return acc;
  }, {});

  // Apply type filter to visible groups
  const visibleTypes = typeFilter ? [typeFilter] : DRUG_TYPES;

  // Compute per-type totals for summary cards
  const typeSummary = DRUG_TYPES.map((t) => {
    const typeRows = grouped[t] ?? [];
    return {
      type: t,
      totalRemaining: typeRows.reduce((s, r) => s + r.total_remaining, 0),
      totalDispensed: typeRows.reduce((s, r) => s + r.monthly_dispensed, 0),
      hasNegative: typeRows.some((r) => r.total_remaining < 0),
      hasStock: typeRows.length > 0,
    };
  });

  // Determine detail rows to show: all rows matching filters (sorted by type)
  const detailRows = rows.filter((r) => !typeFilter || r.drug_type === typeFilter);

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

      {/* Drug type summary cards — horizontal row */}
      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading...</div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {typeSummary.map(({ type, totalRemaining, totalDispensed, hasNegative, hasStock }) => {
              const isActive = typeFilter === type;
              return (
                <button
                  key={type}
                  onClick={() => setTypeFilter(isActive ? "" : type)}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${
                    isActive
                      ? "border-blue-400 bg-blue-50 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                      isActive ? "bg-blue-200 text-blue-800" : "bg-blue-100 text-blue-700"
                    }`}>{type}</span>
                    {!hasStock && (
                      <span className="text-xs text-slate-400">No stock</span>
                    )}
                  </div>
                  {hasStock ? (
                    <div className="flex justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-0.5">Remaining</div>
                        <div className={`text-lg font-bold ${
                          hasNegative ? "text-red-600" : totalRemaining === 0 ? "text-amber-600" : "text-emerald-600"
                        }`}>
                          {totalRemaining.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-0.5">This Month</div>
                        <div className="text-lg font-bold text-slate-700">{totalDispensed.toLocaleString()}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-slate-400 mt-1">No inventory entries</div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Form filter */}
          <div className="flex items-center gap-3 mb-4">
            {typeFilter && (
              <span className="text-sm text-slate-500">
                Showing: <strong>{typeFilter}</strong>
                <button onClick={() => setTypeFilter("")} className="ml-2 text-blue-600 hover:underline text-xs">clear</button>
              </span>
            )}
            <select
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500 ml-auto"
              value={formFilter}
              onChange={(e) => setFormFilter(e.target.value)}
            >
              <option value="">All Forms</option>
              <option>Syrup</option>
              <option>Tablet</option>
            </select>
          </div>

          {/* Detail table */}
          {detailRows.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400">
              No inventory entries{typeFilter ? ` for ${typeFilter}` : ""}{formFilter ? ` (${formFilter})` : ""}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <Th>Type</Th>
                    <Th>Brand</Th>
                    <Th>Form</Th>
                    <Th>Dosage</Th>
                    <Th>Remaining</Th>
                    <Th>Dispensed This Month</Th>
                  </tr>
                </thead>
                <tbody>
                  {detailRows.map((r, i) => {
                    const isNeg = r.total_remaining < 0;
                    const isLow = !isNeg && r.total_remaining === 0;
                    return (
                      <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="px-4 py-2.5">
                          <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">{r.drug_type}</span>
                        </td>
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
        </>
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
