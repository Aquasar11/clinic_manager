import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import type { Person } from "@/types";
import { getPersons } from "@/lib/api";
import { formatToman } from "@/lib/dates";
import Modal from "@/components/Modal";
import PersonForm from "@/components/PersonForm";

export default function Persons() {
  const [persons, setPersons] = useState<Person[]>([]);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPersons(search, gender || undefined);
      setPersons(data);
    } finally {
      setLoading(false);
    }
  }, [search, gender]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Persons</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage patient records</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          + Add Person
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        <input
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="🔍  Search by name, family name, or national number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
          value={gender}
          onChange={(e) => setGender(e.target.value)}
        >
          <option value="">All Genders</option>
          <option value="M">Male</option>
          <option value="F">Female</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading...</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <Th>File #</Th>
                <Th>Name</Th>
                <Th>National Number</Th>
                <Th>Phone</Th>
                <Th>Last Drug</Th>
                <Th>Last Dispensed</Th>
                <Th>Debt</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {persons.length === 0 ? (
                <tr><td colSpan={8} className="py-8 text-center text-slate-400 text-sm">No persons found</td></tr>
              ) : (
                persons.map((p) => (
                  <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-slate-400">{p.file_number ?? "—"}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => navigate(`/persons/${p.id}`)} className="text-sm font-medium text-blue-600 hover:underline text-left">
                        {p.name} {p.family_name}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-slate-600">{p.national_number}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{p.phone_number ?? "—"}</td>
                    <td className="px-4 py-3">
                      {p.last_drug_type ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">{p.last_drug_type}</span>
                      ) : <span className="text-sm text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-slate-500">{p.last_drug_date ?? "—"}</td>
                    <td className="px-4 py-3">
                      {p.debt > 0 ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">{formatToman(p.debt)}</span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => navigate(`/persons/${p.id}`)} className="px-3 py-1 border border-slate-200 rounded text-xs hover:bg-slate-50">
                        Open
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-xs text-slate-400 mt-2">{persons.length} person{persons.length !== 1 ? "s" : ""} found</p>

      {showAdd && (
        <Modal title="Add New Person" onClose={() => setShowAdd(false)} maxWidth="max-w-2xl">
          <PersonForm
            onSaved={(p) => { setShowAdd(false); navigate(`/persons/${p.id}`); }}
            onCancel={() => setShowAdd(false)}
          />
        </Modal>
      )}
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{children}</th>;
}
