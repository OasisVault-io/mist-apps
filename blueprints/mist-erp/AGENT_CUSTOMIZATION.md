# Mist agent forking playbook

## One-turn fork

Use [App.tsx](App.tsx) as the single source file. Keep the default export and Mist runtime imports. Edit `COMPANY_CONFIG` first. The first launch establishes the shared profile. Subsequent edits to that profile belong in Settings. The UI starts in the configured language, preferring Spanish for a Spanish Mist context. Stored viewer preferences take precedence. Turn off `inventory` to hide warehouses, stock pickers for new documents, inventory alerts and SKU shortcuts together. Existing stock commitments still settle.

Choose the base currency before opening the book. `fx` stores display units per USD, including USD at 1. `tax` is a percentage, so 16 means 16%. All connector configurations are optional and read-only. Start a company fork with `startWithDemo: false` to skip sample data. Set a legible brand color against white. Replace demo names in `seed()` if the fork will use **Reload demo data**.

## Five copy-paste recipes

Use one block as a request to a Mist agent. The connection IDs and file ranges in later examples are placeholders. Leave connections unconfigured when the viewer has not specified a source.

### 1. E-commerce and retail

```text
Fork mist-erp/App.tsx for Casa Mercado. Set COMPANY_CONFIG to “Casa Mercado”, “Retail · Online & stores”, #2563eb, es, MXN, tax 16, all modules on, startWithDemo false. Add product text fields barcode (Barcode / Código de barras) and channel (Channel / Canal). Put barcode directly after SKU on the product list. Keep one warehouse per store. Enable Shopify orders and Mercado Libre list_orders as viewer-scoped read-only previews. Preserve stock deduction on final payment. Verify two partial payments create one set of stock movements. Return the single TSX and updated bilingual manifest.
```

### 2. Wholesale and distribution

```text
Fork mist-erp for Andes Distribución. Use “Regional wholesale”, #166859, es, USD, tax 0 and an empty book. Keep all modules. Add product number fields carton (Units per carton / Unidades por caja) and leadDays (Lead time / Plazo en días). Add customer text field terms (Terms / Condiciones). In replenish round the reorder quantity up to a full carton when carton is positive. Keep the suggested vendor and make the PO editable. Enable the Odoo tools preview. Verify receipt, transfer between two warehouses and payment of the resulting bill. Return the TSX and bilingual manifest.
```

### 3. Architecture and construction studio

```text
Fork mist-erp for Taller Norte. Set “Architecture & build”, #995031, es, MXN, tax 16 and startWithDemo false. Keep Inventory for materials. Rename the task tab Deliverables / Entregables. Add task text fields site (Site / Obra) and phase (Phase / Etapa), plus bill text field projectCode (Project code / Código de obra). Show these in the corresponding tables. Use service lines for design fees. Show the project code on bills before approval. Verify a site purchase, an assigned deliverable and a design invoice. Return one TSX and bilingual manifest.
```

### 4. B2B agency and services

```text
Fork mist-erp for Relay Creative. Set “Client services”, #5946c9, en, EUR, tax 0, startWithDemo false. Set inventory false and leave purchasing on for subcontractors. Add customer text field retainer (Retainer tier / Plan mensual) and task number field hours (Hours / Horas). Label tasks Client work / Trabajo para clientes. Create service lines from won deals. Keep manual vendor bills classified as expenses. Enable Stripe balance only. Verify a deal converts through a quote to a paid service invoice with no warehouse dependency. Return App.tsx and bilingual manifest.
```

### 5. Clinic and healthcare practice

```text
Fork mist-erp for Clínica Aurora. Set “Practice operations”, #0e756e, es, MXN, tax 0, startWithDemo false. Retain inventory for supplies, HR for staffing and CRM for institutional accounts. Add product text field lot (Lot / Lote) and date field expires (Expires / Caducidad). Display expiry alongside the SKU. Add employee text field shift (Shift / Turno). Keep connectors off. Use nonclinical billing references only. Exclude diagnoses, clinical notes and patient identifiers. Verify low-stock purchase, time-off approval and a service invoice. Return one TSX and bilingual manifest.
```

## Database contract

The sandbox returns `{ records, total, hasMore, ... }` for a list, `{ record }` for a single insert or update, and `{ inserted, records }` for a bulk insert. Each server record wraps a JSON `data` object with its own server UUID, version, table, byte count, timestamps and editor IDs. The logical business ID is **data.id**. Use that ID for relationships, including after a backup import.

| Mist table                   | Exact contents of `data`                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `erp_workspace`              | `{ generation: string, head: string, demo: boolean, company: Company }`. Use the oldest record. The server record's version guards writes. |
| `erp_directory_<generation>` | One Revision per customer, vendor, employee, product or warehouse change.                                                                  |
| `erp_documents_<generation>` | One Revision per invoice, quote, order, po, bill, expense, leave, deal or task change.                                                     |
| `erp_ledger_<generation>`    | One Revision per cash journal change.                                                                                                      |
| `erp_movements_<generation>` | One Revision per adjustment, transfer, receipt or sale issue.                                                                              |

