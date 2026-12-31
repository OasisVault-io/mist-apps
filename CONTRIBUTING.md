# Contributing to Mist Apps Blueprints

Thank you for contributing open-source starter blueprints for [Mist Apps](https://getmist.ai).

## Philosophy

Blueprints are **editable starting workbenches**, not rigid templates:

- Keep each blueprint in a single self-contained `App.tsx` that compiles cleanly in Mist's sandbox (`react`, `lucide-react`, `recharts`, `d3`, `xlsx`, `papaparse`, Tailwind utility classes, etc.).
- Use `window.mist.db` for multi-user operational tables, `window.mist.storage` for preferences/state, `window.mist.kb.search` for Company Brain search, and `window.mist.connectors.query` for read-only live integrations.
- Structure code cleanly with clear top-level components/sections so agents and humans can easily **strip** unused screens, **extend** features, or **redesign** the layout.
- Default to light mode with full dark mode support (`window.mist.theme`), responsive desktop/tablet/mobile layouts, and EN/ES localization where appropriate.
- Never hardcode API keys, credentials, or private company data.

## Adding a Blueprint

1. Create `blueprints/<your-slug>/` with:
   - `App.tsx` — self-contained React TSX component (`export default function ...`)
   - `manifest.json` — metadata (`slug`, `category`, `industries`, `title`, `description`, `modules`, `dbTables`, `connectors`, `companyBrain`, `locales`, `themes`)
   - `README.md` — concise overview and customization tips
   - Optional `AGENT_CUSTOMIZATION.md` and `screenshots/`
2. Run `python3 scripts/generate-index.py` to refresh `index.json` and component outlines.
3. Open a pull request describing the workflow and verifying it compiles cleanly in Mist Apps.
