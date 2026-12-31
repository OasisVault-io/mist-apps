# Cashflow Forecast & Invoice Radar (`cfo-cashflow-invoice-radar`)

13-week rolling cash forecast with scenario sliders, AR/AP aging drill-down, internal invoice approvals, and Odoo/Stripe/Sheets sync.

![Cashflow Forecast & Invoice Radar](screenshots/desktop-light.png)

## Starting Base Overview

- **Category:** `finance`
- **Best fit:** finance teams, accounting firms, distributors
- **Modules:** `forecast`, `aging`, `approvals`, `scenarios`
- **Persistence:** `approvals`
- **Optional read-only connectors:** `gmail`, `google_sheets`, `microsoft_excel`, `odoo`, `outlook`, `stripe`
- **Company Brain (`window.mist.kb.search`):** Optional
- **Themes & Locales:** Light / Dark · EN / ES

## Using & Customizing in Mist

This blueprint is an **editable starting workbench**, not a fixed template. Fork `App.tsx`, strip any modules you don't need, add domain-specific fields or workflows, adapt terminology and visual styling to your company, and wire live connectors or Company Brain queries.
