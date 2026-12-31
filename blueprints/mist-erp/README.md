# Mist ERP

A bilingual, single-file Mist App for running a small business. The included Forma Supply workspace uses fictional furniture orders, two warehouses and a mix of settled and outstanding transactions. All operational data lives in the signed-in company's Mist database.

![Desktop overview in the sandbox](screenshots/overview-light.png)

[Dark overview](screenshots/overview-dark.png) · [Phone](screenshots/mobile-light.png) · [Dark phone](screenshots/mobile-dark.png) · [Foldable](screenshots/foldable-light.png) · [Sales](screenshots/sales-light.png) · [Invoice](screenshots/invoice-light.png) · [Purchasing](screenshots/purchasing-light.png) · [Inventory](screenshots/inventory-light.png) · [Accounting](screenshots/accounting-light.png) · [Pipeline](screenshots/crm-light.png) · [Team](screenshots/team-light.png) · [Settings](screenshots/settings-light.png)

## Start here

1. Fork [App.tsx](App.tsx) as the entire `react_tsx` source. The [manifest](manifest.json) describes this example. It does not provision an app, credentials or permissions.
2. Edit `COMPANY_CONFIG` at the top before first use. Set the book currency, tax percentage, brand, language, enabled modules and optional custom fields. To start without fixtures, set `startWithDemo: false`. The [agent playbook](AGENT_CUSTOMIZATION.md) includes five recipes, table schemas and live read examples.
3. Use a signed-in Mist workspace. Users with access to the shared database can see financial, payroll and expense data. Limit access to trusted staff. A module switch changes navigation for the viewer. The approval buttons record business decisions and the editor's display name. They do not enforce manager privileges on the server.
4. To empty an existing example, choose **Settings → Export full ERP backup (JSON)** first. **Clear demo data · Start fresh** replaces **all** operating records including user additions after confirmation. The company profile and personal settings remain. Reloading the app keeps the book empty. **Reload demo data** replaces the current records with a new relative-date example. **Import JSON** validates the backup and asks before replacing records, company profile and the importing viewer's preferences.
5. Add customers, vendors and employees in their directories. Create warehouses and SKUs, then use **Adjust stock** for starting balances. Record opening cash in **Accounting → New entry → Opening balance**. A service business can leave Inventory off and enter free-text services on documents.

The sidebar switches to a menu on smaller screens. Use **New** on a phone for quick actions. Select a record to inspect, edit or delete it. Wide tables scroll inside their panels. Use **⌘/Ctrl K** to find records, the book icon to search policies, and the refresh button to load other people's work. With Settings hidden, the top bar provides a shortcut to re-enable it.

## What to try

| Area            | Workflow                                                                                                                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview        | Switch the historical period and inspect daily cash balances. Open low stock, past-due documents or pending approvals directly.                                                                                                        |
| Sales           | Convert a quote directly to a draft invoice, or open the quote and create a sales order first. Send, preview, download HTML or print the invoice. Partial payments recognize cash immediately. Final settlement issues the goods once. |
| Purchasing      | Receive a PO to add stock and create a bill. Approve the bill, then mark it paid. Open a declined request to reverse the decision.                                                                                                     |
| Inventory       | Use a low-stock alert to prefill a PO with supplier, cost and reorder quantity. Transfer units between locations. Check both locations and the movement journal.                                                                       |
| Accounting      | Inspect cash receipts and payments, filter the monthly income statement and adjust collection delays and extra spending in the 13-week projection. Export the full journal to CSV or JSON.                                             |
| CRM & projects  | Drag a deal or use its stage selector. Open a deal to create a quote. Switch to the table or assign deliverables on the tasks tab.                                                                                                     |
| Team & expenses | Create staff, enter a receipt reference or URL and approve or reject the expense. Approve time off separately.                                                                                                                         |
| Settings        | Edit the shared company profile and FX rates. Switch modules, review connector results, export, import or reset.                                                                                                                       |

**Corrections** — Posted entries are linked to their originating documents. Reverse a posting on the source before editing it. Reversing an invoice removes all its payments and stock issues from the current book. Reversing a receipt also withdraws its bill. Reverse a paid bill first. Clear linked records before deleting a referenced directory entry. Concurrency conflicts require a refresh and review before retrying.

**Accounting scope** — This is a cash-basis management journal. Reports recognize sales net of tax, allocate line costs proportionately across payments, and expense approved claims immediately. Inventory purchases reduce cash and enter costs through sold quantities at the product's saved standard cost. Payroll figures are planning data. Enter payroll spending explicitly. Forecasts assume settlement on due dates, with overdue balances in the first week and optional scenario adjustments. There is no payroll processing, bank transfer, statutory filing, fiscal invoice certification or general-purpose double-entry engine.

**Currency** — Enter prices and payments in the book's base currency. Settings changes the reporting and invoice display currency using editable illustrative rates per USD. Reports revalue historical amounts at the chosen rates. Backups preserve the base currency. Keep exported files private, including receipt references and staff details.

## Contribute and verify locally

Use the repository's locked workspace dependencies, including the dashboard's Vitest and Playwright and the worker's installed Chromium-compatible tooling. Run from the repository root with the matching Playwright Chromium browser available.

```sh
pnpm --filter mist-apps-sandbox build
pnpm exec oxfmt --config ./oxfmt.config.mjs --write apps/sandbox-worker/src/generated-manifest.ts
apps/sandbox-worker/node_modules/.bin/tsc -p examples/mist-apps/mist-erp/tsconfig.json
apps/sandbox-worker/node_modules/.bin/oxlint examples/mist-apps/mist-erp/App.tsx apps/sandbox-worker/test/mist-erp.spec.ts
pnpm exec oxfmt --config ./oxfmt.config.mjs --check examples/mist-apps/mist-erp apps/sandbox-worker/test/mist-erp.spec.ts
apps/dashboard/node_modules/.bin/vitest run apps/sandbox-worker/test/mist-erp.spec.ts
(cd apps/sandbox-worker && node --import tsx --test test/sandbox-worker.test.ts)
```

The [spec](../../../apps/sandbox-worker/test/mist-erp.spec.ts) uses the real API compiler, worker shell, CSP, bundled fonts, SDK and React runtime. Playwright intercepts HTTP at the network boundary, with local paginated records, version checks, personal storage and a policy fixture. The tests require no company account, API token, running database or live connector. Prefix the Vitest command with `MIST_ERP_SCREENSHOTS=1` to refresh the committed images.

For a change, reproduce the intended behavior with a failing browser assertion first. Keep English and Spanish labels paired, update the manifest and playbook together, and exercise the workflow from an empty book as well as the demo. Keep runtime imports inside the Mist catalog.
