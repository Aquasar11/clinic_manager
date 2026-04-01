import { useState } from "react";
import type { Brand } from "@/types";
import { addBrand } from "@/lib/api";

interface Props {
  brands: Brand[];
  value: number | "";
  onChange: (id: number) => void;
  onBrandAdded: (brand: Brand) => void;
  error?: string;
}

export default function BrandSelect({ brands, value, onChange, onBrandAdded, error }: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value === "__add__") {
      setShowAdd(true);
    } else {
      onChange(Number(e.target.value));
    }
  };

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    setAddError("");
    try {
      const brand = await addBrand(newName.trim());
      onBrandAdded(brand);
      onChange(brand.id);
      setNewName("");
      setShowAdd(false);
    } catch (e: unknown) {
      setAddError(String(e));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <select
        value={value}
        onChange={handleSelectChange}
        className={`border rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white ${
          error ? "border-red-400" : "border-slate-300"
        }`}
      >
        <option value="">— Select Brand —</option>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
        <option disabled>──────────</option>
        <option value="__add__">+ Add new brand...</option>
      </select>
      {error && <p className="text-red-500 text-xs">{error}</p>}

      {showAdd && (
        <div className="flex gap-2 items-center mt-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New brand name..."
            className="border border-slate-300 rounded-md px-3 py-1.5 text-sm flex-1 outline-none focus:ring-2 focus:ring-blue-500"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            autoFocus
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => { setShowAdd(false); setNewName(""); }}
            className="px-3 py-1.5 border border-slate-300 text-sm rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      )}
      {addError && <p className="text-red-500 text-xs">{addError}</p>}
    </div>
  );
}
