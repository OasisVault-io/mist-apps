# Mist Apps — Open-Source Blueprints

Open-source, MIT-licensed starting workbenches for **[Mist Apps](https://getmist.ai)** — interactive operational web apps that run in Mist's isolated sandbox with real Postgres persistence (`window.mist.db`), persistent state (`window.mist.storage`), Company Brain search (`window.mist.kb.search`), AI (`window.mist.ai`), and 23 live read-only Mist Connectors (`window.mist.connectors.query`) at zero LLM inference cost.

## Why Blueprints Exist

Mist agents use these blueprints as **editable starting bases** for substantial multi-screen operational apps (ERP, CRM, ATS, Helpdesk, TMS/WMS, Cashflow, Project Workspaces, etc.) — so Mist can build complex internal software **faster and cheaper** while still adapting every app to each company:

- **Strip what you don't need:** Drop unused tabs, modules, or sample records instead of shipping bloated software.
- **Extend freely:** Add new fields, tables, approval steps, formulas, or live connectors.
- **Redesign anytime:** Swap themes, layout structure, terminology, and branding to match the user's exact request.
- **Skip for bespoke/small apps:** For quick dashboards, calculators, landing pages, or custom one-off tools, Mist builds fresh from scratch.

## Blueprint Catalog (14)

| Blueprint | Category | Modules / Capabilities | Connectors & Brain |
| --- | --- | --- | --- |
| [`mist-erp`](blueprints/mist-erp/) | ERP | Sales/AR, Purchasing/AP, Inventory, Accounting, CRM/Projects, Team/Expenses, Settings | Odoo, Stripe, Shopify, Mercado Libre, Sheets/Excel, Gmail/Outlook, Brain |
| [`team-projects-workspace`](blueprints/team-projects-workspace/) | Projects | Kanban board, Task list, Calendar, Discussions, Check-ins, Document hub | Brain |
| [`agent-ready-sales-crm`](blueprints/agent-ready-sales-crm/) | CRM | Deal pipeline, Conversion funnel, Activity log, Weighted forecast | Gmail, Outlook, Google Calendar, Zoho, Google Sheets, Brain |
| [`cfo-cashflow-invoice-radar`](blueprints/cfo-cashflow-invoice-radar/) | Finance | 13-week cash forecast, Scenario sliders, AR/AP aging, Invoice approvals | Odoo, Stripe, Sheets/Excel, Gmail/Outlook |
| [`ecommerce-command-center`](blueprints/ecommerce-command-center/) | E-Commerce | Multi-channel orders, Stock cover, Refunds/disputes, Restock checklist, Margin simulator | Shopify, Mercado Libre, Stripe |
| [`interactive-quote-proposal-builder`](blueprints/interactive-quote-proposal-builder/) | Sales | Package & add-on pricing, Volume tiers, Margin guardrails, Printable client view | Stripe |
| [`warehouse-logistics-tms`](blueprints/warehouse-logistics-tms/) | Logistics | Shipment board, Carrier dispatch, Route stops, Stock receipts/movements | Odoo, Sheets/Excel, Gmail/Outlook, Slack, Brain |
| [`support-helpdesk-ticketing`](blueprints/support-helpdesk-ticketing/) | Support | Shared ticket queue, SLA timers, Threaded replies, Macros, Analytics | Gmail, Outlook, Slack, Notion, Shopify, Stripe, Brain |
| [`booking-clinic-scheduler`](blueprints/booking-clinic-scheduler/) | Scheduling | Multi-provider calendar, Booking intake, Service catalog, Waitlist, Directory | Google Calendar, Outlook, Stripe, Gmail, Brain |
| [`recruiting-ats-hiring`](blueprints/recruiting-ats-hiring/) | HR | Job requisitions, Candidate pipeline, Interviews, Scorecards, Velocity metrics | Gmail, Google Calendar, Outlook, Google Drive, Brain |
| [`marketing-campaign-roas-hub`](blueprints/marketing-campaign-roas-hub/) | Marketing | Campaign planner, Budget allocator, ROAS simulator, Trend charts | TikTok Ads, Shopify, Stripe, Sheets, Brain |
| [`contracts-compliance-vault`](blueprints/contracts-compliance-vault/) | Legal | Contract registry, Renewal alerts, Obligations, Review workflows | Google Drive, SharePoint, Dropbox, Outlook, Brain |
| [`architecture-project-hub`](blueprints/architecture-project-hub/) | Operations | Project timelines, Budget burn, Change orders/RFIs, Client read-only view | SharePoint, Google Drive, Gmail, Outlook, Brain |
| [`company-brain-onboarding-portal`](blueprints/company-brain-onboarding-portal/) | HR / IT | Cited Company Brain search, 30-day checklists, Connector readiness, Intake queue | Slack, Google Drive, SharePoint, Brain |

## Preview

| Mist ERP | Team Projects Workspace |
| :---: | :---: |
| ![Mist ERP](blueprints/mist-erp/screenshots/overview-light.png) | ![Team Projects](blueprints/team-projects-workspace/screenshots/board-desktop-light.png) |

| Sales Pipeline CRM | CFO Cashflow & Invoice Radar |
| :---: | :---: |
| ![Sales CRM](blueprints/agent-ready-sales-crm/screenshots/desktop-light.png) | ![Cashflow Radar](blueprints/cfo-cashflow-invoice-radar/screenshots/desktop-light.png) |

## Repository Structure

- `index.json` — lightweight machine-readable catalog of all blueprints (regenerated via `python3 scripts/generate-index.py`).
- `blueprints/<slug>/App.tsx` — self-contained React TSX entry file.
- `blueprints/<slug>/manifest.json` — normalized metadata, tables, connectors, and component line outline.
- `blueprints/<slug>/README.md` & optional `AGENT_CUSTOMIZATION.md`.

## License

MIT — see [LICENSE](LICENSE).