The wildcard in the manifest expands to the active generation UUID. Tables materialize on first write. Dates use local `YYYY-MM-DD` and timestamps use ISO UTC.

```ts
type Currency = "USD" | "MXN" | "EUR";
type Company = {
  name: string;
  tagline: string;
  accent: string;
  base: Currency;
  currency: Currency;
  fx: Record<Currency, number>;
  tax: number;
};
type Line = {
  product: string; // Product UUID or "" for a service
  description: string;
  qty: number;
  price: number; // Unit price in base minor units
  cost: number; // Standard cost in base minor units
};
type Row = {
  kind: Kind; // one of the names below
  id: string;
  at: string;
  v: Record<string, string>;
  source?: string; // Parent logical ID
  lines?: Line[];
  net?: number; // Allocated net amount in base minor units
  cogs?: number; // Allocated cost in base minor units
  by?: string; // Viewer display name on edits
  removed?: boolean;
};
type Revision = Row & {
  tx: string; // Action UUID
  prev: string; // Previous head or ""
  key: string; // Unique revision UUID for stable paging
  count: number; // Number of revisions in this action, across all stores
};
```

Every `v` contains `name` (name, description or document reference) and `date`. The remaining fields follow. Values in `v` are strings including decimal money in **major** base units and numeric inputs. Empty optional fields may be absent or empty strings. A trailing question mark indicates an optional field.

| Kind      | Additional keys in `v`                                     | Relationship and state                                                                        |
| --------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| customer  | email?, phone?, address?, custom_territory?                | Billing contact                                                                               |
| vendor    | email?, phone?, notes?                                     | Supplier                                                                                      |
| employee  | email?, department, role, salary, status                   | Monthly salary, active or inactive                                                            |
| warehouse | address?                                                   | Location                                                                                      |
| product   | sku, category, vendor?, cost, price, reorder               | Vendor ID, case-insensitive unique SKU                                                        |
| quote     | party, due, tax, warehouse?, notes?, status                | Customer ID, draft → sent → converted                                                         |
| order     | party, due, tax, warehouse?, notes?, status                | Customer ID, open → converted                                                                 |
| invoice   | party, due, tax, warehouse?, notes?, status, paid?         | Customer ID, draft or sent → partial → paid. Overdue is derived.                              |
| po        | party, due, tax, warehouse?, notes?, status                | Vendor ID, open → received                                                                    |
| bill      | party, due, type, amount, subtotal?, notes?, status, paid? | Vendor ID, purchase or expense, pending → approved or rejected, approved → paid               |
| movement  | product, warehouse, qty, type, to?                         | Product and warehouse IDs. adjustment, transfer, receipt or sale                              |
| ledger    | type, amount, category?, party?                            | income, expense, opening or purchase. Optional party references customer, vendor or employee. |
| deal      | party, amount, employee?, due, status                      | Customer and assignee IDs. lead, qualified, proposal, won or lost                             |
| task      | project, party, employee?, due, status                     | Project name, customer and assignee IDs. todo, doing or done                                  |
| expense   | employee, amount, category, receipt, status                | Employee ID and receipt URL or reference. pending, approved or rejected                       |
| leave     | employee, due, status                                      | Employee ID, date through due inclusive. pending, approved or rejected                        |

Document lines exist on quote, order, invoice and po. Each configured extra field adds a `custom_<key>` string. The personal storage key `mist-erp-preferences` contains `{ locale: "en" | "es", theme: "light" | "dark", modules: Record<Module, boolean> }`. Module names match the manifest. The portable JSON format is `{ format: "mist-erp/1", company, demo, prefs, rows: Row[] }` with every current record, including the movement and cash journals. It excludes deleted records, superseded revisions, other viewers' settings and private connector or policy results.

### Write invariants

