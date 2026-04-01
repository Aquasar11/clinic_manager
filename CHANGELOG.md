# Changelog

All notable changes to Clinic Manager are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Versions follow [Semantic Versioning](https://semver.org/).

---

## [0.2.0] — 2026-04-01

### Added
- **Formal Drug Type** field on each person (Methadone / B2 / Opium, optional) — replaces separate formal drug records
- **Last drug dispensed** column in the Persons list (type + date), replacing Age and Gender columns
- **Inventory grouped view** — collapsible groups by drug type showing total remaining stock and amount dispensed this month; click a group to see brand/form/dosage breakdown
- **Negative inventory** — dispensing is no longer blocked when stock is insufficient; the oldest inventory batch absorbs the deficit (shown in red)
- **Dosage units everywhere** — tablets show `mg`, syrups show `cc`, amounts show `units` or `cc` throughout all tables and forms
- **Enter key saves** — pressing Enter in any form field submits the form
- **Export / Import ACL** — created `capabilities/default.json` granting `dialog:allow-save` and `dialog:allow-open` so the Save dialog works on all platforms
- **Dashboard error display** — load errors are now shown instead of silently failing
- GitHub Actions now publishes **GitHub Releases** with attached binaries when a version tag (`v*`) is pushed

### Changed
- Syrup form: dosage field hidden (stored internally as 0); amount field labelled in `cc`
- Tablet form: dosage field labelled in `mg`; amount field labelled in `units`
- Inventory page: price column removed; add-inventory form no longer asks for price
- PersonDetail drugs tab: "Add Formal" button removed; drugs always load on mount (fixes drugs not appearing)
- Dashboard: "Formal Drug Records" stat card removed; active persons count now counts distinct persons with real drug records
- Dashboard inventory summary: shows unit labels per form type
- Real-time refresh after every drug add or payment

### Fixed
- Drugs not showing in the drugs tab on PersonDetail
- Dashboard not loading (caused by removed `formal_drug_count` field mismatch)
- Inventory type/form filters not applying correctly
- Export failing with "Save not allowed by ACL"

---

## [0.1.0] — 2026-03-01

### Added
- Initial release
- Patient management (add, edit, search by name / family name / national number)
- Drug inventory with FIFO stock deduction
- Formal and real drug records per patient
- Debt tracking — real drug prices auto-added to debt; payments reduce it
- Payment ledger with running balance
- Dashboard with monthly stats, top debtors, inventory summary
- Brand management with inline "Add new brand"
- Export / Import as SQLite database or JSON
- Shamsi (Jalali) calendar throughout
- Portable Windows `.exe` and Linux `.deb` builds via GitHub Actions
