import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import type { DashboardStats } from "@/types";
import { getDashboardStats } from "@/lib/api";
import { lastNMonths, shamsiMonthName, formatToman, currentMonthPrefix } from "@/lib/dates";

function drugAmountLabel(form: string, amount: number): string {
  return form === "Syrup" ? `${amount.toLocaleString()} cc` : `${amount.toLocaleString()} units`;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [month, setMonth] = useState(currentMonthPrefix());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();

  const months = lastNMonths(12);

  useEffect(() => {
    setLoading(true);
    setLoadError("");
    getDashboardStats(month)
      .then(setStats)
      .catch((e) => setLoadError(String(e)))
      .finally(() => setLoading(false));
  }, [month]);

  const monthLabel = (prefix: string) => {
    const [y, m] = prefix.split("/");
    return `${shamsiMonthName(Number(m))} ${y}`;
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Monthly overview</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500">Month:</span>
          <select
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </select>
        </div>
      </div>

      {loadError && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
          Error loading stats: {loadError}
        </div>
      )}

      {loading ? (
        <div className="text-center text-slate-400 py-12">Loading...</div>
      ) : stats ? (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <StatCard label="Active Persons" value={stats.new_persons} sub="with records this month" highlight />
            <StatCard label="Payments Received" value={formatToman(stats.total_payments)} sub="Total Toman" />
            <StatCard label="Drug Records" value={stats.real_drug_count} sub="Dispensed this month" />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Drug stats */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-700 text-sm mb-3">Drugs Dispensed This Month</h3>
              {stats.drug_stats.length === 0 ? (
                <p className="text-slate-400 text-sm">No records this month</p>
              ) : (
                stats.drug_stats.map((d, i) => {
                  const max = stats.drug_stats[0].total_amount;
                  return (
                    <div key={i} className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-600">
                          {d.drug_type} · {d.brand_name} · {d.form}
                          {d.form === "Tablet" && ` · ${d.dosage}mg`}
                        </span>
                        <span className="font-semibold text-slate-800">{drugAmountLabel(d.form, d.total_amount)}</span>
                      </div>
                      <div className="bg-slate-100 rounded-full h-1.5">
                        <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${(d.total_amount / max) * 100}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Inventory */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-700 text-sm mb-3">Current Inventory Stock</h3>
              {stats.inventory_summary.length === 0 ? (
                <p className="text-slate-400 text-sm">No inventory</p>
              ) : (
                stats.inventory_summary.map((inv, i) => {
                  const isLow = inv.amount_remaining <= 0;
                  return (
                    <div key={i} className="flex justify-between items-center py-1.5 border-b border-slate-50 last:border-0">
                      <span className="text-sm text-slate-600">
                        {inv.drug_type} · {inv.brand_name} · {inv.form}
                        {inv.form === "Tablet" && ` · ${inv.dosage}mg`}
                      </span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isLow ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                        {isLow ? "⚠ " : ""}
                        {inv.form === "Syrup" ? `${inv.amount_remaining.toLocaleString()} cc` : `${inv.amount_remaining.toLocaleString()} units`}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Top debtors */}
          {stats.top_debtors.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-700 text-sm mb-3">Top Outstanding Debts</h3>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left text-xs text-slate-500 font-semibold uppercase pb-2">Person</th>
                    <th className="text-right text-xs text-slate-500 font-semibold uppercase pb-2">Debt (Toman)</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.top_debtors.map((d) => (
                    <tr key={d.id} className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer" onClick={() => navigate(`/persons/${d.id}`)}>
                      <td className="py-2 text-sm text-blue-600 hover:underline">{d.name} {d.family_name}</td>
                      <td className="py-2 text-sm font-semibold text-red-600 text-right">{d.debt.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

function StatCard({ label, value, sub, highlight }: { label: string; value: string | number; sub: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? "bg-blue-50 border-blue-200" : "bg-white border-slate-200"}`}>
      <div className={`text-xs font-semibold uppercase tracking-wide ${highlight ? "text-blue-600" : "text-slate-500"}`}>{label}</div>
      <div className={`text-2xl font-bold mt-1.5 ${highlight ? "text-blue-700" : "text-slate-800"}`}>{value}</div>
      <div className={`text-xs mt-1 ${highlight ? "text-blue-500" : "text-slate-400"}`}>{sub}</div>
    </div>
  );
}
