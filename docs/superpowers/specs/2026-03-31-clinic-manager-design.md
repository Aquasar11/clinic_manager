# Clinic Manager — Design Specification

**Date:** 2026-03-31
**Status:** Approved

---

## 1. Purpose

A local, offline, portable desktop application for a drug-assisted treatment clinic. Manages patient records, drug prescriptions (formal and real), drug inventory, and payments. Runs on a Windows laptop as a single portable `.exe` with no installation required. Developed and tested on Ubuntu Linux.

---

## 2. Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Desktop shell | Tauri 2 | ~20 MB portable exe, uses OS WebView2 (pre-installed Win10/11) |
| Frontend | React 18 + TypeScript | Component model fits tabbed UI and forms |
| Styling | Tailwind CSS + shadcn/ui | Clean professional look, accessible components |
| Database | SQLite via `tauri-plugin-sql` | Local file, easy to export/copy |
| Routing | React Router v6 | SPA navigation |
| Forms | React Hook Form + Zod | Validation with schema |
| Persian dates | `jalaali-js` | Shamsi ↔ Gregorian conversion |
| Testing (frontend) | Vitest + React Testing Library | Unit + component tests |
| Testing (backend) | Rust built-in `#[test]` | Tauri command logic tests |

**Build targets:**
- Linux (Ubuntu): `tauri build` → `.AppImage` for local testing
- Windows: `tauri build --target x86_64-pc-windows-msvc` → portable `.exe`

---

## 3. Navigation Structure

```
Sidebar
├── Dashboard
├── Inventory
├── Persons
└── Settings
    ├── Brands
    └── Export / Import
```

Person detail is a sub-page of Persons, not a sidebar item. It contains three tabs: **Info**, **Drugs**, **Payments**.

---

## 4. Data Model

### 4.1 `persons`
| Field | Type | Constraints |
|---|---|---|
| id | INTEGER PK | autoincrement |
| name | TEXT | NOT NULL |
| family_name | TEXT | NOT NULL |
| national_number | TEXT | NOT NULL, UNIQUE, exactly 10 digits |
| file_number | INTEGER | 1–999999999, nullable |
| phone_number | TEXT | nullable |
| father_name | TEXT | nullable |
| age | INTEGER | nullable |
| gender | TEXT | 'M' or 'F', nullable |
| notes | TEXT | nullable |
| debt | INTEGER | DEFAULT 0, 0–10,000,000,000 |
| created_at | TEXT | ISO datetime |
| updated_at | TEXT | ISO datetime |

### 4.2 `drug_brands`
| Field | Type | Constraints |
|---|---|---|
| id | INTEGER PK | autoincrement |
| name | TEXT | NOT NULL, UNIQUE |
| is_builtin | INTEGER | 0 or 1 (built-ins: Zagros, Faran, Soha, Tamad, Daru Pakhsh) |

### 4.3 `inventory`
| Field | Type | Constraints |
|---|---|---|
| id | INTEGER PK | autoincrement |
| drug_type | TEXT | NOT NULL: 'Methadone', 'B2', 'Opium' |
| brand_id | INTEGER | FK → drug_brands.id, NOT NULL |
| form | TEXT | NOT NULL: 'Syrup', 'Tablet' |
| dosage | INTEGER | NOT NULL, 0–1,000,000 |
| amount_added | INTEGER | NOT NULL, 0–1,000,000,000 (original qty added) |
| amount_remaining | INTEGER | NOT NULL (decremented when real drugs dispensed) |
| date | TEXT | NOT NULL, Shamsi date string 'YYYY/MM/DD' |
| price | INTEGER | nullable, 0–10,000,000,000 |
| created_at | TEXT | ISO datetime |

**Inventory key:** Stock is tracked per `(drug_type, brand_id, form, dosage)` combination. `amount_remaining` is decremented when a real drug record is added for a person. Multiple inventory rows for the same combination are consumed oldest-first (FIFO).

### 4.4 `person_drugs`
| Field | Type | Constraints |
|---|---|---|
| id | INTEGER PK | autoincrement |
| person_id | INTEGER | FK → persons.id, NOT NULL |
| record_type | TEXT | NOT NULL: 'formal' or 'real' |
| drug_type | TEXT | NOT NULL: 'Methadone', 'B2', 'Opium' |
| brand_id | INTEGER | FK → drug_brands.id, NOT NULL |
| form | TEXT | NOT NULL: 'Syrup', 'Tablet' |
| dosage | INTEGER | NOT NULL, 0–1,000,000 |
| amount | INTEGER | NOT NULL, 0–1,000,000,000 |
| date | TEXT | NOT NULL, Shamsi 'YYYY/MM/DD' |
| price | INTEGER | required for 'real', nullable for 'formal', 0–10,000,000,000 |
| created_at | TEXT | ISO datetime |

### 4.5 `payments`
| Field | Type | Constraints |
|---|---|---|
| id | INTEGER PK | autoincrement |
| person_id | INTEGER | FK → persons.id, NOT NULL |
| amount | INTEGER | NOT NULL, 0–10,000,000,000 |
| date | TEXT | NOT NULL, Shamsi 'YYYY/MM/DD' |
| created_at | TEXT | ISO datetime |

---

## 5. Business Logic

### 5.1 Debt Tracking
- When a **real** drug record is saved: `persons.debt += person_drugs.price`
- When a **payment** is saved: `persons.debt -= payments.amount`
- Debt can reach 0 but not go negative (warn user if overpayment).
- Both operations update `persons.updated_at`.

### 5.2 Inventory Deduction
- When a real drug record is added, the system checks total `amount_remaining` across all inventory rows matching `(drug_type, brand_id, form, dosage)`.
- If total remaining < requested amount → **block with error message**: "Not enough stock. Available: X, requested: Y."
- If sufficient → deduct from oldest inventory rows first (FIFO by `date`).
- Both the check and deduction happen in a single SQLite transaction.

