import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Persons from "./pages/Persons";
import PersonDetail from "./pages/PersonDetail";
import Brands from "./pages/Brands";
import ExportImport from "./pages/ExportImport";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="persons" element={<Persons />} />
          <Route path="persons/:id" element={<PersonDetail />} />
          <Route path="brands" element={<Brands />} />
          <Route path="export-import" element={<ExportImport />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
