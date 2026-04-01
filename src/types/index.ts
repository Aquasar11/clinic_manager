export interface Person {
  id: number;
  name: string;
  family_name: string;
  national_number: string;
  file_number?: number;
  phone_number?: string;
  father_name?: string;
  age?: number;
  gender?: "M" | "F";
  notes?: string;
  debt: number;
  created_at: string;
  updated_at: string;
  formal_drug_type?: DrugType;
  last_drug_type?: string;
  last_drug_date?: string;
}

export interface PersonInput {
  name: string;
  family_name: string;
  national_number: string;
  file_number?: number;
  phone_number?: string;
  father_name?: string;
  age?: number;
  gender?: "M" | "F";
  notes?: string;
  formal_drug_type?: DrugType;
}

export interface Brand {
  id: number;
  name: string;
  is_builtin: boolean;
}

export interface InventoryRow {
  id: number;
  drug_type: DrugType;
  brand_id: number;
  brand_name: string;
  form: DrugForm;
  dosage: number;
  amount_added: number;
  amount_remaining: number;
  date: string;
  price?: number;
  created_at: string;
}

export interface InventoryGroupRow {
  drug_type: DrugType;
  brand_id: number;
  brand_name: string;
  form: DrugForm;
  dosage: number;
  total_remaining: number;
  monthly_dispensed: number;
}

export interface InventoryInput {
  drug_type: DrugType;
  brand_id: number;
  form: DrugForm;
  dosage: number;
  amount: number;
  date: string;
  price?: number;
}

export interface PersonDrug {
  id: number;
  person_id: number;
  record_type: "real";
  drug_type: DrugType;
  brand_id: number;
  brand_name: string;
  form: DrugForm;
  dosage: number;
  amount: number;
  date: string;
  price?: number;
  created_at: string;
}

export interface DrugInput {
  person_id: number;
  record_type: "real";
  drug_type: DrugType;
  brand_id: number;
  form: DrugForm;
  dosage: number;
  amount: number;
  date: string;
  price?: number;
}

export interface Payment {
  id: number;
  person_id: number;
  amount: number;
  date: string;
  created_at: string;
}

export interface PaymentInput {
  person_id: number;
  amount: number;
  date: string;
}

export interface LedgerEntry {
  entry_type: "payment" | "drug";
  date: string;
  amount: number;
  created_at: string;
}

export interface DrugStat {
  drug_type: DrugType;
  brand_name: string;
  form: DrugForm;
  dosage: number;
  total_amount: number;
}

export interface InventorySummary {
  drug_type: DrugType;
  brand_name: string;
  form: DrugForm;
  dosage: number;
  amount_remaining: number;
}

export interface TopDebtor {
  id: number;
  name: string;
  family_name: string;
  debt: number;
}

export interface DashboardStats {
  new_persons: number;
  total_payments: number;
  real_drug_count: number;
  drug_stats: DrugStat[];
  inventory_summary: InventorySummary[];
  top_debtors: TopDebtor[];
}

export type DrugType = "Methadone" | "B2" | "Opium";
export type DrugForm = "Syrup" | "Tablet";

export const DRUG_TYPES: DrugType[] = ["Methadone", "B2", "Opium"];
export const DRUG_FORMS: DrugForm[] = ["Syrup", "Tablet"];