- Read in pages ordered by `key`. Group revisions by `tx`, walk backwards from the active `head` and check each group's count. For each logical ID use the first revision seen, omitting tombstones. An empty head is a valid empty book.
- Stage all changed rows with one action UUID and previous head via `db.bulkInsert`. Only after staging succeeds, update `erp_workspace` with `expectedVersion`. A competing writer must refresh. Unpublished rows are invisible to the app. Raw table scans include staged and superseded records. Never sum them directly.
- A replacement stages a fresh generation, then switches the pointer before clearing retired tables. A failed staging operation can leave unreachable rows. If cleanup fails, check the active generation before removing anything. Only clear explicitly retired generations. Normal updates retain history. The platform's per-app storage, rate and row quotas apply to revisions too. A restore requires temporary headroom. The UI reads the full active history for cross-module calculations. For large installations, plan compaction with verified backups.
- Quote conversion retains the source link and price, tax and cost snapshot. Converting alone does not move money or stock. Compute tax on the subtotal in minor units. Allocate net revenue and standard cost by cumulative paid fraction, with the final payment taking the rounding remainder. Final settlement creates one negative movement per product line. Free-text service lines create none.
- PO receipt creates positive product movements and one pending bill. A stock-bearing PO is classified as a purchase. Keep services and inventory on separate POs for expense reporting. Paying a purchase reduces cash without expensing inventory twice. A service bill expenses its net amount. Approving a claim creates one outflow. Leave decisions have no financial side effect.
- Derive quantities from movements. A transfer stores a negative source quantity and credits the destination by its opposite. Check balances per warehouse, including corrections. Keep automatic posts linked by `source`. Reverse from the originating record. A closed sale cannot quietly lose its cash receipt or its stock ledger.
- Use the storage SDK for viewer preferences and the DB for shared records. A connector preview must never become shared data without a deliberate mapping and authorization decision.

## Extension points

### Custom fields

Add a group under `COMPANY_CONFIG.customFields`. The shared form, detail view, search, and backup use these values. Preserve keys across revisions or migrate old records.

```ts
product: [
  { key: "barcode", en: "Barcode", es: "Código de barras", type: "text" },
  { key: "expires", en: "Expires", es: "Caducidad", type: "date" },
],
```

Types are `text`, `email`, `date` or `number`. Add `required: true` for form validation. To show a field in a table, add `"custom_barcode"` to the `product` array in `directory()`'s `cols`. The existing lookup resolves its localized heading. Use `r.v.custom_barcode` in a business rule.

### Add a tab

For a new CRM tab named Visits, append `"visit"` to `tabs.crm`. Add `visit: ["Visits", "Visitas", "Log visit", "Registrar visita"]` to `names`, `visit: [title, party, assignee, date, note]` to the `schema` field map and `visit: ["name", "party", "employee", "date"]` to `cols`. The default document store and reference selectors work for this example. Add lifecycle defaults in `initial`, mutations in `actions` and validation in `validate` when needed. The strict record maps report missing cases. Extend the schema table, add localized browser assertions, and test creation, editing, deletion and import.

## Live reads without inference

These are complete calls from a signed-in Mist App. Choose only the sources needed. The installed adapter resolves integrations using the viewer's linked accounts. A sheet ID, workbook share URL, connection ID or account ID identifies a resource. Never embed a token. Read-only Odoo tools depend on the connected installation.

```ts
const balance = await window.mist.connectors.query("stripe", "balance", {});
const orders = await window.mist.connectors.query("shopify", "orders", { limit: 50 });
const marketplace = await window.mist.connectors.query("mercado_libre", "list_orders", {
  offset: 0,
  limit: 50,
  compact: true,
});
const catalog = await window.mist.connectors.query("odoo", "tools", {});
const sheet = await window.mist.connectors.query("google_sheets", "read_range", {
  spreadsheetId: "YOUR_SPREADSHEET_ID",
  range: "Orders!A1:H",
});
const workbook = await window.mist.connectors.query("microsoft_excel", "read_range", {
  shareUrl: "YOUR_WORKBOOK_SHARE_URL",
  worksheet: "Budget",
  address: "A1:H200",
});
const mail = await window.mist.connectors.query("gmail", "search", {
  q: "subject:invoice newer_than:30d",
  maxResults: 50,
});
const inbox = await window.mist.connectors.query("outlook", "search_messages", {
  search: "invoice",
  top: 50,
});
const policies = await window.mist.kb.search("Expense reimbursement");
```

To enable two previews, replace the contents of `COMPANY_CONFIG.connectors` with the following entries. Drop the optional ID parameters to use account selection by Mist.

```ts
stripe: { action: "balance", params: { connection_id: "YOUR_CONNECTION_ID" } },
google_sheets: {
  action: "read_range",
  params: { accountId: "YOUR_GOOGLE_ACCOUNT_ID", spreadsheetId: "YOUR_SHEET_ID", range: "Orders!A1:H" },
},
```

To call a read tool returned by the Odoo catalog, use its actual name and arguments from the connected installation.

```ts
async function readOdoo(tool: string, args: Record<string, unknown>) {
  return window.mist.connectors.query("odoo", "query", { tool, arguments: args });
}
```

Configured previews refresh on open and on demand. Expand a successful read in Settings to inspect its payload and timestamp. Access errors remain visible with the account connection guidance. No periodic jobs or AI calls run. For an adapter that consumes rows, handle pagination and parse numeric cells and formatted date strings explicitly. Company Brain search displays authorized excerpts and HTTPS source links on demand.
