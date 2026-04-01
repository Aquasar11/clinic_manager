import { invoke } from "@tauri-apps/api/core";
import type {
  Person, PersonInput, Brand, InventoryRow, InventoryGroupRow, InventoryInput,
  PersonDrug, DrugInput, Payment, PaymentInput, LedgerEntry,
  DashboardStats, DrugType, DrugForm,
} from "@/types";

// --- Persons ---
export const getPersons = (search: string, gender_filter?: string) =>
  invoke<Person[]>("get_persons", { search, gender_filter: gender_filter ?? null });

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
export const getInventory = (type_filter?: string, form_filter?: string) =>
  invoke<InventoryRow[]>("get_inventory", {
    type_filter: type_filter || null,
    form_filter: form_filter || null,
  });

export const getInventoryGrouped = (
  type_filter: string | undefined,
  form_filter: string | undefined,
  month_prefix: string,
) =>
  invoke<InventoryGroupRow[]>("get_inventory_grouped", {
    type_filter: type_filter || null,
    form_filter: form_filter || null,
    month_prefix,
  });

export const addInventory = (data: InventoryInput) =>
  invoke<InventoryRow>("add_inventory", { data });

export const getStock = (drug_type: DrugType, brand_id: number, form: DrugForm, dosage: number) =>
  invoke<number>("get_stock", { drug_type, brand_id, form, dosage });

// --- Drugs ---
export const addRealDrug = (data: DrugInput) =>
  invoke<PersonDrug>("add_real_drug", { data });

export const getPersonDrugs = (person_id: number, record_type?: string) =>
  invoke<PersonDrug[]>("get_person_drugs", {
    person_id,
    record_type: record_type ?? null,
  });

// --- Payments ---
export const addPayment = (data: PaymentInput) =>
  invoke<Payment>("add_payment", { data });

export const getLedger = (person_id: number) =>
  invoke<LedgerEntry[]>("get_ledger", { person_id });

// --- Dashboard ---
export const getDashboardStats = (month_prefix: string) =>
  invoke<DashboardStats>("get_dashboard_stats", { month_prefix });

// --- Data ---
export const exportDb = (dest_path: string) =>
  invoke<void>("export_db", { dest_path });

export const importDb = (src_path: string) =>
  invoke<void>("import_db", { src_path });

export const exportJson = (dest_path: string) =>
  invoke<void>("export_json", { dest_path });

export const importJson = (src_path: string) =>
  invoke<void>("import_json", { src_path });
