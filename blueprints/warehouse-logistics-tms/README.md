# Warehouse & Shipment Tracker (TMS/WMS) (`warehouse-logistics-tms`)

Shipment board, carrier dispatch, route stops, stock receipts/movements, and dock status.

![Warehouse & Shipment Tracker (TMS/WMS)](screenshots/desktop-light.png)

## Starting Base Overview

- **Category:** `logistics`
- **Best fit:** 3PL, freight, warehousing, distribution
- **Modules:** `shipments`, `dispatch`, `inventory`, `carriers`, `stops`
- **Persistence:** `freight`
- **Optional read-only connectors:** `gmail`, `google_sheets`, `microsoft_excel`, `odoo`, `outlook`, `slack`
- **Company Brain (`window.mist.kb.search`):** Yes
- **Themes & Locales:** Light / Dark · EN / ES

## Using & Customizing in Mist

This blueprint is an **editable starting workbench**, not a fixed template. Fork `App.tsx`, strip any modules you don't need, add domain-specific fields or workflows, adapt terminology and visual styling to your company, and wire live connectors or Company Brain queries.
