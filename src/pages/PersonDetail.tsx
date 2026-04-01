import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import type { Person, PersonDrug, LedgerEntry, Brand } from "@/types";
import { getPerson, getPersonDrugs, getLedger, getBrands } from "@/lib/api";
import { formatToman } from "@/lib/dates";
import Modal from "@/components/Modal";
import PersonForm from "@/components/PersonForm";
import DrugForm from "@/components/DrugForm";
import PaymentForm from "@/components/PaymentForm";

type Tab = "info" | "drugs" | "payments";

export default function PersonDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const personId = Number(id);

  const [person, setPerson] = useState<Person | null>(null);
  const [drugs, setDrugs] = useState<PersonDrug[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [tab, setTab] = useState<Tab>("info");
  const [drugFilter, setDrugFilter] = useState<"all" | "formal" | "real">("all");
  const [drugSearch, setDrugSearch] = useState("");
  const [showEdit, setShowEdit] = useState(false);
  const [showAddFormal, setShowAddFormal] = useState(false);
  const [showAddReal, setShowAddReal] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);

  const loadPerson = useCallback(async () => {
    const p = await getPerson(personId);
    setPerson(p);
  }, [personId]);

  const loadDrugs = useCallback(async () => {
    const filter = drugFilter === "all" ? undefined : drugFilter;
    const data = await getPersonDrugs(personId, filter);
    setDrugs(data);
  }, [personId, drugFilter]);

  const loadLedger = useCallback(async () => {
    const data = await getLedger(personId);
    setLedger(data);
  }, [personId]);

  const loadBrands = useCallback(async () => {
    const data = await getBrands();
    setBrands(data);
  }, []);

  useEffect(() => { loadPerson(); loadBrands(); }, [loadPerson, loadBrands]);
  useEffect(() => { if (tab === "drugs") loadDrugs(); }, [tab, loadDrugs]);
  useEffect(() => { if (tab === "payments") loadLedger(); }, [tab, loadLedger]);

  if (!person) return <div className="p-6 text-slate-400">Loading...</div>;

  // Compute running balance for ledger
  let runningDebt = 0;
  const ledgerWithBalance = ledger.map((e) => {
    if (e.entry_type === "drug") runningDebt += e.amount;
    else runningDebt = Math.max(0, runningDebt - e.amount);
    return { ...e, balance: runningDebt };
  });

  const totalCharged = ledger.filter((e) => e.entry_type === "drug").reduce((s, e) => s + e.amount, 0);
  const totalPaid = ledger.filter((e) => e.entry_type === "payment").reduce((s, e) => s + e.amount, 0);

  const filteredDrugs = drugs.filter((d) => {
    if (!drugSearch) return true;
    const q = drugSearch.toLowerCase();
    return d.date.includes(q) || d.drug_type.toLowerCase().includes(q) || d.brand_name.toLowerCase().includes(q);
  });

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate("/persons")} className="text-blue-600 text-sm hover:underline">← Back</button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-800">{person.name} {person.family_name}</h1>
        </div>
        {person.debt > 0 && (
          <div className="px-4 py-2 bg-amber-50 border border-amber-200 rounded-lg text-sm font-semibold text-amber-700">
            Debt: {formatToman(person.debt)}
          </div>
        )}
        <button onClick={() => setShowEdit(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">Edit</button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-5">
        {(["info", "drugs", "payments"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2.5 text-sm font-medium capitalize transition-colors ${
              tab === t
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Info Tab */}
      {tab === "info" && (
        <div className="grid grid-cols-2 gap-3">
          {[
            ["National Number", person.national_number],
            ["File Number", person.file_number ?? "—"],
            ["Phone", person.phone_number ?? "—"],
            ["Father's Name", person.father_name ?? "—"],
            ["Age", person.age ?? "—"],
            ["Gender", person.gender === "M" ? "Male" : person.gender === "F" ? "Female" : "—"],
          ].map(([label, value]) => (
            <div key={label as string} className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">{label}</div>
              <div className="text-sm font-medium text-slate-800">{String(value)}</div>
            </div>
          ))}
          {person.notes && (
            <div className="col-span-2 bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">Notes</div>
              <div className="text-sm text-slate-700">{person.notes}</div>
            </div>
          )}
        </div>
      )}

      {/* Drugs Tab */}
      {tab === "drugs" && (
        <div>
          <div className="flex gap-3 mb-4 flex-wrap items-center">
            <div className="flex gap-2">
              {(["all", "formal", "real"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setDrugFilter(f)}
                  className={`px-3 py-1.5 rounded-md text-sm font-semibold border-2 transition-colors ${
                    drugFilter === f
                      ? f === "formal" ? "border-indigo-500 text-indigo-600 bg-indigo-50"
                        : f === "real" ? "border-emerald-500 text-emerald-600 bg-emerald-50"
                        : "border-slate-400 text-slate-600 bg-slate-100"
                      : "border-slate-200 text-slate-500 bg-white"
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <input
              className="flex-1 min-w-40 border border-slate-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Filter by date, type, brand..."
              value={drugSearch}
              onChange={(e) => setDrugSearch(e.target.value)}
            />
            <button onClick={() => setShowAddFormal(true)} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">+ Add Formal</button>
            <button onClick={() => setShowAddReal(true)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700">+ Add Real</button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <Th>Date</Th><Th>Kind</Th><Th>Type</Th><Th>Brand</Th><Th>Form</Th><Th>Dosage</Th><Th>Amount</Th><Th>Price (T)</Th>
                </tr>
              </thead>
              <tbody>
                {filteredDrugs.length === 0 ? (
                  <tr><td colSpan={8} className="py-6 text-center text-slate-400 text-sm">No records</td></tr>
                ) : (
                  filteredDrugs.map((d) => (
                    <tr key={d.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-sm font-mono text-slate-500">{d.date}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${d.record_type === "real" ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-700"}`}>
                          {d.record_type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5"><span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">{d.drug_type}</span></td>
                      <td className="px-4 py-2.5 text-sm">{d.brand_name}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{d.form}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{d.dosage}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{d.amount.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{d.price ? d.price.toLocaleString() : "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400 mt-2">Real drug prices are automatically added to debt.</p>
        </div>
      )}

      {/* Payments Tab */}
      {tab === "payments" && (
        <div>
          <div className="flex items-center justify-between mb-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div>
              <div className="text-xs text-amber-700 font-semibold uppercase tracking-wide">Current Debt</div>
              <div className="text-2xl font-bold text-amber-700 mt-1">{formatToman(person.debt)}</div>
              <div className="text-xs text-amber-600 mt-1">Charged: {formatToman(totalCharged)} · Paid: {formatToman(totalPaid)}</div>
            </div>
            <button onClick={() => setShowAddPayment(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">+ Add Payment</button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <Th>Date</Th><Th>Transaction</Th><Th>Amount (T)</Th><Th>Balance After</Th>
                </tr>
              </thead>
              <tbody>
                {ledgerWithBalance.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center text-slate-400 text-sm">No records</td></tr>
                ) : (
                  [...ledgerWithBalance].reverse().map((e, i) => (
                    <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-sm font-mono text-slate-500">{e.date}</td>
                      <td className="px-4 py-2.5">
                        {e.entry_type === "payment" ? (
                          <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">↓ Payment</span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">↑ Drug Charge</span>
                        )}
                      </td>
                      <td className={`px-4 py-2.5 text-sm font-semibold ${e.entry_type === "payment" ? "text-green-600" : "text-red-600"}`}>
                        {e.entry_type === "payment" ? "−" : "+"}{e.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-slate-600">{e.balance.toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      {showEdit && (
        <Modal title="Edit Person" onClose={() => setShowEdit(false)} maxWidth="max-w-2xl">
          <PersonForm person={person} onSaved={(p) => { setPerson(p); setShowEdit(false); }} onCancel={() => setShowEdit(false)} />
        </Modal>
      )}
      {showAddFormal && (
        <Modal title="Add Formal Drug" onClose={() => setShowAddFormal(false)}>
          <DrugForm personId={personId} recordType="formal" brands={brands}
            onSaved={() => { setShowAddFormal(false); loadDrugs(); }}
            onCancel={() => setShowAddFormal(false)}
            onBrandAdded={(b) => setBrands((bs) => [...bs, b])} />
        </Modal>
      )}
      {showAddReal && (
        <Modal title="Add Real Drug" onClose={() => setShowAddReal(false)}>
          <DrugForm personId={personId} recordType="real" brands={brands}
            onSaved={() => { setShowAddReal(false); loadDrugs(); loadPerson(); }}
            onCancel={() => setShowAddReal(false)}
            onBrandAdded={(b) => setBrands((bs) => [...bs, b])} />
        </Modal>
      )}
      {showAddPayment && (
        <Modal title="Add Payment" onClose={() => setShowAddPayment(false)} maxWidth="max-w-sm">
          <PaymentForm personId={personId} currentDebt={person.debt}
            onSaved={() => { setShowAddPayment(false); loadPerson(); loadLedger(); }}
            onCancel={() => setShowAddPayment(false)} />
        </Modal>
      )}
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{children}</th>;
}
