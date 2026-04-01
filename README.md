# Clinic Manager

A lightweight, fully offline desktop application for managing drug-assisted treatment clinics. Runs locally on a laptop — no internet, no server, no installation required.

[![Build](https://github.com/Aquasar11/clinic_manager/actions/workflows/build.yml/badge.svg)](https://github.com/Aquasar11/clinic_manager/actions/workflows/build.yml)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

- **Patient management** — add, edit, and search patients by name, family name, or national number
- **Drug inventory** — track purchased stock with automatic low-stock warnings; inventory is deducted on every real dispensing record
- **Formal & real prescriptions** — record what a patient *should* take (formal) and what they *actually* took (real) as independent records
- **Debt tracking** — real drug prices are automatically added to the patient's debt; payments reduce it
- **Payment history** — a combined ledger shows all drug charges and payments with a running balance
- **Dashboard** — monthly summary: active patients, total payments, drugs dispensed, inventory stock, and top debtors
- **Brand management** — built-in brands plus the ability to add custom ones at any time
- **Export / Import** — back up and restore all data as a SQLite file or JSON, making it easy to move data between devices
- **Shamsi (Jalali) dates** — all dates use the Persian calendar
- **Portable** — single executable, no installation needed on Windows

---

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | [Tauri 2](https://tauri.app) (Rust) |
| Frontend | React 18 + TypeScript |
| Styling | Tailwind CSS |
| Database | SQLite via [rusqlite](https://github.com/rusqlite/rusqlite) (bundled) |
| Persian dates | [jalaali-js](https://github.com/jalaali/jalaali-js) |
| Testing | Vitest (frontend) · Rust built-in tests (backend) |

---

## Download

Pre-built binaries are produced automatically by GitHub Actions on every push to `main`.

**[→ Download latest build](https://github.com/Aquasar11/clinic_manager/actions/workflows/build.yml)**

1. Click the latest successful workflow run
2. Scroll to **Artifacts** at the bottom
3. Download `windows` or `linux`

| Platform | File | Notes |
|---|---|---|
| Windows | `clinic-manager.exe` | Portable — just run it, no install needed |
| Windows | `Clinic Manager_*_x64-setup.exe` | NSIS installer (optional) |
| Linux | `Clinic Manager_*.deb` | Debian/Ubuntu package |
| Linux | `clinic-manager` | Raw binary |

> **Windows requirement:** WebView2 runtime — pre-installed on all Windows 10 (after 2022 updates) and Windows 11 machines.

---

## Development Setup

### Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Rust](https://rustup.rs) (stable)
- Linux system dependencies (Ubuntu/Debian):

```bash
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf
```

### Install & run

```bash
git clone https://github.com/Aquasar11/clinic_manager.git
cd clinic_manager
npm install
npm run tauri dev
```

---

## Building

### Linux (from Ubuntu)

```bash
npm run tauri build -- --bundles deb
```

Output: `src-tauri/target/x86_64-unknown-linux-gnu/release/bundle/deb/`

### Windows (from Windows)

```bash
npm run tauri build
```

Output: `src-tauri/target/x86_64-pc-windows-msvc/release/clinic-manager.exe`

### CI (GitHub Actions)

Both platforms are built automatically on every push to `main`. See [`.github/workflows/build.yml`](.github/workflows/build.yml).

---

## Testing

```bash
# Frontend tests (date utilities, validation)
npm test

# Rust backend tests (migrations, business logic, transactions)
cargo test --manifest-path src-tauri/Cargo.toml
```

---

## Data Storage

The database is stored locally at:

| Platform | Path |
|---|---|
| Windows | `C:\Users\<you>\AppData\Roaming\com.clinic.manager\clinic.db` |
| Linux | `~/.local/share/com.clinic.manager/clinic.db` |

Use **Export / Import** in the app to back up or move your data between devices.

---

## Project Structure

```
├── src/                    # React frontend
│   ├── components/         # Shared UI components (forms, modals, etc.)
│   ├── pages/              # App pages (Dashboard, Persons, Inventory, ...)
│   ├── lib/                # API calls, date utilities
│   └── types/              # TypeScript interfaces
├── src-tauri/              # Rust backend
│   └── src/
│       ├── commands/       # Tauri commands (persons, drugs, payments, ...)
│       └── db/             # SQLite migrations
├── .github/workflows/      # CI build pipeline
└── docs/                   # Design specs
```

---

## License

[MIT](LICENSE)
