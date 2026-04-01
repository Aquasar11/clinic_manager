import { useState, useEffect, useCallback } from "react";
import type { InventoryRow, Brand } from "@/types";
import { getInventory, getBrands } from "@/lib/api";
import { formatToman } from "@/lib/dates";
import Modal from "@/components/Modal";
import InventoryForm from "@/components/InventoryForm";

export default function Inventory() {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [formFilter, setFormFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, b] = await Promise.all([
        getInventory(typeFilter || undefined, formFilter || undefined),
        getBrands(),
      ]);
      setRows(data);
      setBrands(b);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, formFilter]);

  useEffect(() => { load(); }, [load]);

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
        <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          <option>Methadone</option>
          <option>B2</option>
          <option>Opium</option>
        </select>
        <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500" value={formFilter} onChange={(e) => setFormFilter(e.target.value)}>
          <option value="">All Forms</option>
          <option>Syrup</option>
          <option>Tablet</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading...</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <Th>Date</Th><Th>Type</Th><Th>Brand</Th><Th>Form</Th><Th>Dosage</Th><Th>Added</Th><Th>Remaining</Th><Th>Price (T)</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} className="py-8 text-center text-slate-400 text-sm">No inventory records</td></tr>
              ) : (
                rows.map((r) => {
                  const isLow = r.amount_remaining < r.amount_added * 0.1;
                  return (
                    <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-sm font-mono text-slate-500">{r.date}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">{r.drug_type}</span>
                      </td>
                      <td className="px-4 py-2.5 text-sm">{r.brand_name}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{r.form}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{r.dosage.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{r.amount_added.toLocaleString()}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${isLow ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                          {isLow ? "⚠️ " : ""}{r.amount_remaining.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{r.price ? r.price.toLocaleString() : "—"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && (
        <Modal title="Add Drug to Inventory" onClose={() => setShowAdd(false)}>
          <InventoryForm
            brands={brands}
            onSaved={(row) => { setRows((rs) => [row, ...rs]); setShowAdd(false); }}
            onCancel={() => setShowAdd(false)}
            onBrandAdded={(b) => setBrands((bs) => [...bs, b])}
          />
        </Modal>
      )}
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{children}</th>;
}
