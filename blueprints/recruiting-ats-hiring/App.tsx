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
  Layers3 as Brand,
  Columns3,
  BriefcaseBusiness,
  ClipboardCheck,
  Mail,
  ChartNoAxesColumn,
  CircleDashed,
  CircleDot,
  MessagesSquare,
  Send,
  CircleCheck,
  Users,
  Clock3,
  Star,
  List,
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

  title: "Recruiting|Selección",
  accent: "#5954ce",
  features: {
    demo: true,
    research: true,
    views: ["pipeline", "roles", "reviews", "offers", "analytics"],
  },
  customFields: {
    person: [["portfolio", "Portfolio URL|URL del portafolio", "url", true]],
  } as Record<string, Field[]>,
  prompt: "Interview rubric, role or candidate|Rúbrica, puesto o candidato",
  connectors: [
    ["Google Drive", "google_drive", "search_files", "query"],
    ["SharePoint", "sharepoint", "search_documents", "query"],
    ["Gmail", "gmail", "search", "q"],
    ["Outlook", "outlook", "search_messages", "search"],
    ["Slack", "slack", "search", "query"],

    ["Google Calendar", "google_calendar", "list_events", "q"],
    ["Outlook Calendar · 30 days|Calendario Outlook · 30 días", "outlook", "list_events"],
  ] as Binding[],
};
export const table = "hiring";
const tabs: Tab[] = [
  ["pipeline", "Pipeline|Proceso", Columns3],
  ["roles", "Requisitions|Vacantes", BriefcaseBusiness],
  ["reviews", "Scorecards|Evaluaciones", ClipboardCheck],
  ["offers", "Offers|Ofertas", Mail],
  ["analytics", "Analytics|Análisis", ChartNoAxesColumn],
];
const stages = [
  "Applied|Solicitud",
  "Screen|Filtro",
  "Interview|Entrevista",
  "Offer|Oferta",
  "Hired|Contratación",
];
const colors = ["#8390a9", "#5185e9", "#9062e7", "#ed9c3b", "#27af80"];
const stageIcons = [CircleDashed, CircleDot, MessagesSquare, Send, CircleCheck];
const rating = ["1", "2", "3", "4", "5"];
const roles = ["Open|Abierta", "On hold|En pausa", "Filled|Cubierta", "Closed|Cerrada"];
const decisions = ["Strong yes|Sí rotundo", "Yes|Sí", "No|No", "Strong no|No rotundo"];
const offers = ["Draft|Borrador", "Sent|Enviada", "Accepted|Aceptada", "Declined|Rechazada"];
const models: Record<string, Model> = {
  role: {
    label: "Requisition|Vacante",
    fields: [
      ["name", "Job title|Puesto"],
      ["team", "Department|Área"],
      ["location", "Location|Ubicación"],
      ["owner", "Hiring manager|Responsable"],
      ["opened", "Opened|Apertura", "date"],
      ["status", "Status|Estado", roles],
      ["notes", "Description|Descripción", "textarea", true],
    ],
  },
  person: {
    label: "Candidate|Candidato",
    parent: "role",
    fields: [
      ["name", "Full name|Nombre completo"],
      ["parent", "Requisition|Vacante", "link"],
      ["stage", "Stage|Etapa", stages],
      ["source", "Source|Fuente"],
      ["email", "Email|Correo", "email"],
      ["applied", "Applied|Solicitud", "date"],
      ["hired", "Hire date if hired|Fecha si se contrató", "date", true],
      ["notes", "Notes|Notas", "textarea", true],
    ],
  },
  review: {
    label: "Scorecard|Evaluación",
    parent: "person",
    fields: [
      ["parent", "Candidate|Candidato", "link"],
      ["name", "Interviewer|Entrevistador"],
      ["date", "Interview|Entrevista", "date"],
      ["decision", "Recommendation|Recomendación", decisions],
      ["craft", "Role skills · 1–5|Competencia · 1–5", rating],
      ["team", "Collaboration · 1–5|Colaboración · 1–5", rating],
      ["thinking", "Problem solving · 1–5|Resolución · 1–5", rating],
      ["notes", "Feedback|Comentarios", "textarea"],
    ],
  },
  offer: {
    label: "Offer|Oferta",
    parent: "person",
    fields: [
      ["parent", "Candidate|Candidato", "link"],
      ["name", "Package / level|Paquete / nivel"],
      ["salary", "Annual base|Base anual", "number"],
      ["bonus", "Bonus|Bono", "number"],
      ["equity", "Equity|Acciones", "text", true],
      ["status", "Status|Estado", offers],
      ["expires", "Respond by|Respuesta antes de", "date"],
      ["notes", "Terms|Condiciones", "textarea", true],
    ],
  },
};
function businessRule(row: Row, lookup: Map<string, Row>) {
  if (row.kind === "person") {
    if ((row.stage === "Hired") !== !!row.hired || (row.hired && row.hired < row.applied))
      return "Check stage and hire date|Revisa la etapa y fecha de contratación";
    if (row.applied < lookup.get(row.parent)!.opened)
      return "Application predates opening|Solicitud anterior a la apertura";
  }

  return "";
}
function change(row: Row, k: string, v: string, today: string) {
  return k === "stage"
    ? { ...row, stage: v, hired: v === "Hired" ? today : "" }
    : { ...row, [k]: v };
}
export function seed(today: string): Row[] {
  const data: Row[] = [
    ["Product Designer", "Design", "New York", "Avery Tran", "Open"],
    ["Frontend Engineer", "Engineering", "Remote", "Miles Fischer", "Open"],
    ["Growth Lead", "Marketing", "London", "Maya Chen", "Open"],
    ["Account Executive", "Sales", "Chicago", "Rose James", "Open"],
    ["Data Analyst", "Analytics", "Austin", "Miles Fischer", "Filled"],
    ["Brand Designer", "Design", "Remote", "Avery Tran", "Filled"],
  ].map(([name, team, location, owner, status], i) => ({
    kind: "role",
    uid: "role" + i,
    name,
    team,
    location,
    owner,
    status,
    opened: shift(today, -35 - i * 3),
  }));
  const names = [
    "Olivia Bennett",
    "Mateo Cruz",
    "Isla Rhodes",
    "Finn Morgan",
    "Lena Sato",
    "Aaron Shah",
    "Daniel Cho",
    "Amelia Torres",
    "Sam Rivers",
    "Eva Laurent",
    "Ben Taylor",
    "Sofia Reyes",
    "James Wilson",
    "Elena Park",
    "Theo Cooper",
    "Mia Patel",
    "Luca Rossi",
    "Nora Walsh",
    "Jay Collins",
    "Chloe Kim",
  ];
  const sources = ["LinkedIn", "Referral", "Careers", "Wellfound"];
  const notes = [
    "Clear product instincts and a thoughtful critique of the onboarding flow.",
    "Walked through measurable improvements with the support team.",
    "Strong examples of ownership across functions. Follow up on prioritization.",
    "Explained tradeoffs well, including the cost of reversing a decision.",
  ];
  names.forEach((name, i) => {
    const idx = i < 6 ? 0 : i < 11 ? 1 : i < 15 ? 2 : i < 18 ? 3 : 4;
    const uid = "p" + i;
    const age = [1, 4, 9, 18, 30][idx] + (i % 4);
    data.push({
      uid,
      kind: "person",
      name,
      parent: "role" + (idx === 4 ? i - 14 : (i + idx) % 4),
      email: name.toLowerCase().replace(" ", ".") + "@example.com",
      stage: keyOf(stages[idx]),
      applied: shift(today, -age),
      source: sources[(i + idx) % 4],
      hired: idx === 4 ? shift(today, 17 - i) : "",
      notes: idx === 0 ? "" : notes[i % 4],
    });
    if (idx >= 2)
      data.push({
        uid: "review" + i,
        kind: "review",
        parent: uid,
        name: data[(i + idx) % 4].owner,
        date: shift(today, 8 - age),
        decision: keyOf(decisions[i % 2]),
        craft: String(5 - (i % 2)),
        team: String(3 + (i % 3)),
        thinking: String(5 - (i % 4 === 0 ? 2 : 0)),
        notes: notes[i % 4],
      });
    if (idx >= 3)
      data.push({
        uid: "offer" + i,
        kind: "offer",
        parent: uid,
        name: "Level " + (3 + (i % 3)),
        salary: String(95000 + (i % 5) * 14000),
        bonus: "8500",
        equity: "0.04%",
        status: idx === 4 ? "Accepted" : i === 16 ? "Draft" : "Sent",
        expires: shift(today, idx === 4 ? -1 : i - 12),
      });
  });
  return data;
}
export function funnel(rows: Row[]) {
  const people = rows.filter((r) => r.kind === "person");
  const opened = new Map(rows.filter((r) => r.kind === "role").map((r) => [r.uid, r.opened]));
  const first = new Map<string, string>();
  for (const r of people)
    if (
      r.stage === "Hired" &&
      r.hired &&
      opened.has(r.parent) &&
      r.hired < (first.get(r.parent) ?? "9999-12-31")
    )
      first.set(r.parent, r.hired);
  const days = first.size
    ? [...first].reduce((n, [id, day]) => n + between(opened.get(id)!, day), 0) / first.size
    : null;
  return {
    days,
    reached: stages.map(
      (_, i) => people.filter((p) => stages.findIndex((s) => keyOf(s) === p.stage) >= i).length,
    ),
  };
}
function Related({ w, row, childrenRows }: { w: Workspace; row: Row; childrenRows: Row[] }) {
  return (
    <div className="stack">
      {childrenRows.length > 0 && <hr />}
      {childrenRows.map((r) => (
        <button key={r.uid} onClick={() => w.edit(r)}>
          {w.t(models[r.kind].label)} · {r.name}
          <ChevronRight />
        </button>
      ))}
      {row.kind === "person" && (
        <div className="line wrap">
          <Add kind="review" values={{ parent: row.uid }} w={w} />
          <Add kind="offer" values={{ parent: row.uid }} w={w} />
        </div>
      )}
    </div>
  );
}
function score(r: Row) {
  return (+r.craft + +r.team + +r.thinking) / 3;
}
function Screen({ w }: { w: Workspace }) {
  const { tab, rows, byId, t, edit, add, money, date, today } = w;
  const [role, pick] = useState("");
  const [query, search] = useState("");
  const [selected, focus] = useState(0);
  const dragging = useRef("");
  const people = rows.filter((r) => r.kind === "person");
  const jobs = rows.filter((r) => r.kind === "role");
  const reviews = rows.filter((r) => r.kind === "review");
  const packages = rows.filter((r) => r.kind === "offer");
  const stats = funnel(rows);
  const title = (s: string) => <h1>{t(s)}</h1>;
  const parent = (r: Row) => byId.get(r.parent)?.name ?? "—";
  const person = (r: Row) => (
    <span className="line">
      <Avatar name={r.name} />
      {r.name}
    </span>
  );
  const stage = (r: Row) => (
    <span className="line">
      <Dot color={colors[stages.findIndex((s) => keyOf(s) === r.stage)]} />
      {t(label(stages, r.stage))}
    </span>
  );
  const scores = new Map<string, number[]>();
  for (const r of reviews) {
    const a = scores.get(r.parent) ?? [];
    a.push(score(r));
    scores.set(r.parent, a);
  }
  const average = (r: Row) => {
    const a = scores.get(r.uid);
    return a ? a.reduce((n, v) => n + v, 0) / a.length : 0;
  };
  const counters = (
    <Metrics
      items={[
        [
          t("Active candidates|Candidatos activos"),
          people.filter((r) => r.stage !== "Hired").length,
          Users,
        ],
        [
          t("Open positions|Vacantes abiertas"),
          jobs.filter((r) => r.status === "Open").length,
          BriefcaseBusiness,
        ],
        [
          t("Offers sent|Ofertas enviadas"),
          packages.filter((r) => r.status === "Sent").length,
          Send,
        ],
        [
          t("Avg. time to fill|Tiempo promedio"),
          stats.days === null ? "—" : Math.round(stats.days) + " " + t("days|días"),
          Clock3,
        ],
      ]}
    />
  );
  if (tab === "analytics")
    return (
      <div className="stack">
        {title("Hiring analytics|Análisis de contratación")}
        {counters}
        <section className="panel inset stack">
          <h2>{t("Hiring funnel|Embudo de contratación")}</h2>
          {stats.reached.map((n, i) => (
            <div key={i} className="funnel">
              <b>{t(stages[i])}</b>
              <span
                style={{ background: colors[i], width: (100 * n) / (people.length || 1) + "%" }}
              />
              <b>{n}</b>
              <span>{people.length ? Math.round((100 * n) / people.length) + "%" : "—"}</span>
            </div>
          ))}
        </section>
        <Directory
          title="Time to first hire|Tiempo hasta contratar"
          w={w}
          rows={jobs}
          cols={[
            ["Role|Puesto", (r) => r.name, (r) => r.name],
            ["Opened|Apertura", (r) => date(r.opened), (r) => r.opened],
            ["Hiring manager|Responsable", (r) => r.owner, (r) => r.owner],
            [
              "Days|Días",
              (r) => funnel([r, ...people.filter((p) => p.parent === r.uid)]).days ?? "—",
            ],
          ]}
        />
      </div>
    );
  if (tab === "roles")
    return (
      <div className="stack">
        <div className="line apart wrap">
          {title("Requisitions|Vacantes")}
          <Add w={w} kind="role" />
        </div>
        {roles.map((s, i) => {
          const group = jobs.filter((j) => j.status === keyOf(s));
          return (
            (group.length > 0 || i === 0) && (
              <section className="stack" key={s}>
                <h2 className="line">
                  <Dot color={i === 0 ? colors[4] : colors[0]} />
                  {t(s)} · {group.length}
                </h2>
                <div className="jobs">
                  {group.map((j) => (
                    <button className="panel job" key={j.uid} onClick={() => edit(j)}>
                      <span className="line">
                        <BriefcaseBusiness />
                        {j.name}
                      </span>
                      <span className="muted">
                        {j.team} · {j.location}
                      </span>
                      <span className="line">
                        <Avatar name={j.owner} />
                        {j.owner}
                      </span>
                      <span className="line">
                        <Users />
                        {people.filter((p) => p.parent === j.uid).length} · {date(j.opened)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )
          );
        })}
      </div>
    );
  if (tab === "reviews" || tab === "offers") {
    const isOffer = tab === "offers";
    return (
      <div className="stack">
        <div className="line apart wrap">
          {title(isOffer ? "Offer packages|Ofertas" : "Interview scorecards|Evaluaciones")}
          <Add w={w} kind={isOffer ? "offer" : "review"} />
        </div>
        <Directory
          w={w}
          rows={isOffer ? packages : reviews}
          cols={[
            ["Candidate|Candidato", parent, parent],
            ...(isOffer
              ? ([
                  ["Package|Paquete", (r) => r.name, (r) => r.name],
                  ["Base|Base", (r) => money(+r.salary), (r) => +r.salary],
                  ["Bonus|Bono", (r) => money(+r.bonus), (r) => +r.bonus],
                  ["Equity|Acciones", (r) => r.equity || "—"],
                  ["Respond by|Plazo", (r) => date(r.expires), (r) => r.expires],
                  ["Status|Estado", (r) => t(label(offers, r.status)), (r) => r.status],
                ] as Column[])
              : ([
                  ["Interviewer|Entrevistador", (r) => r.name, (r) => r.name],
                  ["Date|Fecha", (r) => date(r.date), (r) => r.date],
                  ["Rating|Puntaje", (r) => score(r).toFixed(1) + " / 5", score],
                  [
                    "Recommendation|Recomendación",
                    (r) => t(label(decisions, r.decision)),
                    (r) => r.decision,
                  ],
                  ["Feedback|Comentarios", (r) => r.notes],
                ] as Column[])),
          ]}
        />
      </div>
    );
  }
  const filtered = people.filter(
    (r) =>
      (!role || r.parent === role) &&
      [r.name, r.email, parent(r), r.source].join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  const groups = stages.map((s) => filtered.filter((r) => r.stage === keyOf(s)));
  const board = w.layout === "board";
  return (
    <div className="stack">
      <div className="line apart wrap">
        {title("Hiring pipeline|Selección")}
        <Add
          w={w}
          kind="person"
          title="Add candidate|Añadir candidato"
          values={role ? { parent: role } : {}}
        />
      </div>
      {counters}
      <div className="line wrap filters">
        {board && <SearchBox t={t} query={query} onQuery={search} />}
        <select
          value={role}
          aria-label={t("Position|Puesto")}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">{t("All positions|Todos los puestos")}</option>
          {jobs.map((j) => (
            <option key={j.uid} value={j.uid}>
              {j.name}
            </option>
          ))}
        </select>
        <div className="segments">
          {(
            [
              ["board", "Board|Tablero", Columns3],
              ["table", "Table|Tabla", List],
            ] as Tab[]
          ).map(([id, text, Icon]) => (
            <button
              key={id}
              aria-pressed={w.layout === id}
              onClick={() => w.setLayout(id)}
              title={t(text)}
            >
              <Icon />
              <span>{t(text)}</span>
            </button>
          ))}
        </div>
      </div>
      {board ? (
        <>
          <div className="stagePicker">
            {groups.map((group, i) => (
              <button key={i} aria-pressed={selected === i} onClick={() => focus(i)}>
                <Dot color={colors[i]} />
                {group.length}
                <small>{t(stages[i])}</small>
              </button>
            ))}
          </div>
          <div className="board">
            {groups.map((group, i) => {
              const Icon = stageIcons[i];
              return (
                <section
                  key={i}
                  data-active={selected === i}
                  className="lane"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const r = byId.get(dragging.current);
                    dragging.current = "";
                    document.body.classList.remove("moving");
                    if (r && r.stage !== keyOf(stages[i]))
                      void w.save(change(r, "stage", keyOf(stages[i]), today));
                  }}
                >
                  <div className="line lanehead">
                    <Icon color={colors[i]} />
                    <h3>{t(stages[i])}</h3>
                    <span>{group.length}</span>
                    <button
                      className="plain"
                      title={t("Add|Añadir") + " · " + t(stages[i])}
                      onClick={() =>
                        add("person", {
                          parent: role,
                          stage: keyOf(stages[i]),
                          hired: i === 4 ? today : "",
                        })
                      }
                    >
                      <Plus />
                    </button>
                  </div>
                  {group.map((r) => (
                    <button
                      className="personcard"
                      key={r.uid}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", r.uid);
                        dragging.current = r.uid;
                        document.body.classList.add("moving");
                      }}
                      onDragEnd={() => {
                        dragging.current = "";
                        document.body.classList.remove("moving");
                      }}
                      onClick={() => edit(r)}
                    >
                      <span className="line">
                        <Avatar name={r.name} />
                        <span>
                          <strong>{r.name}</strong>
                          <small>{parent(r)}</small>
                        </span>
                      </span>
                      <span className="line apart cardmeta">
                        <span
                          className="line"
                          title={t("Days since application|Días desde la solicitud")}
                        >
                          <Clock3 />
                          {between(r.applied, today)}d
                        </span>
                        {!!average(r) && (
                          <span className="line">
                            <Star />
                            {average(r).toFixed(1)}
                          </span>
                        )}
                        <span>
                          {r.source === "Referral"
                            ? t("Referral|Referido")
                            : r.source === "Careers"
                              ? t("Careers|Empleos")
                              : r.source}
                        </span>
                      </span>
                    </button>
                  ))}
                  {!group.length && <Empty t={t} />}
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <Directory
          w={w}
          rows={people.filter((r) => !role || r.parent === role)}
          cols={[
            ["Candidate|Candidato", person, (r) => r.name],
            ["Position|Puesto", parent, parent],
            ["Stage|Etapa", stage, (r) => stages.findIndex((s) => keyOf(s) === r.stage)],
            ["Source|Fuente", (r) => r.source, (r) => r.source],
            ["Applied|Solicitud", (r) => date(r.applied), (r) => r.applied],
            ["Rating|Puntaje", (r) => (average(r) ? average(r).toFixed(1) : "—"), average],
          ]}
        />
      )}
    </div>
  );
}
const appStyles = `
.filters .segments{margin-left:auto}
.jobs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr));gap:15px}
.workspace .job{flex-direction:column;align-items:start;gap:14px;padding:22px;font-size:15px}
.job .muted,.job .line:nth-child(n+3){font-size:13px}
.funnel{display:grid;grid-template-columns: minmax(80px,15%) 1fr 24px 44px;align-items:center;gap:10px}
.funnel span:first-of-type{height:26px;border-radius:4px}
.board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}
.lane{display:flex;flex-direction:column;gap:10px;padding:0 10px 10px;background:color-mix(in srgb,var(--line) 54%,var(--canvas));border-radius:13px}
.moving .lane:hover{outline:2px dashed var(--brand)}
.lanehead{margin:6px 0 -2px;padding-left:5px;gap:7px}
.lanehead span{font-weight:700;font-size:12px;color:var(--muted);padding:0 6px;background:var(--paper);border-radius:6px}
.lanehead button{margin-left:auto}
.workspace .personcard{flex-direction:column;align-items:stretch;gap:16px;padding:16px;border-radius:10px;box-shadow:0 1px 3px #0a17310a;text-align:left}
.workspace .personcard:hover{background:var(--paper);border-color:var(--brand)}
.personcard>.line:first-child{gap:11px}.personcard strong{font-size:14px;font-weight:760}
.personcard small{display:block;font-size:12px;font-weight:520;margin-top:2px}
.cardmeta{color:var(--muted);font-size:12px;font-weight:560;gap:8px}
.cardmeta .line{gap:4px}.cardmeta>span:last-child{margin-left:auto}
.cardmeta svg.lucide{width:14px;height:14px}.cardmeta svg.lucide-star{color:#e9a23d;fill:#ffbc53}
.stagePicker{display:none}
@media(max-width:1200px){.board{gap:8px}.lane{padding-inline:6px}.workspace .personcard{padding:12px 9px}.personcard .avatar{width:30px;height:30px}}
@media(max-width:1040px){
.board{grid-template-columns:1fr}.lane[data-active=false]{display:none}
.stagePicker{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
.workspace .stagePicker button{flex-wrap:wrap;padding:7px 0;gap:4px;font-size:14px}
.stagePicker small{flex-basis:100%;font-size:10px}.stagePicker [aria-pressed=true]{border-color:var(--brand);background:var(--wash)}
.workspace .personcard{padding:16px}.personcard .avatar{width:36px;height:36px}
}
@media(max-width:680px){
.filters .searchbox{flex-basis:100%}.filters select{flex:1}.filters .segments span{display:none}
.workspace .segments button{min-height:34px}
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
        const response = await window.mist.connectors.query(connector, action, {
          ...params,
          ...(param ? { [param]: q.trim() } : {}),
        });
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
    layout: "board",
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
