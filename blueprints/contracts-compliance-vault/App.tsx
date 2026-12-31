import {
  Check,
  X,
  RefreshCw,
  Plus,
  ChevronDown,
  ChevronRight,
  Sun,
  Moon,
  Database,
  BookOpen,
  ArrowUpDown,
  Trash2,
  Search,
  Download,
  type LucideIcon,
  ShieldCheck as Brand,
  Radar,
  Building2,
  Files,
  ListChecks,
  Scale,
  Wallet,
  RefreshCcw,
  Clock3,
  FileText,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";
import {
  useEffect,
  useState,
  useRef,
  type ReactNode,
  type CSSProperties,
  type ChangeEvent,
} from "react";

/**
 * COMPANY_CONFIG — edit here before forking. Locale accepts "en", "es" or
 * undefined (viewer locale). Currency formats values without converting them.
 * views controls navigation. Demo seeds an empty workspace once. Custom field
 * tuples are [stable key, EN|ES label, input type or choices, optional].
 * Bindings are [label, Mist connector, read action, query field, fixed params].
 * Keep secrets out of this file. Mist supplies the viewer's account.
 */
const COMPANY_CONFIG = {
  companyName: "Northstar",
  locale: undefined as Locale | undefined,
  currency: "USD",

  title: "Contracts|Contratos",
  accent: "#08796d",
  features: {
    demo: true,
    research: true,
    views: ["radar", "contracts", "vendors", "obligations", "legal"],
  },
  customFields: {
    contract: [["costCenter", "Cost center|Centro de costos", "text", true]],
  } as Record<string, Field[]>,
  prompt: "Search policies or vendors|Buscar políticas o proveedores",
  connectors: [
    ["Google Drive", "google_drive", "search_files", "query"],
    ["SharePoint", "sharepoint", "search_documents", "query"],
    ["Gmail", "gmail", "search", "q"],
    ["Outlook", "outlook", "search_messages", "search"],
    ["Slack", "slack", "search", "query"],

    ["Dropbox", "dropbox", "query", "query", { tool: "Search" }],
    ["Dropbox · Available tools|Dropbox · Herramientas", "dropbox", "tools"],
  ] as Binding[],
};
const sum = (records: Row[], field: string) =>
  records.reduce((acc, r) => acc + Number(r[field] || 0), 0);
export const table = "contracts";
const tabs: Tab[] = [
  ["radar", "Radar|Radar", Radar],
  ["contracts", "Contracts|Contratos", Files],
  ["vendors", "Vendors|Proveedores", Building2],
  ["obligations", "Checklist|Tareas", ListChecks],
  ["legal", "Legal review|Revisión", Scale],
];
const phases = [
  "Draft|Borrador",
  "Redline|Cambios",
  "Legal review|Revisión legal",
  "Approved|Aprobado",
  "Rejected|Rechazado",
];
const status = ["Draft|Borrador", "Active|Activo", "Terminated|Cancelado"];
const renewals = ["Auto-renew|Automática", "Expires|Vence"];
const checks = ["Pending|Pendiente", "Done|Completada"];
const models: Record<string, Model> = {
  vendor: {
    label: "Vendor|Proveedor",
    fields: [
      ["name", "Company|Empresa"],
      ["category", "Category|Categoría"],
      ["contact", "Contact|Contacto"],
      ["email", "Email|Correo", "email"],
      ["owner", "Internal owner|Responsable"],
      ["notes", "Due diligence|Diligencia debida", "textarea", true],
    ],
  },
  contract: {
    label: "Contract|Contrato",
    parent: "vendor",
    fields: [
      ["name", "Agreement|Acuerdo"],
      ["parent", "Vendor|Proveedor", "link"],
      ["owner", "Owner|Responsable"],
      ["annual", "Annual commitment|Compromiso anual", "number"],
      ["start", "Effective date|Inicio", "date"],
      ["end", "Term end|Fin del plazo", "date"],
      ["renewal", "Renewal|Renovación", renewals],
      ["notice", "Notice period (days)|Preaviso (días)", "count"],
      ["phase", "Legal approval|Revisión legal", phases],
      ["reviewer", "Legal reviewer|Revisor legal"],
      ["status", "Status|Estado", status],
      ["url", "Document URL|URL del documento", "url", true],
      ["notes", "Redlines and decisions|Cambios y decisiones", "textarea", true],
    ],
  },
  task: {
    label: "Obligation|Obligación",
    parent: "contract",
    fields: [
      ["name", "Requirement|Requisito"],
      ["parent", "Contract|Contrato", "link"],
      ["owner", "Assigned to|Responsable"],
      ["due", "Due date|Fecha límite", "date"],
      ["status", "Status|Estado", checks],
      ["notes", "Evidence / notes|Evidencia y notas", "textarea", true],
    ],
  },
};
function businessRule(row: Row, _lookup: Map<string, Row>) {
  if (row.kind === "contract") {
    if (row.end < row.start || +row.notice > between(row.start, row.end))
      return "Check dates and notice period|Revisa fechas y preaviso";
    if (row.status === "Active" && row.phase !== "Approved")
      return "Active contracts require legal approval|Los contratos activos requieren aprobación legal";
  }
  return "";
}
function change(row: Row, k: string, v: string, today: string) {
  return { ...row, [k]: v, ...(k === "phase" && v !== row.phase ? { reviewed: today } : {}) };
}
function active(row: Row, today: string) {
  return (
    row.kind === "contract" &&
    row.status === "Active" &&
    (!row.start || row.start <= today) &&
    row.end >= today
  );
}
export function committed(rows: Row[], today: string) {
  return sum(
    rows.filter((r) => active(r, today)),
    "annual",
  );
}
export function radar(rows: Row[], today: string, horizon: number) {
  return rows
    .filter((r) => active(r, today) && between(today, r.end) <= horizon)
    .sort((a, b) => a.end.localeCompare(b.end));
}
export function seed(today: string) {
  const plans: [string, string, string, number, number, number][] = [
    ["Atlas Cloud", "Cloud infrastructure", "Infrastructure", 86400, 8, 30],
    ["Forma", "Design workspace", "Software", 14400, 16, 0],
    ["Lumen Labs", "Data processing", "Data", 28600, 22, 15],
    ["Pine & Co", "Advisory agreement", "Services", 42000, 27, 0],
    ["Vector", "Endpoint protection", "Security", 19200, 34, 30],
    ["Parcel Studio", "Creative services", "Marketing", 32000, 46, 0],
    ["Basis", "Payroll platform", "HR", 21800, 51, 15],
    ["Arc Telecom", "Connectivity", "Infrastructure", 18400, 57, 0],
    ["Loop Finance", "Expense management", "Finance", 11800, 61, 30],
    ["Nimble", "Team messaging", "Software", 24000, 66, 30],
    ["Juniper", "Research retainer", "Services", 56000, 85, 0],
    ["Flint", "Monitoring license", "Software", 16300, 160, 30],
    ["Coastline", "Liability insurance", "Insurance", 43700, 236, 0],
    ["Cobalt", "Platform support", "Software", 5800, -7, 0],
    ["Brightline", "Master services", "Services", 46000, 365, 30],
    ["Delta Works", "Implementation", "Consulting", 38000, 180, 0],
    ["Alder", "Recruiting services", "HR", 12000, 182, 0],
  ];
  const people = ["Ella Chen", "Alex Morgan", "Theo Grant", "Priya Shah", "Tomás Vega"];
  const tasks = [
    "Review SOC 2 report",
    "Confirm license count",
    "Request DPA addendum",
    "Verify insurance",
    "Review access logs",
    "Collect tax certificate",
    "Validate payroll controls",
    "Confirm service levels",
    "Request audit letter",
    "Verify SSO coverage",
    "Review data retention",
    "Confirm backup region",
    "Collect signed policy",
  ];
  const data: Row[] = [];
  plans.forEach(([name, agreement, category, amount, n, notice], i) => {
    const v = "v" + i,
      c = "c" + i,
      owner = people[i % people.length];
    data.push({
      kind: "vendor",
      uid: v,
      name,
      owner,
      category,
      email: "vendor" + i + "@example.com",
      contact: ["Keira Tate", "Marcos Reed", "Nolan Liu", "Amy James"][i % 4],
    });
    const draft = i >= 14;
    data.push({
      kind: "contract",
      uid: c,
      parent: v,
      name: agreement,
      owner,
      annual: String(amount),
      end: shift(today, n),
      start: shift(today, n - 365),
      renewal: keyOf(renewals[notice ? 0 : 1]),
      notice: String(notice),
      reviewer: i % 2 ? "Ana Silva" : "Ian Cole",
      phase: draft ? keyOf(phases[i - 14]) : "Approved",
      status: draft ? "Draft" : "Active",
      notes: draft
        ? "Review liability cap and data retention language."
        : "Signed copy and security schedule filed.",
    });
    if (i < tasks.length) {
      data.push({
        uid: "t" + i,
        kind: "task",
        name: tasks[i],
        parent: c,
        owner,
        due: shift(today, [-2, 1, 3, 5, 8, 13, 22, 26, 29, 30, 44, 96, 180][i]),
        status: i % 4 === 3 ? "Done" : "Pending",
        notes: "Record evidence in the vendor folder.",
      });
      data.push({
        uid: "p" + i,
        kind: "task",
        name: "Confirm billing contact",
        parent: c,
        owner,
        due: shift(today, -5),
        status: "Done",
      });
    }
  });
  return data;
}
function Related({ w, row, childrenRows }: { w: Workspace; row: Row; childrenRows: Row[] }) {
  return row.kind === "task" ? null : (
    <div className="stack">
      <hr />
      {childrenRows.map((r) => (
        <button key={r.uid} onClick={() => w.edit(r)}>
          {r.name}
          <ChevronRight />
        </button>
      ))}
      <Add w={w} kind={row.kind === "vendor" ? "contract" : "task"} values={{ parent: row.uid }} />
    </div>
  );
}
function Screen({ w }: { w: Workspace }) {
  const { t, rows, byId, today, date, tab, money } = w;
  const days = Number(w.layout) || 90;
  const set = (n: number) => w.setLayout(String(n));
  const [filter, narrow] = useState("");
  const contracts = rows.filter((r) => r.kind === "contract");
  const vendors = rows.filter((r) => r.kind === "vendor");
  const tasks = rows.filter((r) => r.kind === "task").sort((a, b) => a.due.localeCompare(b.due));
  const pending = tasks.filter((r) => r.status !== "Done");
  const upcoming = radar(rows, today, days);
  const parent = (r: Row) => byId.get(r.parent)?.name ?? "—";
  const summary = (name: string, desc: string) => (
    <span className="line subject">
      <Avatar name={name} square />
      <span>
        {name}
        <small>{desc}</small>
      </span>
    </span>
  );
  const owner = (r: Row) => (
    <span className="line assignee">
      <Avatar name={r.owner} />
      {r.owner}
    </span>
  );
  const agreement: Column = [
    "Vendor & contract|Proveedor y contrato",
    (r) => summary(parent(r), r.name),
    parent,
  ];
  const amount: Column = ["Annual spend|Gasto anual", (r) => money(+r.annual), (r) => +r.annual];
  const manager: Column = ["Owner|Responsable", owner, (r) => r.owner];
  const renewal: Column = [
    "Renewal|Renovación",
    (r) => (
      <span className="line">
        <Dot color={r.renewal === "Auto-renew" ? "#18ad95" : "#ec9854"} />
        {t(label(renewals, r.renewal))}
      </span>
    ),
    (r) => r.renewal,
  ];
  const notice = (r: Row) => shift(r.end, -Number(r.notice));
  const due = (day: string) => (day === today ? t("Today|Hoy") : date(day));
  const left = (r: Row) => between(today, r.end);
  const timing: Column = [
    "Term end|Fin del plazo",
    (r) => (
      <div className="line">
        <span>{due(r.end)}</span>
        {left(r) > 0 && <small className={left(r) <= 14 ? "urgent" : ""}>{left(r)}d</small>}
      </div>
    ),
    (r) => r.end,
  ];
  const action = (r: Row) => (
    <button
      className="tick"
      aria-label={r.name}
      aria-pressed={r.status === "Done"}
      onClick={(e) => {
        e.stopPropagation();
        void w.save({ ...r, status: r.status === "Done" ? "Pending" : "Done" });
      }}
    >
      {r.status === "Done" && <Check />}
    </button>
  );
  const policy = COMPANY_CONFIG.features.research && (
    <button onClick={w.brain}>
      <BookOpen />
      {t("Search policies|Buscar políticas")}
    </button>
  );
  function heading(title: string, kind: string) {
    return (
      <div className="line apart wrap">
        <h1>{t(title)}</h1>
        <div className="line wrap">
          {policy}
          <Add w={w} kind={kind} />
        </div>
      </div>
    );
  }
  if (tab === "vendors")
    return (
      <div className="stack">
        {heading("Vendor directory|Proveedores", "vendor")}
        <Directory
          w={w}
          rows={vendors}
          cols={[
            ["Vendor|Proveedor", (r) => summary(r.name, r.category), (r) => r.name],
            ["Contact|Contacto", (r) => r.contact, (r) => r.contact],
            ["Email|Correo", (r) => r.email],
            manager,
            ["Contracts|Contratos", (r) => contracts.filter((c) => c.parent === r.uid).length],
            [
              "Annual spend|Gasto anual",
              (r) =>
                money(
                  committed(
                    contracts.filter((c) => c.parent === r.uid),
                    today,
                  ),
                ),
            ],
          ]}
        />
      </div>
    );
  if (tab === "contracts") {
    const state = (r: Row) =>
      r.status === "Active"
        ? r.end < today
          ? "Expired"
          : r.start > today
            ? "Scheduled"
            : "Active"
        : r.status;
    const choices = [...status, "Expired|Vencido", "Scheduled|Programado"];
    return (
      <div className="stack">
        {heading("Contract directory|Contratos", "contract")}
        <Directory
          w={w}
          rows={contracts.filter((r) => !filter || state(r) === filter)}
          extra={
            <select
              value={filter}
              aria-label={t("Status|Estado")}
              onChange={(e) => narrow(e.target.value)}
            >
              <option value="">{t("All statuses|Todos")}</option>
              {choices.map((v) => (
                <option value={keyOf(v)} key={v}>
                  {t(v)}
                </option>
              ))}
            </select>
          }
          cols={[
            agreement,
            ["Status|Estado", (r) => t(label(choices, state(r))), state],
            manager,
            amount,
            renewal,
            timing,
            [
              "Checklist|Tareas",
              (r) => {
                const group = tasks.filter((x) => x.parent === r.uid);
                return group.filter((x) => x.status === "Done").length + " / " + group.length;
              },
            ],
          ]}
        />
      </div>
    );
  }
  if (tab === "legal")
    return (
      <div className="stack">
        {heading("Legal review|Revisión legal", "contract")}
        <Directory
          w={w}
          rows={contracts.toSorted(
            (a, b) => Number(a.phase === "Approved") - Number(b.phase === "Approved"),
          )}
          cols={[
            agreement,
            ["Reviewer|Revisor", (r) => r.reviewer, (r) => r.reviewer],
            [
              "Phase|Fase",
              (r) => (
                <span className="line">
                  <Dot color={r.phase === "Approved" ? "#17aa86" : "#ec9854"} />
                  {t(label(phases, r.phase))}
                </span>
              ),
              (r) => r.phase,
            ],
            ["Redlines|Cambios", (r) => r.notes || "—"],
            ["Reviewed|Revisado", (r) => date(r.reviewed), (r) => r.reviewed ?? ""],
            [
              "Next step|Siguiente paso",
              (r) => {
                if (r.phase === "Approved") return <Check />;
                const next =
                  phases[
                    r.phase === "Rejected" ? 1 : phases.findIndex((s) => keyOf(s) === r.phase) + 1
                  ];
                return (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void w.save(change(r, "phase", keyOf(next), today));
                    }}
                  >
                    {t(next)}
                    <ArrowUpRight />
                  </button>
                );
              },
            ],
          ]}
        />
      </div>
    );
  if (tab === "obligations")
    return (
      <div className="stack">
        {heading("Compliance checklist|Tareas de cumplimiento", "task")}
        <Directory
          w={w}
          rows={tasks.filter((r) => !filter || r.status === filter)}
          extra={
            <select
              aria-label={t("Status|Estado")}
              value={filter}
              onChange={(e) => narrow(e.target.value)}
            >
              <option value="">{t("All statuses|Todos")}</option>
              {checks.map((v) => (
                <option value={keyOf(v)} key={v}>
                  {t(v)}
                </option>
              ))}
            </select>
          }
          cols={[
            ["Obligation|Obligación", (r) => r.name, (r) => r.name],
            ["Contract|Contrato", parent, parent],
            manager,
            [
              "Due|Plazo",
              (r) => (
                <span className={r.due < today && r.status !== "Done" ? "urgent" : ""}>
                  {date(r.due)}
                </span>
              ),
              (r) => r.due,
            ],
            ["Status|Estado", (r) => t(label(checks, r.status)), (r) => r.status],
            ["Done|Completada", action],
          ]}
        />
      </div>
    );
  const ranges = [30, 60, 90].filter((n) => n <= days);
  return (
    <div className="stack">
      <div className="line apart wrap">
        <h1>{t("Renewal radar|Renovaciones")}</h1>
        <div className="line wrap">
          {policy}
          <Add w={w} kind="contract" title="New contract|Nuevo contrato" />
        </div>
      </div>
      <Metrics
        items={[
          [t("Annual commitment|Compromiso anual"), money(committed(rows, today)), Wallet],
          [
            t("Active contracts|Contratos activos"),
            contracts.filter((r) => active(r, today)).length,
            FileText,
          ],
          [
            t("Auto-renewals|Automáticas") + " · " + days + "d",
            upcoming.filter((r) => r.renewal === "Auto-renew").length,
            RefreshCcw,
          ],
          [
            t("Expiring|Vencimientos") + " · " + days + "d",
            upcoming.filter((r) => r.renewal === "Expires").length,
            Clock3,
          ],
        ]}
      />
      <section className="panel inset stack horizons">
        <div className="line apart wrap">
          <h2>{t("Upcoming deadlines|Próximos plazos")}</h2>
          <div className="line wrap">
            <div className="line guide">
              <small className="line">
                <Dot color="#18ad95" />
                {t(renewals[0])}
              </small>
              <small className="line">
                <Dot color="#ec9854" />
                {t(renewals[1])}
              </small>
            </div>
            <div className="segments">
              {[30, 60, 90].map((n) => (
                <button
                  key={n}
                  aria-pressed={days === n}
                  onClick={() => {
                    set(n);
                    narrow("");
                  }}
                >
                  {n}d
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="rangegrid">
          {ranges.map((n) => {
            const group = upcoming.filter((r) => left(r) <= n && (n === 30 || left(r) > n - 30));
            const auto = group.filter((r) => r.renewal === "Auto-renew");
            const total = sum(group, "annual");
            const share = total ? sum(auto, "annual") / total : 0;
            return (
              <button
                className="period"
                key={n}
                aria-pressed={filter === String(n)}
                onClick={() => narrow(filter === String(n) ? "" : String(n))}
              >
                <span className="line apart">
                  <span className="line">
                    <CalendarDays />
                    {n === 30
                      ? t("Next 30 days|Próximos 30 días")
                      : n - 29 + "–" + n + t(" days| días")}
                  </span>
                  <ChevronRight />
                </span>
                <span className="line apart">
                  <strong>{money(total)}</strong>
                  <small>
                    {group.length} {t("contracts|contratos")}
                  </small>
                </span>
                <span className="gauge">
                  <span style={{ width: 100 * share + "%" }} />
                  <span style={{ width: total ? 100 * (1 - share) + "%" : 0 }} />
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <div className="split">
        <Directory
          title="Renewals & expirations|Renovaciones y vencimientos"
          w={w}
          rows={upcoming.filter(
            (r) => !filter || (left(r) <= +filter && (+filter === 30 || left(r) > +filter - 30)),
          )}
          cols={[
            agreement,
            renewal,
            amount,
            timing,
            [
              "Give notice by|Avisar antes",
              (r) =>
                +r.notice ? (
                  <span className={notice(r) < today ? "urgent" : ""}>{due(notice(r))}</span>
                ) : (
                  "—"
                ),
              notice,
            ],
          ]}
        />
        <section className="panel tasks">
          <div className="line apart">
            <h2>{t("Open obligations|Obligaciones")}</h2>
            {COMPANY_CONFIG.features.views.includes("obligations") && (
              <button
                className="plain"
                title={t("Checklist|Tareas")}
                onClick={() => w.go("obligations")}
              >
                <ArrowUpRight />
              </button>
            )}
          </div>
          {!pending.length && <Empty t={t} />}
          {pending.map((r) => (
            <div className="line task" key={r.uid}>
              {action(r)}
              <button className="plain taskname" onClick={() => w.edit(r)}>
                <b>{r.name}</b>
                <small>
                  {byId.get(byId.get(r.parent)?.parent ?? "")?.name ?? "—"} · {r.owner}
                </small>
              </button>
              <small className={r.due < today ? "urgent" : ""}>{due(r.due)}</small>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
const appStyles = `
.guide{gap:20px;margin-right:18px}
.horizons{gap:18px}
.rangegrid{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:16px}
.workspace .period{flex-direction:column;align-items:stretch;padding:14px 18px;gap:9px;border-radius:11px;box-shadow:none;color:var(--muted);font-size:13px}
.period strong{font-size:22px;letter-spacing:-.04em}
.workspace .period[aria-pressed=true]{background:var(--wash);border-color:var(--brand)}
.gauge{background:var(--soft);display:flex;border-radius:5px;height:7px;overflow:hidden}
.gauge span:first-child{background:#18ad95}.gauge span+span{background:#ec9854}
.split{display:grid;grid-template-columns:minmax(0,2.35fr) minmax(0,1fr);align-items:start;gap:20px}
.split td,.split th{padding-inline:13px}.split :is(th,td):first-child{padding-left:21px}.split td:last-child{width:20px;padding-left:0}
.subject{gap:11px}.subject small,.workspace .taskname small{display:block;font-weight:500;margin-top:2px}
.tasks>.line{padding:15px 19px}
.tasks>.task{border-top:1px solid var(--line);gap:11px}
.workspace .tick{width:19px;min-height:19px;height:19px;flex:none;border:1.5px solid color-mix(in srgb,var(--line),var(--muted) 42%);padding:0;border-radius:6px;box-shadow:none}
.workspace .tick:hover{border-color:var(--brand)}.workspace .tick[aria-pressed=true]{color:white;background:var(--accent)}
.workspace .taskname{display:block;text-align:left;padding:0;margin-right:auto}.task>small{white-space:nowrap;flex:none}
.urgent{color:var(--red);font-weight:700}
@media(max-width:1190px){.split{grid-template-columns:1fr}}
@media(max-width:960px){.split :is(td,td:first-child,td:last-child){padding-inline:0}.split td:last-child{width:auto}}
@media(max-width:760px){
.rangegrid{grid-auto-flow:row;gap:10px}.workspace .period{padding:10px 12px;gap:6px}
.period strong{font-size:18px}.horizons .guide{margin:0;order:2}
.horizons>.line{gap:9px}.horizons>.line>.line{gap:12px;justify-content:space-between;width:100%}
.workspace .horizons .segments button{padding-inline:8px}.guide{gap:9px}.guide small{font-size:11px}
}
`;

type Row = Record<string, string>;
type Field = [key: string, label: string, input?: string | string[], optional?: boolean];
type Model = { label: string; fields: Field[]; parent?: string };
type Stored = { id: string; version: number; table: string; data: Row };
type Binding = [
  label: string,
  connector: string,
  action: string,
  param?: string,
  params?: Record<string, unknown>,
];
type Theme = "light" | "dark";
type Locale = "en" | "es";
type Prefs = { theme: Theme; lang: Locale; layout: string };
type Mist = {
  context: { locale: string };
  theme: { get(): Theme; set(t: Theme): void; subscribe(fn: (t: Theme) => void): () => boolean };
  storage: {
    get(key: string, opts?: { shared: boolean }): Promise<{ value?: unknown } | null>;
    set(key: string, val: unknown, opts?: { shared: boolean }): Promise<unknown>;
  };
  db: {
    list(
      table: string,
      opts: { offset: number; limit: number; orderBy: string },
    ): Promise<{ records: Stored[]; hasMore: boolean }>;
    insert(table: string, data: Row): Promise<{ record: Stored }>;
    bulkInsert(table: string, data: Row[]): Promise<{ records: Stored[] }>;
    update(
      table: string,
      id: string,
      data: Row,
      opts: { expectedVersion: number; replace: boolean },
    ): Promise<{ record: Stored }>;
    delete(table: string, id: string): Promise<unknown>;
    clear(table: string): Promise<unknown>;
  };
  kb: {
    search(q: string): Promise<{ sources: { title: string; text: string }[]; error?: string }>;
  };
  connectors: {
    query(id: string, action: string, params: Record<string, unknown>): Promise<unknown>;
  };
};
// A module-local declaration keeps the file portable across Mist Apps.
declare const window: Window & { mist: Mist };
const demoTable = table + "_demo";
const keyOf = (s: string) => s.split("|")[0];
function label(choices: string[], value: string) {
  return choices.find((opt) => keyOf(opt) === value) ?? value;
}
function localDate() {
  const now = new Date();
  return new Date(+now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
function between(start: string, end: string) {
  return (Date.parse(end) - Date.parse(start)) / 86400000;
}

function fields(kind: string) {
  return [...models[kind].fields, ...(COMPANY_CONFIG.customFields[kind] ?? [])];
}
function validate(row: Row, lookup: Map<string, Row>) {
  if (!row.uid?.trim() || !Object.hasOwn(models, row.kind) || !row.name?.trim())
    return "Invalid record|Registro inválido";
  for (const [key, title, input, optional] of fields(row.kind)) {
    const val = row[key] ?? "";
    if (!val.trim() && optional) continue;
    if (
      !val.trim() ||
      (input === "date" &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(val) ||
          !Number.isFinite(Date.parse(val)) ||
          shift(val, 0) !== val)) ||
      ((input === "number" || input === "count") &&
        (!Number.isFinite(+val) || +val < 0 || (input === "count" && !Number.isInteger(+val)))) ||
      (Array.isArray(input) && !input.some((o) => keyOf(o) === val)) ||
      (input === "link" && lookup.get(val)?.kind !== models[row.kind].parent)
    ) {
      return "Check " + keyOf(title) + "|Revisa " + (title.split("|")[1] ?? title);
    }
  }
  return businessRule(row, lookup);
}
export function backup(rows: Row[]) {
  return JSON.stringify({ app: table, version: 1, rows }, null, 2);
}
export function readBackup(raw: string): Row[] {
  const parsed = JSON.parse(raw);
  const invalid = new Error("Invalid backup for this app|Respaldo inválido para esta aplicación");
  if (parsed?.app !== table || parsed.version !== 1 || !Array.isArray(parsed.rows)) throw invalid;
  const rows: Row[] = parsed.rows;
  const encoder = new TextEncoder();
  const ids = new Map<string, string>();
  const lookup = new Map<string, Row>();
  for (const row of rows) {
    if (
      !row ||
      typeof row !== "object" ||
      Array.isArray(row) ||
      !row.uid ||
      ids.has(row.uid) ||
      Object.values(row).some((v) => typeof v !== "string")
    )
      throw invalid;
    lookup.set(row.uid, row);
    ids.set(row.uid, crypto.randomUUID());
  }
  return rows
    .map((row) => {
      const problem = validate(row, lookup);
      if (problem || (row.parent && (!ids.has(row.parent) || !models[row.kind].parent)))
        throw new Error(problem || invalid.message);
      const copy: Row = { ...row, uid: ids.get(row.uid)! };
      if (row.parent) copy.parent = ids.get(row.parent)!;
      delete copy.demo;
      if (encoder.encode(JSON.stringify(copy)).length > 65536)
        throw new Error("Record exceeds Mist’s 64 KiB limit|Registro de más de 64 KiB");
      return copy;
    })
    .sort((a, b) => depth(a.kind) - depth(b.kind));
}
// Insert parents first so interrupted multi-batch imports retain valid links.
function depth(kind: string): number {
  const parent = models[kind].parent;
  return parent ? 1 + depth(parent) : 0;
}
async function readAll(name: string) {
  const all: Stored[] = [];
  for (;;) {
    const page = await window.mist.db.list(name, {
      offset: all.length,
      limit: 500,
      orderBy: "uid",
    });
    all.push(...page.records);
    if (!page.hasMore) return all;
    if (!page.records.length) throw new Error("Incomplete page|Página incompleta");
  }
}
async function insertAll(name: string, rows: Row[]) {
  const added: Stored[] = [];
  // Respect both the DB batch size and the bridge's JSON request size.
  const encoder = new TextEncoder();
  let batch: Row[] = [],
    bytes = 0;
  for (const row of rows) {
    const size = encoder.encode(JSON.stringify(row)).length + 1;
    if (batch.length && (batch.length === 500 || bytes + size > 400000)) {
      added.push(...(await window.mist.db.bulkInsert(name, batch)).records);
      batch = [];
      bytes = 0;
    }
    batch.push(row);
    bytes += size;
  }
  if (batch.length) added.push(...(await window.mist.db.bulkInsert(name, batch)).records);
  return added;
}

type Translate = (text: string) => string;
type Workspace = {
  rows: Row[];
  byId: Map<string, Row>;
  today: string;
  lang: Locale;
  t: Translate;
  money: (v: number, precise?: boolean) => string;
  date: (day: string) => string;
  layout: string;
  setLayout: (layout: string) => void;
  tab: string;
  go: (id: string) => void;
  edit: (r: Row) => void;
  add: (kind: string, values?: Row) => void;
  save: (r: Row) => Promise<void>;
  brain: () => void;
};
type Tab = [string, string, LucideIcon];
function Modal({
  title,
  close,
  children,
  t,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  t: Translate;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="line apart dialoghead">
        <h2>{title}</h2>
        <button className="plain" aria-label={t("Close|Cerrar")} onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">{children}</div>
    </dialog>
  );
}
function Editor({
  initial,
  w,
  close,
  busy,
  remove,
  error,
}: {
  initial: Row;
  w: Workspace;
  close: () => void;
  busy: boolean;
  remove: () => void;
  error: string;
}) {
  const [r, set] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const { t } = w;
  const existing = w.byId.has(r.uid);
  const model = models[r.kind];
  const children = w.rows.filter((row) => row.parent === r.uid);
  const parents = model.parent ? w.rows.filter((row) => row.kind === model.parent) : [];
  return (
    <Modal
      t={t}
      title={t(existing ? "Edit|Editar" : "New|Nuevo") + " · " + t(model.label)}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void w.save(r);
        }}
      >
        <fieldset disabled={busy} className="formgrid">
          {fields(r.kind).map(([k, title, input, optional]) => {
            const props = {
              name: k,
              value: r[k] ?? "",
              required: !optional,
              onChange: (
                e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
              ) => set(change(r, k, e.target.value, w.today)),
            };
            return (
              <label
                key={k}
                className={input === "textarea" || k === "name" || input === "link" ? "wide" : ""}
              >
                {t(title)}
                {optional ? " · " + t("optional|opcional") : ""}
                {input === "link" ? (
                  <select {...props}>
                    <option value="">{t("Choose|Elegir")}</option>
                    {parents.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.name}
                        {p.parent ? " · " + (w.byId.get(p.parent)?.name ?? "") : ""}
                      </option>
                    ))}
                  </select>
                ) : Array.isArray(input) ? (
                  <select {...props}>
                    <option value="" disabled>
                      —
                    </option>
                    {input.map((opt) => (
                      <option key={opt} value={keyOf(opt)}>
                        {t(opt)}
                      </option>
                    ))}
                  </select>
                ) : input === "textarea" ? (
                  <textarea {...props} rows={3} />
                ) : (
                  <input
                    {...props}
                    type={input === "count" ? "number" : (input ?? "text")}
                    min={input === "number" || input === "count" ? 0 : undefined}
                    step={input === "number" ? "any" : undefined}
                  />
                )}
              </label>
            );
          })}
        </fieldset>
        {model.parent && !parents.length && (
          <p className="notice">
            {t("Create this first|Crea primero")} · {t(models[model.parent].label)}
          </p>
        )}
        {initial.demo && (
          <p className="hint">
            {t(
              "Demo record · Removed when you start fresh|Registro de ejemplo · Se borra al empezar de cero",
            )}
          </p>
        )}
        {error && <p role="alert">{t(error)}</p>}
        {confirm && (
          <p className="notice">
            {children.length
              ? t(
                  "Reassign or delete linked records first|Reasigna o elimina los registros vinculados primero",
                )
              : t("Permanently delete this record?|¿Eliminar este registro definitivamente?")}
          </p>
        )}
        <div className="line apart actions">
          {existing && (
            <button
              className="danger"
              type="button"
              disabled={busy || (confirm && !!children.length)}
              onClick={() => (confirm ? remove() : setConfirm(true))}
            >
              <Trash2 />
              {t(confirm ? "Confirm|Confirmar" : "Delete|Eliminar")}
            </button>
          )}
          <button className="primary" disabled={busy} type="submit">
            <Check />
            {t("Save|Guardar")}
          </button>
        </div>
      </form>
      {existing && r === initial && <Related w={w} row={initial} childrenRows={children} />}
    </Modal>
  );
}
function Research({ t, close }: { t: Translate; close: () => void }) {
  const [source, setSource] = useState(-1);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<ReactNode>(null);
  const [updated, stamp] = useState("");
  const [pending, setPending] = useState(false);
  const binding = COMPANY_CONFIG.connectors[source];
  const [, connector, action, param, params] = binding ?? [];
  async function run() {
    setPending(true);
    setResult(null);
    stamp("");
    try {
      if (!binding) {
        const answer = await window.mist.kb.search(q.trim());
        if (answer.error) throw new Error(answer.error);
        setResult(
          answer.sources.length ? (
            answer.sources.map((s, i) => (
              <article className="excerpt" key={i}>
                <b>{s.title}</b>
                <p>{s.text}</p>
              </article>
            ))
          ) : (
            <Empty t={t} />
          ),
        );
      } else {
        const input = param ? { [param]: q.trim() } : {};
        const request =
          connector === "dropbox" && action === "query"
            ? { ...params, arguments: input }
            : { ...params, ...input };
        const response = await window.mist.connectors.query(connector, action, request);
        setResult(<pre>{JSON.stringify(response, null, 2)}</pre>);
      }
      stamp(new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      setResult(
        <p role="alert">
          {String(e)} ·{" "}
          {t("Check your Mist connection and access.|Revisa la conexión y los permisos en Mist.")}
        </p>,
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <Modal t={t} title={t("Company Brain|Cerebro de la empresa")} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <label>
          {t("Source|Fuente")}
          <select
            disabled={pending}
            value={source}
            onChange={(e) => {
              setSource(+e.target.value);
              setResult(null);
              stamp("");
              setQ("");
            }}
          >
            <option value={-1}>{t("Company Brain|Cerebro de la empresa")}</option>
            {COMPANY_CONFIG.connectors.map(([name], i) => (
              <option value={i} key={name}>
                {t(name)}
              </option>
            ))}
          </select>
        </label>
        {(!binding || param) && (
          <input
            required
            disabled={pending}
            aria-label={t("Query|Consulta")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              stamp("");
              setResult(null);
            }}
            placeholder={
              param === "spreadsheetId"
                ? t("Spreadsheet ID or URL|ID o URL de la hoja")
                : param === "workspace"
                  ? t("Asana workspace ID|ID del espacio de Asana")
                  : t(COMPANY_CONFIG.prompt)
            }
          />
        )}
        <button disabled={pending} className="primary">
          <Search />
          {pending
            ? "…"
            : updated
              ? t("Refresh|Actualizar")
              : t(binding && !param ? "Load|Cargar" : "Search|Buscar")}
        </button>
        {updated && (
          <small>
            {t("Updated|Actualizado")} {updated}
          </small>
        )}
        {result}
      </form>
    </Modal>
  );
}
function Empty({ t }: { t: Translate }) {
  return <p className="empty">{t("No results|Sin resultados")}</p>;
}
function Add({
  w,
  kind,
  values,
  title,
}: {
  w: Workspace;
  kind: string;
  values?: Row;
  title?: string;
}) {
  return (
    <button className="primary" onClick={() => w.add(kind, values)}>
      <Plus />
      {w.t(title ?? models[kind].label)}
    </button>
  );
}
function SearchBox({
  t,
  query,
  onQuery,
}: {
  t: Translate;
  query: string;
  onQuery: (s: string) => void;
}) {
  return (
    <label className="searchbox line">
      <Search />
      <input
        type="search"
        aria-label={t("Search|Buscar")}
        placeholder={t("Search…|Buscar…")}
        value={query}
        onChange={(e) => onQuery(e.target.value)}
      />
    </label>
  );
}
function Dot({ color }: { color: string }) {
  return <i className="dot" style={{ background: color }} />;
}
function Avatar({ name, square = false }: { name: string; square?: boolean }) {
  const hue = [215, 262, 151, 18, 328, 186, 34][
    Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0) % 7
  ];
  return (
    <span
      aria-hidden
      className={"avatar" + (square ? " squared" : "")}
      style={{ "--hue": hue } as CSSProperties}
    >
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
function Metrics({ items }: { items: [string, ReactNode, LucideIcon, ReactNode?][] }) {
  return (
    <div className="panel metrics">
      {items.map(([name, val, Icon, detail]) => (
        <div key={name} className="metric">
          <span className="line muted">
            <Icon />
            {name}
          </span>
          <div className="amount">{val}</div>
          {detail}
        </div>
      ))}
    </div>
  );
}
type Column = [name: string, display: (r: Row) => ReactNode, sort?: (r: Row) => string | number];
function Directory({
  w,
  rows,
  cols,
  title,
  extra,
}: {
  w: Workspace;
  rows: Row[];
  cols: Column[];
  title?: string;
  extra?: ReactNode;
}) {
  const { t } = w;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(-1);
  const [dir, setDir] = useState(1);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(50);
  const get = cols[sort]?.[2];
  const filtered = rows.filter(
    (r) =>
      !query ||
      [...Object.values(r), w.byId.get(r.parent)?.name]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
  );
  if (get)
    filtered.sort((a, b) => {
      const x = get(a),
        y = get(b);
      return (
        dir *
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y)))
      );
    });
  const last = Math.max(0, Math.ceil(filtered.length / size) - 1);
  const current = Math.min(last, page);
  return (
    <section className="panel directory">
      <div className="line apart wrap dirhead">
        {title && <h2>{t(title)}</h2>}
        <SearchBox
          t={t}
          query={query}
          onQuery={(v) => {
            setPage(0);
            setQuery(v);
          }}
        />
        {extra}
      </div>
      <div className="line wrap mobSort">
        <ArrowUpDown />
        <select
          aria-label={t("Sort|Ordenar")}
          value={sort}
          onChange={(e) => {
            setPage(0);
            setSort(+e.target.value);
          }}
        >
          <option value={-1}>{t("Default order|Orden original")}</option>
          {cols.map(
            ([name, , by], i) =>
              by && (
                <option key={name} value={i}>
                  {t(name)}
                </option>
              ),
          )}
        </select>
        <button onClick={() => setDir(-dir)}>{dir === 1 ? "↑" : "↓"}</button>
      </div>
      <table>
        <thead>
          <tr>
            {cols.map(([name, , by], i) => (
              <th
                key={name}
                aria-sort={sort === i ? (dir === 1 ? "ascending" : "descending") : "none"}
              >
                {by ? (
                  <button
                    className="plain"
                    onClick={() => {
                      setPage(0);
                      setSort(i);
                      setDir(sort === i ? -dir : 1);
                    }}
                  >
                    {t(name)}
                    {sort === i ? dir === 1 ? "↑" : "↓" : <ArrowUpDown />}
                  </button>
                ) : (
                  t(name)
                )}
              </th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {filtered.slice(current * size, (current + 1) * size).map((r) => (
            <tr key={r.uid} onClick={() => w.edit(r)}>
              {cols.map(([name, render], i) => (
                <td key={name} data-label={t(name)}>
                  {i === 0 ? (
                    <button
                      className="namebtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        w.edit(r);
                      }}
                    >
                      {render(r)}
                    </button>
                  ) : (
                    <div>{render(r)}</div>
                  )}
                </td>
              ))}
              <td>
                <ChevronRight />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!filtered.length && <Empty t={t} />}
      {filtered.length > 50 && (
        <div className="line wrap apart dirhead">
          <select
            aria-label={t("Rows per page|Filas por página")}
            value={size}
            onChange={(e) => {
              setSize(+e.target.value);
              setPage(0);
            }}
          >
            {[50, 100, 250].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <small>
            {1 + current * size}–{Math.min((current + 1) * size, filtered.length)} /{" "}
            {filtered.length}
          </small>
          <div className="line">
            <button
              aria-label={t("Previous|Anterior")}
              disabled={!current}
              onClick={() => setPage(current - 1)}
            >
              ←
            </button>
            <button
              aria-label={t("Next|Siguiente")}
              disabled={current === last}
              onClick={() => setPage(current + 1)}
            >
              →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default function App() {
  const { mist } = window;
  const [prefs, setPrefs] = useState<Prefs>({
    lang: COMPANY_CONFIG.locale ?? (mist.context.locale.startsWith("es") ? "es" : "en"),
    theme: mist.theme.get(),
    layout: "90",
  });
  const { lang, theme } = prefs;
  const [records, setRecords] = useState<Stored[]>([]);
  const [tab, go] = useState(tabs[0][0]);
  const [draft, edit] = useState<Row | null>(null);
  const [panel, open] = useState("");
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [today, setToday] = useState(localDate);
  const t: Translate = (s) => (lang === "es" ? (s.split("|")[1] ?? s) : keyOf(s));
  const format = (precise: boolean) =>
    new Intl.NumberFormat(lang === "es" ? "es-MX" : "en-US", {
      style: "currency",
      currency: COMPANY_CONFIG.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: precise ? 2 : 0,
    });
  const moneyFmt = format(false),
    preciseFmt = format(true);
  const dateFmt = new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const demo = records.some((r) => r.table === demoTable);
  const rows = records.map((r) => r.data);
  const stored = new Map(records.map((r) => [r.data.uid, r]));
  const byId = new Map(rows.map((r) => [r.uid, r]));
  const onError = (e: unknown) => fail(e instanceof Error ? e.message : String(e));
  async function run(action: () => Promise<void>) {
    if (busy) return;
    fail("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }
  async function load() {
    const [live, examples, initialized] = await Promise.all([
      readAll(table),
      readAll(demoTable),
      mist.storage.get("initialized", { shared: true }),
    ]);
    if (!initialized?.value) {
      if (!live.length && !examples.length && COMPANY_CONFIG.features.demo) {
        examples.push(
          ...(await insertAll(
            demoTable,
            seed(localDate()).map((r) => ({ ...r, demo: "1" })),
          )),
        );
      }
      await mist.storage.set("initialized", true, { shared: true });
    }
    // Simultaneous first loads can produce duplicate sample keys. Live copies take priority.
    setRecords([...new Map([...examples, ...live].map((r) => [r.data.uid, r])).values()]);
    setToday(localDate());
    setLoaded(true);
  }
  useEffect(() => {
    void run(async () => {
      const saved = (await mist.storage.get("preferences"))?.value as Partial<Prefs> | undefined;
      if (saved) {
        setPrefs((p) => ({ ...p, ...saved }));
        if (saved.theme) mist.theme.set(saved.theme);
      }
      await load();
    });
    const unsubscribe = mist.theme.subscribe((next) => setPrefs((p) => ({ ...p, theme: next })));
    const timer = setInterval(() => setToday(localDate()), 60000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, []);
  function prefer(patch: Partial<Prefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (patch.theme) mist.theme.set(patch.theme);
    void mist.storage.set("preferences", next).catch(onError);
  }
  function close() {
    if (!busy) {
      edit(null);
      open("");
      if (loaded) fail("");
    }
  }
  function add(kind: string, values: Row = {}) {
    const r: Row = { uid: crypto.randomUUID(), kind };
    for (const [key, , input, optional] of fields(kind)) {
      if (optional) continue;
      if (Array.isArray(input)) r[key] = keyOf(input[0]);
      if (input === "date") r[key] = today;
    }
    fail("");
    edit({ ...r, ...values });
  }
  function save(r: Row) {
    return run(async () => {
      const problem = validate(r, byId);
      if (problem) throw new Error(problem);
      if (stored.has(r.uid)) {
        const updated = new Map(byId).set(r.uid, r);
        for (const child of rows) {
          if (child.parent !== r.uid) continue;
          if (validate(child, updated))
            throw new Error("Check linked dates or fields|Revisa las fechas o campos vinculados");
        }
      }
      const old = stored.get(r.uid);
      const { record } = old
        ? await mist.db.update(old.table, old.id, r, {
            expectedVersion: old.version,
            replace: true,
          })
        : await mist.db.insert(table, r);
      setRecords((all) =>
        old ? all.map((prev) => (prev.id === old.id ? record : prev)) : [record, ...all],
      );
      edit(null);
    });
  }
  function remove() {
    if (!draft) return;
    const old = stored.get(draft.uid);
    if (!old || rows.some((r) => r.parent === draft.uid)) return;
    void run(async () => {
      await mist.db.delete(old.table, old.id);
      setRecords((all) => all.filter((r) => r.id !== old.id));
      edit(null);
    });
  }
  function startFresh() {
    void run(async () => {
      // Retain sample ancestors required by records people have added.
      const [live, examples] = await Promise.all([readAll(table), readAll(demoTable)]);
      const latest = new Map([...examples, ...live].map((r) => [r.data.uid, r.data]));
      const keep = new Map<string, Row>();
      for (const { data: row } of live) {
        let parent = latest.get(row.parent);
        while (parent?.demo && !keep.has(parent.uid)) {
          const copy = { ...parent };
          delete copy.demo;
          keep.set(parent.uid, copy);
          parent = latest.get(parent.parent);
        }
      }
      if (keep.size)
        await insertAll(
          table,
          [...keep.values()].sort((a, b) => depth(a.kind) - depth(b.kind)),
        );
      await mist.db.clear(demoTable);
      await load();
      open("");
      go(tabs[0][0]);
    });
  }
  function download() {
    const a = document.createElement("a");
    a.download = table + "-" + today + ".json";
    a.href = URL.createObjectURL(new Blob([backup(rows)], { type: "application/json" }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function restore(file: File) {
    void run(async () => {
      const incoming = readBackup(await file.text());
      try {
        await insertAll(table, incoming);
      } finally {
        await load();
      }
      open("");
      go(tabs[0][0]);
    });
  }
  const w: Workspace = {
    rows,
    byId,
    today,
    t,
    lang,
    tab,
    go,
    layout: prefs.layout,
    setLayout: (layout) => prefer({ layout }),
    money: (value, precise = false) => (precise ? preciseFmt : moneyFmt).format(value),
    date: (day) =>
      day && Number.isFinite(Date.parse(day)) ? dateFmt.format(Date.parse(day)) : "—",
    add,
    edit: (r) => {
      fail("");
      edit(r);
    },
    save,
    brain: () => open("brain"),
  };
  const active = tabs.find(([id]) => tab === id) ?? tabs[0];
  const visible = tabs.filter(
    ([id]) => COMPANY_CONFIG.features.views.includes(id) || id === tabs[0][0],
  );
  const ActiveIcon = active[2];
  return (
    <div
      className="workspace"
      lang={lang}
      style={{ "--accent": COMPANY_CONFIG.accent } as CSSProperties}
    >
      <style>{styles + appStyles}</style>
      <header>
        <div className="top line apart">
          <div className="line identity">
            <span className="logo">
              <Brand />
            </span>
            <b>{COMPANY_CONFIG.companyName}</b>
            <span className="slash">/</span>
            <span>{t(COMPANY_CONFIG.title)}</span>
          </div>
          <nav className="line">
            {visible.map(([id, title, Icon]) => (
              <button
                aria-current={tab === id ? "page" : undefined}
                key={id}
                onClick={() => go(id)}
              >
                <Icon />
                {t(title)}
              </button>
            ))}
          </nav>
          <div className="line tools">
            {COMPANY_CONFIG.features.research && (
              <button
                className="plain"
                title={t("Company Brain|Cerebro de la empresa")}
                onClick={w.brain}
              >
                <BookOpen />
              </button>
            )}
            <button
              className="plain"
              disabled={!loaded || busy}
              title={t("Data|Datos")}
              onClick={() => open("data")}
            >
              <Database />
              {demo && <span>Demo</span>}
            </button>
            <button
              className="plain"
              title={t("Language|Idioma")}
              onClick={() => prefer({ lang: lang === "es" ? "en" : "es" })}
            >
              {lang === "es" ? "EN" : "ES"}
            </button>
            <button
              className="plain"
              title={t("Theme|Tema")}
              onClick={() => prefer({ theme: theme === "dark" ? "light" : "dark" })}
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <label className="mobileNav">
          <ActiveIcon />
          {t(active[1])}
          <ChevronDown />
          <select
            aria-label={t("Section|Sección")}
            value={tab}
            onChange={(e) => go(e.target.value)}
          >
            {visible.map(([id, title]) => (
              <option key={id} value={id}>
                {t(title)}
              </option>
            ))}
          </select>
        </label>
        {!panel && !draft && error && (
          <p role="alert">
            {t(error)} <button onClick={() => void run(load)}>{t("Refresh|Actualizar")}</button>
          </p>
        )}
        {loaded ? (
          <Screen key={tab} w={w} />
        ) : (
          !error && <div className="empty">{t("Loading…|Cargando…")}</div>
        )}
      </main>
      {draft && (
        <Editor
          key={draft.uid}
          initial={draft}
          w={w}
          close={close}
          busy={busy}
          error={error}
          remove={remove}
        />
      )}
      {panel === "brain" && <Research t={t} close={close} />}
      {panel === "data" && (
        <Modal t={t} title={t("Workspace data|Datos del espacio")} close={close}>
          <fieldset className="stack" disabled={busy || !loaded}>
            <button
              onClick={() =>
                void run(async () => {
                  await load();
                  open("");
                })
              }
            >
              <RefreshCw />
              {t("Refresh|Actualizar")}
            </button>
            <button onClick={download}>
              <Download />
              {t("Export JSON|Exportar JSON")} · {rows.length}
            </button>
            <label>
              {t("Import JSON|Importar JSON")}
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) restore(file);
                }}
              />
            </label>
            <p className="hint">
              {t(
                "Imports add new copies for everyone. Existing records stay intact.|Las importaciones agregan copias para todos y conservan los registros actuales.",
              )}
            </p>
            {demo && (
              <>
                <hr />
                <p className="hint">
                  {t(
                    "Removes shared samples and edits to them. Your additions and their linked parents stay.|Borra ejemplos y sus cambios para todos. Conserva tus registros y los que necesitan.",
                  )}
                </p>
                <button className="danger" onClick={startFresh}>
                  <Trash2 />
                  {t("Clear Demo Data / Start Fresh|Borrar ejemplos / Empezar de cero")}
                </button>
              </>
            )}
          </fieldset>
          {error && <p role="alert">{t(error)}</p>}
        </Modal>
      )}
    </div>
  );
}

const styles = `
.workspace{--paper:#fff;--canvas:#f6f7fa;--soft:#f1f3f7;--line:#e2e5eb;--ink:#191e2d;--muted:#646d81;--brand:var(--accent);--green:#087c5c;--red:#bc394b;--shadow:0 1px 2px #12204208;--wash:color-mix(in srgb,var(--brand) 9%,var(--paper));background:var(--canvas);color:var(--ink);min-height:100vh;font:500 14px/1.5 'Manrope',sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.012em;overflow-wrap:anywhere}
html.dark .workspace{--paper:#191d26;--canvas:#11141b;--soft:#232935;--line:#313845;--ink:#f1f3fa;--muted:#a6afc2;--brand:color-mix(in srgb,var(--accent),white 39%);--red:#ff8997;--green:#48cfab;--shadow:0 1px 3px #0002}
.workspace *{min-width:0}
.workspace :is(button,select,input,textarea){font:inherit;font-size:13px;letter-spacing:inherit;border-radius:8px;background:var(--paper);border:1px solid var(--line);padding:8px 12px;min-height:38px;color:var(--ink);max-width:100%}
.workspace :is(button,select){cursor:pointer;font-weight:650}
.workspace button,.line,.mobileNav{display:flex;gap:8px;align-items:center}
.workspace button{justify-content:center;transition:background .15s,border-color .15s;box-shadow:var(--shadow)}
.workspace button:hover,.workspace select:hover,tbody tr:hover{background:var(--soft)}
.workspace button:disabled{opacity:.52;cursor:default}
.workspace .plain,.workspace .namebtn,nav button{border:none;background:none;box-shadow:none;color:var(--muted);padding:6px 9px}
.workspace .primary,.workspace .primary:hover{color:white;background:var(--accent);border-color:#0001;box-shadow:inset 0 1px 1px #ffffff26,0 1px 2px #12204218;padding-inline:16px}
.workspace .primary:hover{filter:brightness(1.1)}
.workspace .danger,[role=alert]{color:var(--red)}
.workspace :focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.workspace svg.lucide{width:17px;height:17px;stroke-width:1.8;flex:none}
.apart{justify-content:space-between}.wrap{flex-wrap:wrap}
.stack{display:flex;flex-direction:column;gap:16px}
.muted,.hint,small,.empty{color:var(--muted)}small,.hint{font-size:12px}.empty{padding:42px;text-align:center}
.workspace header{background:var(--paper);border-bottom:1px solid var(--line)}
.top,main{margin:auto;width:100%;max-width:1536px;padding:0 clamp(18px,3.8vw,62px)}
.top{height:70px;gap:18px}
.identity{font-size:15px;font-weight:600;gap:11px;white-space:nowrap}.identity b{max-width:clamp(95px,12vw,230px);overflow:hidden;text-overflow:ellipsis;font-size:17px;letter-spacing:-.04em;font-weight:800}
.slash{font-size:19px;font-weight:400;color:var(--muted);opacity:.45}
.logo{display:grid;place-items:center;width:33px;height:33px;background:var(--accent);border-radius:10px;color:#fff;box-shadow:inset 0 1px 2px #ffffff48,0 2px 4px #18235916;flex:none}
.workspace .logo svg{width:21px;height:21px;stroke-width:2.2}
nav.line{gap:clamp(12px,2vw,32px);height:100%}
.workspace nav button{background:none;border:0;position:relative;box-shadow:none;padding:0;height:100%;border-radius:0;color:var(--muted)}
.workspace nav button:hover{background:none;color:var(--ink)}
.workspace nav [aria-current]{color:var(--brand)}
nav [aria-current]:after{content:'';position:absolute;bottom:-1px;left:0;right:0;height:2px;background:var(--brand)}
.tools{gap:3px}.tools .plain{min-width:34px;min-height:36px;font-weight:750;font-size:12px}
.tools button:nth-last-child(3){margin-right:6px}
main{padding-block:32px 64px}.workspace main>.stack{gap:22px}
.mobileNav,.workspace .mobSort{display:none}
h1,h2,h3,b,strong{color:var(--ink)}h1{font-size:29px;font-weight:780;line-height:1.25;letter-spacing:-.047em}h2{font-size:17px;letter-spacing:-.03em;font-weight:750}h3{font-size:14px;font-weight:750;letter-spacing:-.02em}
.panel{border-radius:14px;background:var(--paper);border:1px solid var(--line);box-shadow:var(--shadow)}
.inset{padding:22px}
.metrics{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:20px 0}
.metric{display:flex;flex-direction:column;justify-content:center;gap:6px;padding-inline:clamp(18px,2vw,32px)}
.metric+.metric{border-left:1px solid var(--line)}
.metric .muted{font-size:13px;font-weight:600}
.amount{font-weight:770;font-size:clamp(23px,2.1vw,32px);line-height:1.27;letter-spacing:-.05em}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none}
.avatar{display:inline-grid;place-items:center;flex:none;border-radius:100%;font-weight:800;width:35px;height:35px;font-size:12px;background:hsl(var(--hue) 73% 92%);color:hsl(var(--hue) 47% 33%)}
.dark .avatar{background:hsl(var(--hue) 31% 27%);color:hsl(var(--hue) 72% 83%)}
.avatar.squared{border-radius:10px}
.workspace .searchbox{flex-direction:row;gap:0;position:relative;flex:0 1 236px}
.searchbox svg{position:absolute;left:12px;color:var(--muted)}
.workspace .searchbox input{width:100%;padding-left:38px}
.workspace .segments{display:flex;background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:3px;gap:2px}
.workspace .segments button{color:var(--muted);font-size:12px;min-height:30px;box-shadow:none;border:none;background:none;border-radius:6px;padding:5px 11px}
.workspace .segments button[aria-pressed=true]{color:var(--ink);background:var(--paper);box-shadow:0 1px 3px #14203a21}
.directory .dirhead{padding:16px 21px;gap:12px}
.dirhead h2{margin-right:auto}
.workspace table{width:100%;text-align:left;font-size:13px}
th,td{border-top:1px solid var(--line);padding:15px 20px;max-width:260px}
th{font-size:12px;background:color-mix(in srgb,var(--soft),var(--paper) 45%);color:var(--muted);font-weight:600;padding-block:10px}
.workspace th .plain{padding:0;font-size:inherit;min-height:20px;text-align:left}
.workspace th svg.lucide{width:13px;height:13px;opacity:.65}
.workspace .namebtn{color:var(--ink);text-align:left;padding:0;justify-content:flex-start;min-height:30px;line-height:1.5;font-size:13px;font-weight:730}
.workspace .namebtn:hover{color:var(--brand);background:none}
tbody tr{cursor:pointer}td:last-child,th:last-child{color:var(--muted);padding-left:0;width:36px}
.workspace dialog{background:var(--paper);color:var(--ink);padding:0;border-radius:17px;margin:auto;width:570px;max-width:calc(100% - 24px);max-height:90dvh;box-shadow:0 18px 90px #09142b3d}
dialog::backdrop{background:#08132b66;backdrop-filter:blur(3px)}
.dialoghead{position:sticky;top:0;background:var(--paper);padding:16px 22px;border-bottom:1px solid var(--line);z-index:2}
.inside{padding:22px}.workspace fieldset{margin:0;padding:0}
.formgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
.workspace label{font-size:12px;color:var(--muted);font-weight:650}
.workspace dialog label{display:flex;flex-direction:column;gap:6px}
.workspace dialog :is(input,select,textarea){width:100%;font-size:14px;font-weight:500}
.wide{grid-column:1/-1}
.actions{margin-top:22px}.actions .primary{margin-left:auto}
.notice,dialog .hint,[role=alert]{margin:12px 0;font-size:13px}
.workspace hr{border-top:1px solid var(--line);margin-block:12px}
.excerpt,pre{background:var(--soft);padding:16px;border-radius:10px;white-space:pre-wrap;font-size:13px}
.excerpt p{margin-top:8px}
@media(max-width:1210px){
.top,main{padding-inline:24px}.identity .slash,.identity span:last-child,.tools span{display:none}
th,td{padding-inline:12px}
}
@media(max-width:960px){
.top nav{display:none}.top{height:60px}.mobileNav{display:inline-flex;position:relative;color:var(--brand);font-weight:700;margin-bottom:14px;min-height:32px}
.mobileNav select{position:absolute;inset:0;opacity:0;width:100%}.identity .slash,.identity span:last-child{display:inline}
.workspace .mobSort{display:flex;padding:0 16px 14px}.mobSort select{flex:1}
.workspace :is(table,tbody,tr,td){display:block;width:100%;max-width:none}thead{display:none}
tbody tr{position:relative;padding:16px;border-top:1px solid var(--line)}
.workspace td{border:0;padding:4px 0}
.workspace td:not(:first-child,:last-child){display:flex;justify-content:space-between;gap:10px;align-items:center;text-align:right}
td:not(:first-child,:last-child):before{content:attr(data-label);color:var(--muted);font-size:12px;text-align:left;flex-shrink:0}
td:first-child{margin:0 24px 8px 0;width:auto}
.workspace td:last-child{position:absolute;right:14px;top:22px;width:auto}
.workspace .metric{padding-inline:14px}
}
@media(max-width:680px){
.top,main{padding-inline:16px}.top{gap:6px}.tools{gap:0}.tools .plain{min-width:36px;min-height:42px;padding:6px}.tools button:nth-last-child(3){margin:0}
.identity{gap:8px}.identity b{max-width:35vw;font-size:16px}.identity .slash,.identity span:last-child{display:none}
main{padding-block:12px 38px}.workspace main>.stack{gap:16px}
h1{font-size:23px}h2{font-size:16px}.workspace .primary{padding-inline:12px}.workspace :is(button,input,select){min-height:41px}
.workspace .metrics{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-columns:auto;grid-auto-flow:row;padding:0}
.metric{padding:15px 12px;gap:5px}.metric:nth-child(odd){border-left:none}.metric:nth-child(n+3){border-top:1px solid var(--line)}
.metric .muted{font-size:12px;gap:6px}.metric .muted svg.lucide{width:15px;height:15px}.amount{font-size:24px}
.workspace .inset,.directory .dirhead,.inside{padding:16px}.dirhead .searchbox{flex:auto}
.formgrid{grid-template-columns:minmax(0,1fr)}
.workspace dialog input,.workspace dialog select,.workspace dialog textarea{font-size:16px}
}
`;
