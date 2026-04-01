import { useState } from "react";
import { save, open } from "@tauri-apps/plugin-dialog";
import { exportDb, importDb, exportJson, importJson } from "@/lib/api";

export default function ExportImport() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setWorking(true);
    setStatus("");
    setError("");
    try {
      await fn();
      setStatus("Done!");
    } catch (e: unknown) {
      setError(String(e));
    } finally {
      setWorking(false);
    }
  };

  const handleExportDb = () => run(async () => {
    const path = await save({ defaultPath: "clinic-backup.db", filters: [{ name: "SQLite DB", extensions: ["db"] }] });
    if (!path) return;
    await exportDb(path);
    setStatus("Database exported successfully.");
  });

  const handleExportJson = () => run(async () => {
    const path = await save({ defaultPath: "clinic-backup.json", filters: [{ name: "JSON", extensions: ["json"] }] });
    if (!path) return;
    await exportJson(path);
    setStatus("JSON exported successfully.");
  });

  const handleImportDb = () => run(async () => {
    const path = await open({ filters: [{ name: "SQLite DB", extensions: ["db"] }] });
    if (!path) return;
    if (!confirm("⚠️ Importing will REPLACE all current data. Are you sure?")) return;
    await importDb(typeof path === "string" ? path : path[0]);
    setStatus("Database imported. Please restart the app to load new data.");
  });

  const handleImportJson = () => run(async () => {
    const path = await open({ filters: [{ name: "JSON", extensions: ["json"] }] });
    if (!path) return;
    if (!confirm("⚠️ Importing will REPLACE all current data. Are you sure?")) return;
    await importJson(typeof path === "string" ? path : path[0]);
    setStatus("JSON imported successfully. Please restart the app.");
  });

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800">Export / Import</h1>
        <p className="text-sm text-slate-500 mt-0.5">Move data between devices or create backups</p>
      </div>

      <div className="max-w-lg space-y-4">
        {/* Export */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-700 mb-1">Export Data</h2>
          <p className="text-sm text-slate-400 mb-4">Save a copy of all your data.</p>
          <div className="space-y-3">
            <ExportCard
              title="Export as SQLite Database"
              desc="Direct copy of the database file. Fastest way to migrate."
              onAction={handleExportDb}
              disabled={working}
              btnLabel="Export .db"
            />
            <ExportCard
              title="Export as JSON"
              desc="Human-readable format. Good for backups and inspection."
              onAction={handleExportJson}
              disabled={working}
              btnLabel="Export JSON"
            />
          </div>
        </div>

        {/* Import */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-700 mb-1">Import Data</h2>
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm text-amber-700 mb-4">
            ⚠️ Importing will <strong>replace all current data</strong>. Export a backup first.
          </div>
          <div className="space-y-3">
            <ExportCard
              title="Import from SQLite Database"
              desc="Restore from a .db file exported from this app."
              onAction={handleImportDb}
              disabled={working}
              btnLabel="Choose .db File"
              variant="outline"
            />
            <ExportCard
              title="Import from JSON"
              desc="Restore from a JSON export file."
              onAction={handleImportJson}
              disabled={working}
              btnLabel="Choose JSON File"
              variant="outline"
            />
          </div>
        </div>

        {status && <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-sm text-green-700">{status}</div>}
        {error && <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>}
      </div>
    </div>
  );
}

function ExportCard({ title, desc, onAction, disabled, btnLabel, variant = "primary" }: {
  title: string; desc: string; onAction: () => void; disabled: boolean; btnLabel: string; variant?: "primary" | "outline";
}) {
  return (
    <div className="flex items-center justify-between border border-slate-100 rounded-lg p-3">
      <div>
        <div className="text-sm font-medium text-slate-700">{title}</div>
        <div className="text-xs text-slate-400 mt-0.5">{desc}</div>
      </div>
      <button
        onClick={onAction}
        disabled={disabled}
        className={`ml-4 px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50 whitespace-nowrap ${
          variant === "primary"
            ? "bg-blue-600 text-white hover:bg-blue-700"
            : "border border-slate-300 text-slate-600 hover:bg-slate-50"
        }`}
      >
        {btnLabel}
      </button>
    </div>
  );
}
