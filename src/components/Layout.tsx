import { NavLink, Outlet } from "react-router-dom";

const nav = [
  { to: "/dashboard", icon: "📊", label: "Dashboard" },
  { to: "/inventory", icon: "🧪", label: "Inventory" },
  { to: "/persons", icon: "👥", label: "Persons" },
];

const settings = [
  { to: "/brands", icon: "🏷️", label: "Brands" },
  { to: "/export-import", icon: "💾", label: "Export / Import" },
];

export default function Layout() {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      {/* Sidebar */}
      <aside className="w-52 bg-slate-800 flex flex-col flex-shrink-0">
        <div className="px-4 py-4 text-slate-400 text-xs font-bold tracking-widest uppercase border-b border-slate-700">
          Clinic Manager
        </div>
        <nav className="flex-1 py-2">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-700"
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          <div className="px-4 pt-4 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            Settings
          </div>
          {settings.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-700"
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