### 5.3 Formal Drug Records
- Formal records do NOT affect inventory or debt.
- Formal records have no required price field.

### 5.4 Shamsi Dates
- All dates stored as `TEXT` in `'YYYY/MM/DD'` Shamsi format.
- `jalaali-js` handles conversion for display and input parsing.
- A custom date input component accepts Shamsi strings with basic format validation.

---

## 6. Pages & Components

### 6.1 Dashboard
- Month selector (Shamsi month/year).
- Stat cards: new persons this month, total payments received, real drug records count, formal drug records count.
- Drug dispensed chart: amount per drug/brand combination for the month.
- Inventory stock table with low-stock highlight (configurable threshold, default: <10% of last added batch).
- Top 5 debtors table.

### 6.2 Inventory Page
- Filterable table: drug type, form.
- Columns: date, type, brand, form, dosage, amount added, remaining, price.
- "+ Add to Inventory" button → modal form.

### 6.3 Persons Page
- Search input: searches name, family name, national number simultaneously.
- Filter: gender dropdown.
- Table columns: file number, name, national number, phone, age, gender, debt.
- Click name or "Open" → Person Detail page.
- "+ Add Person" → modal form.

### 6.4 Person Detail
Three tabs:

**Info tab:** All person fields displayed in a grid. Edit button opens edit form. Debt shown prominently in amber/red banner.

**Drugs tab:**
- Toggle buttons to show All / Formal / Real records.
- Filter input by date/type/brand.
- Table: date, kind (formal/real badge), type, brand, form, dosage, amount, price.
- "+ Add Formal" and "+ Add Real" buttons → separate modal forms.
- Real drug form shows available stock for the selected drug combination and blocks save if insufficient.

**Payments tab:**
- Debt summary bar: current debt, total charged, total paid.
- Combined ledger table: payments (green) and drug charges (red) in chronological order, showing running debt after each entry.
- "+ Add Payment" button → small modal: amount + date.

### 6.5 Brands Page
- Displays all brands as tags. Built-in brands shown in blue, non-deletable. Custom brands have × button (disabled if brand is referenced in any record).
- Add new brand: text input + button.

### 6.6 Export / Import Page
- Export JSON: serializes all tables to a single JSON file, user picks save location via Tauri file dialog.
- Export SQLite: copies the `.db` file to a user-chosen location.
- Import JSON: reads JSON file, shows confirmation warning, replaces all data in a transaction, restarts app.
- Import SQLite: replaces the `.db` file, restarts app.

---

## 7. Testing Plan

### Frontend (Vitest + React Testing Library)
- Business logic utilities: debt calculation, inventory deduction logic, Shamsi date formatting/parsing.
- Form validation schemas (Zod): required fields, digit lengths, numeric ranges.
- Component tests: persons table renders correctly, drug form blocks submit when insufficient stock.

### Backend (Rust `#[test]`)
- Tauri commands: `add_real_drug` returns error when stock insufficient, `add_payment` correctly updates debt.
- Database migrations run without error on fresh database.

### Manual smoke test checklist
1. Add a person, verify they appear in the list.
2. Add drug to inventory, verify stock shows correctly.
3. Add a real drug record to a person, verify inventory decrements and debt increases.
4. Attempt to add a real drug exceeding stock, verify error is shown.
5. Add a payment, verify debt decreases.
6. Export JSON, import it on a fresh database, verify data matches.
7. Dashboard month filter shows correct counts.

---

## 8. File Structure

```
/
├── src/                          # React frontend
│   ├── components/
│   │   ├── ui/                   # shadcn/ui base components
│   │   ├── PersonForm.tsx
│   │   ├── DrugForm.tsx
│   │   ├── PaymentForm.tsx
│   │   ├── InventoryForm.tsx
│   │   └── ShamsiDateInput.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Inventory.tsx
│   │   ├── Persons.tsx
│   │   ├── PersonDetail.tsx
│   │   ├── Brands.tsx
│   │   └── ExportImport.tsx
│   ├── lib/
│   │   ├── db.ts                 # All SQL queries (via tauri-plugin-sql)
│   │   ├── dates.ts              # Shamsi helpers using jalaali-js
│   │   └── validations.ts        # Zod schemas
│   ├── types/
│   │   └── index.ts              # TypeScript interfaces for all entities
│   └── main.tsx
├── src-tauri/
│   ├── src/
│   │   ├── main.rs
│   │   ├── commands/
│   │   │   ├── inventory.rs      # add_inventory, get_inventory
│   │   │   ├── persons.rs        # CRUD for persons
│   │   │   ├── drugs.rs          # add_drug, check_stock (with transaction)
│   │   │   ├── payments.rs       # add_payment, get_ledger
│   │   │   └── data.rs           # export/import commands
│   │   └── db/
│   │       └── migrations.rs     # SQL schema migrations
│   └── tauri.conf.json
├── docs/
│   └── superpowers/specs/
│       └── 2026-03-31-clinic-manager-design.md
├── mockups/                      # HTML design mockups (reference only)
└── package.json
```

---

## 9. Key Decisions

- **Dates stored as text strings** (`YYYY/MM/DD` Shamsi) — avoids timezone conversion issues, directly displayable.
- **Debt stored on the person row** — computed incrementally (not recalculated from history) for fast reads. The payments tab ledger reconstructs the running balance from the event log for display only.
- **FIFO inventory deduction** — oldest stock consumed first, consistent with real-world pharmacy practice.
- **No user accounts** — single-user local app, no auth required.
- **Import replaces all data** — simpler than merge logic; user is warned clearly beforehand.
