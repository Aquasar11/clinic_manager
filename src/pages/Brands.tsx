import { useState, useEffect } from "react";
import type { Brand } from "@/types";
import { getBrands, addBrand, deleteBrand } from "@/lib/api";

export default function Brands() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [deleteErrors, setDeleteErrors] = useState<Record<number, string>>({});

  useEffect(() => {
    getBrands().then(setBrands);
  }, []);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    setAddError("");
    try {
      const brand = await addBrand(newName.trim());
      setBrands((bs) => [...bs, brand]);
      setNewName("");
    } catch (e: unknown) {
      setAddError(String(e));
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleteErrors((e) => ({ ...e, [id]: "" }));
    try {
      await deleteBrand(id);
      setBrands((bs) => bs.filter((b) => b.id !== id));
    } catch (e: unknown) {
      setDeleteErrors((err) => ({ ...err, [id]: String(e) }));
    }
  };

  const builtin = brands.filter((b) => b.is_builtin);
  const custom = brands.filter((b) => !b.is_builtin);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800">Brands</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage drug brands</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 max-w-2xl">
        <div className="text-sm font-semibold text-slate-700 mb-1">Built-in Brands</div>
        <p className="text-xs text-slate-400 mb-3">These cannot be deleted.</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {builtin.map((b) => (
            <span key={b.id} className="px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-700 text-sm rounded-lg font-medium">
              {b.name}
            </span>
          ))}
        </div>

        <div className="text-sm font-semibold text-slate-700 mb-1">Custom Brands</div>
        <p className="text-xs text-slate-400 mb-3">Custom brands can be removed if not used in any record.</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {custom.length === 0 && <span className="text-sm text-slate-400 italic">No custom brands yet</span>}
          {custom.map((b) => (
            <div key={b.id} className="flex flex-col">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 text-slate-700 text-sm rounded-lg font-medium">
                {b.name}
                <button onClick={() => handleDelete(b.id)} className="text-slate-400 hover:text-red-500 text-lg leading-none ml-1 transition-colors">×</button>
              </span>
              {deleteErrors[b.id] && <p className="text-red-500 text-xs mt-0.5">{deleteErrors[b.id]}</p>}
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 pt-4">
          <div className="text-sm font-semibold text-slate-700 mb-2">Add New Brand</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              placeholder="Brand name..."
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button onClick={handleAdd} disabled={adding || !newName.trim()} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
              {adding ? "Adding..." : "+ Add"}
            </button>
          </div>
          {addError && <p className="text-red-500 text-sm mt-1">{addError}</p>}
        </div>
      </div>
    </div>
  );
}
