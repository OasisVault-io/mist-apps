# Project & Budget Delivery Hub (`architecture-project-hub`)

Project timelines, budget burn tracking, change orders/RFIs, client read-only view, and SharePoint/Drive document search.

![Project & Budget Delivery Hub](screenshots/desktop-light.png)

## Starting Base Overview

- **Category:** `operations`
- **Best fit:** architecture, real estate, construction, design studios
- **Modules:** `projects`, `timeline`, `budget`, `requests`, `files`
- **Persistence:** `window.mist.storage`
- **Optional read-only connectors:** `gmail`, `google_drive`, `outlook`, `sharepoint`
- **Company Brain (`window.mist.kb.search`):** Yes
- **Themes & Locales:** Light / Dark · EN / ES

## Using & Customizing in Mist

This blueprint is an **editable starting workbench**, not a fixed template. Fork `App.tsx`, strip any modules you don't need, add domain-specific fields or workflows, adapt terminology and visual styling to your company, and wire live connectors or Company Brain queries.
