import { invoke } from "@tauri-apps/api/core";
import type {
  Person, PersonInput, Brand, InventoryRow, InventoryGroupRow, InventoryInput,
  PersonDrug, DrugInput, Payment, PaymentInput, LedgerEntry,
  DashboardStats, DrugType, DrugForm,
} from "@/types";

// Tauri 2: #[tauri::command] renames function parameters to camelCase.
// Struct fields passed inside a "data" object keep their original snake_case names.

// --- Persons ---
export const getPersons = (search: string, genderFilter?: string) =>
  invoke<Person[]>("get_persons", { search, genderFilter: genderFilter ?? null });

export const getPerson = (id: number) =>
  invoke<Person>("get_person", { id });

export const addPerson = (data: PersonInput) =>
  invoke<Person>("add_person", { data });

export const updatePerson = (id: number, data: PersonInput) =>
  invoke<Person>("update_person", { id, data });

// --- Brands ---
export const getBrands = () => invoke<Brand[]>("get_brands");

export const addBrand = (name: string) => invoke<Brand>("add_brand", { name });

export const deleteBrand = (id: number) => invoke<void>("delete_brand", { id });

// --- Inventory ---
export const getInventory = (typeFilter?: string, formFilter?: string) =>
  invoke<InventoryRow[]>("get_inventory", {
    typeFilter: typeFilter || null,
    formFilter: formFilter || null,
  });

export const getInventoryGrouped = (
  typeFilter: string | undefined,
  formFilter: string | undefined,
  monthPrefix: string,
) =>
  invoke<InventoryGroupRow[]>("get_inventory_grouped", {
    typeFilter: typeFilter || null,
    formFilter: formFilter || null,
    monthPrefix,
  });

export const addInventory = (data: InventoryInput) =>
  invoke<InventoryRow>("add_inventory", { data });

export const getStock = (drugType: DrugType, brandId: number, form: DrugForm, dosage: number) =>
  invoke<number>("get_stock", { drugType, brandId, form, dosage });

// --- Drugs ---
export const addRealDrug = (data: DrugInput) =>
  invoke<PersonDrug>("add_real_drug", { data });

export const getPersonDrugs = (personId: number, recordType?: string) =>
  invoke<PersonDrug[]>("get_person_drugs", {
    personId,
    recordType: recordType ?? null,
  });

// --- Payments ---
export const addPayment = (data: PaymentInput) =>
  invoke<Payment>("add_payment", { data });

export const getLedger = (personId: number) =>
  invoke<LedgerEntry[]>("get_ledger", { personId });

// --- Dashboard ---
export const getDashboardStats = (monthPrefix: string) =>
  invoke<DashboardStats>("get_dashboard_stats", { monthPrefix });

// --- Data ---
export const exportDb = (destPath: string) =>
  invoke<void>("export_db", { destPath });

export const importDb = (srcPath: string) =>
  invoke<void>("import_db", { srcPath });

export const exportJson = (destPath: string) =>
  invoke<void>("export_json", { destPath });

export const importJson = (srcPath: string) =>
  invoke<void>("import_json", { srcPath });
