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
  Orbit as Brand,
  ChartSpline,
  CalendarDays,
  SlidersHorizontal,
  Receipt,
  Wallet,
  TrendingUp,
  Target,
  Users,
  ChevronLeft,
  ArrowUpRight,
  ArrowDownRight,
  Mail,
  Music2,
  Infinity as Meta,
  Triangle,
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

  title: "Marketing|Marketing",
  accent: "#6546cf",
  features: { demo: true, research: true, views: ["overview", "results", "calendar", "budget"] },
  customFields: { campaign: [["utm", "UTM campaign|Campaña UTM", "text", true]] } as Record<
    string,
    Field[]
  >,
  channels: ["Meta Ads", "Google Ads", "TikTok", "Email"],
  prompt: "Campaign or creative|Campaña o pieza",
  connectors: [
    [
      "Meta Ads · Sheets",
      "google_sheets",
      "read_range",
      "spreadsheetId",
      { range: "'Meta Ads'!A:Z" },
    ],
    [
      "Google Analytics · Sheets",
      "google_sheets",
      "read_range",
      "spreadsheetId",
      { range: "'Google Analytics'!A:Z" },
    ],
    ["Google Sheets", "google_sheets", "read_range", "spreadsheetId", { range: "A:Z" }],
    ["Shopify", "shopify", "orders", "query"],
    ["Notion", "notion", "search", "query"],
    ["Asana", "asana", "my_tasks", "workspace"],
    ["TikTok Ads", "tiktok_ads", "list_advertisers"],
  ] as Binding[],
};
const sum = (records: Row[], field: string) =>
  records.reduce((acc, r) => acc + Number(r[field] || 0), 0);
export const table = "marketing";
const tabs: Tab[] = [
  ["overview", "Performance|Rendimiento", ChartSpline],
  ["results", "Daily results|Resultados", Receipt],
  ["calendar", "Content calendar|Calendario", CalendarDays],
  ["budget", "Simulator|Simulador", SlidersHorizontal],
];
const channels = COMPANY_CONFIG.channels;
const colors = ["#7255dc", "#279fbc", "#ee9355", "#32b690"];
const icons = [Meta, Triangle, Music2, Mail];
const states = [
  "Draft|Borrador",
  "In Review|En revisión",
  "Approved|Aprobado",
  "Published|Publicado",
];
const statuses = ["Active|Activa", "Paused|En pausa", "Complete|Finalizada"];
const models: Record<string, Model> = {
  campaign: {
    label: "Campaign|Campaña",
    fields: [
      ["name", "Campaign name|Campaña"],
      ["channel", "Channel|Canal", channels],
      ["budget", "Total budget|Presupuesto total", "number"],
      ["status", "Status|Estado", statuses],
      ["owner", "Owner|Responsable"],
      ["notes", "Objective|Objetivo", "textarea", true],
    ],
  },
  result: {
    label: "Daily result|Resultado diario",
    parent: "campaign",
    fields: [
      ["parent", "Campaign|Campaña", "link"],
      ["date", "Date|Fecha", "date"],
      ["name", "Ad set or source|Conjunto o fuente"],
      ["spend", "Spend|Gasto", "number"],
      ["revenue", "Attributed revenue|Ingresos atribuidos", "number"],
      ["leads", "Leads|Prospectos", "count"],
      ["customers", "New customers|Clientes nuevos", "count"],
    ],
  },
  content: {
    label: "Creative|Pieza",
    parent: "campaign",
    fields: [
      ["name", "Title|Título"],
      ["parent", "Campaign|Campaña", "link"],
      ["date", "Publication date|Publicación", "date"],
      ["status", "Approval|Aprobación", states],
      ["owner", "Assignee|Responsable"],
      ["approver", "Reviewer|Revisor"],
      ["url", "Creative URL|URL", "url", true],
      ["notes", "Brief and feedback|Instrucciones y comentarios", "textarea", true],
    ],
  },
};
function businessRule(row: Row, _lookup: Map<string, Row>) {
  if (row.kind === "result" && row.date > localDate())
    return "Choose a past date or today|Elige una fecha pasada o de hoy";
  return "";
}
function change(row: Row, k: string, v: string, _today: string) {
  return { ...row, [k]: v };
}
export function seed(today: string) {
  const data: Row[] = [];
  const plans: [string, number, string, number, number, number][] = [
    ["Studio collection", 0, "Amira Cole", 36200, 446, 3.8],
    ["High intent · Search", 1, "Noel Reyes", 30800, 338, 4.5],
    ["Creator stories", 2, "Jules Park", 15700, 196, 2.8],
    ["Welcome series", 3, "Tessa Rose", 6200, 65, 7.6],
    ["Loyalty retargeting", 0, "Amira Cole", 8500, 111, 4.1],
    ["Brand discovery", 1, "Noel Reyes", 11300, 116, 3.2],
  ];
  plans.forEach(([name, c, owner, budget, base, rate], i) => {
    const parent = "c" + i;
    data.push({
      uid: parent,
      kind: "campaign",
      name,
      channel: channels[c % channels.length],
      owner,
      budget: String(budget),
      status: "Active",
    });
    for (let j = 0; j < 60; j++) {
      const factor =
        (0.62 + j / 137) *
        (1 +
          0.19 * Math.sin(j * 1.11) +
          0.12 * Math.sin(j * 2.18 + i / 2) +
          0.07 * Math.cos(j / 2 + i));
      const spend = Math.round(base * factor);
      const revenue = Math.round(
        spend * rate * (0.82 + j / 235 + 0.11 * Math.cos(j * 1.4 + i / 3)),
      );
      data.push({
        uid: parent + "d" + j,
        kind: "result",
        name: "Daily total",
        parent,
        date: shift(today, j - 59),
        spend: String(spend),
        revenue: String(revenue),
        leads: String(Math.round(spend / 7)),
        customers: String(Math.round(revenue / 132)),
      });
    }
  });
  const titles = [
    "Launch teaser",
    "Retargeting cut",
    "Creator Q&A",
    "Gift guide",
    "Studio photography",
    "Search copy",
    "Product reel",
    "Welcome email",
    "Behind the scenes",
    "Partner launch",
    "Customer story",
    "Newsletter",
    "Feature spot",
    "New arrivals",
    "Brand film",
    "Lookbook",
  ];
  titles.forEach((name, i) => {
    const offset = 2 * i - 15;
    data.push({
      uid: "post" + i,
      kind: "content",
      name,
      parent: "c" + (i % 6),
      date: shift(today, offset),
      status: keyOf(states[offset < 0 ? 3 : offset < 4 ? 2 : offset < 9 ? 1 : 0]),
      owner: plans[i % 6][2],
      approver: "Mara Singh",
      notes: "Check the product link and localize the closing line.",
    });
  });
  return data;
}
export function metrics(rows: Row[]) {
  const spend = sum(rows, "spend"),
    revenue = sum(rows, "revenue"),
    customers = sum(rows, "customers"),
    leads = sum(rows, "leads");
  return {
    spend,
    revenue,
    roas: spend ? revenue / spend : null,
    cac: customers ? spend / customers : null,
    cpl: leads ? spend / leads : null,
  };
}
export function simulate(
  source: number,
  destination: number,
  amount: number,
  sourceRate: number,
  destinationRate: number,
) {
  return {
    from: source - amount,
    to: destination + amount,
    lift: amount * (destinationRate - sourceRate),
  };
}
export function calendarDays(cursor: string, week: boolean) {
  const first = week ? cursor : cursor.slice(0, 8) + "01";
  const start = shift(first, -((new Date(first).getUTCDay() + 6) % 7));
  const next = shift(first, 32).slice(0, 8) + "01";
  const count = week ? 7 : Math.ceil(between(start, next) / 7) * 7;
  return Array.from({ length: count }, (_, i) => shift(start, i));
}
function Channel({ name }: { name: string }) {
  const i = channels.indexOf(name);
  const Icon = icons[i] ?? Target;
  return (
    <span className="line">
      <Icon color={colors[i % colors.length]} />
      {name}
    </span>
  );
}
function Related({ w, row }: { w: Workspace; row: Row; childrenRows: Row[] }) {
  return row.kind === "campaign" ? (
    <>
      <hr />
      <div className="line wrap">
        <Add w={w} kind="result" values={{ parent: row.uid }} />
        <Add w={w} kind="content" values={{ parent: row.uid }} />
      </div>
    </>
  ) : null;
}
function Planner({ w, campaigns }: { w: Workspace; campaigns: Row[] }) {
  const { t, rows, byId, today, date, lang } = w;
  const [cursor, set] = useState(today);
  const week = w.layout === "week";
  const toggle = (next: boolean) => w.setLayout(next ? "week" : "month");
  const days = calendarDays(cursor, week);
  const month = new Intl.DateTimeFormat(lang, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(cursor));
  function move(n: number) {
    if (week) set(shift(cursor, n * 7));
    else set(shift(cursor.slice(0, 8) + "01", n === 1 ? 32 : -1).slice(0, 8) + "01");
  }
  const headings =
    lang === "en"
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const posts = rows.filter((r) => r.kind === "content");
  return (
    <div className="stack">
      <div className="line apart wrap">
        <h1>{t("Content calendar|Calendario")}</h1>
        <Add w={w} kind="content" values={{ date: cursor }} />
      </div>
      <section className="panel inset stack">
        <div className="line apart wrap">
          <div className="line wrap">
            <button title={t("Previous|Anterior")} onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <h2>{week ? date(days[0]) + " – " + date(days[6]) : month}</h2>
            <button title={t("Next|Siguiente")} onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="line">
            <button onClick={() => set(today)}>{t("Today|Hoy")}</button>
            <div className="segments">
              <button aria-pressed={!week} onClick={() => toggle(false)}>
                {t("Month|Mes")}
              </button>
              <button aria-pressed={week} onClick={() => toggle(true)}>
                {t("Week|Semana")}
              </button>
            </div>
          </div>
        </div>
        <div className="line wrap">
          {states.map((s, i) => (
            <small className="line" key={s}>
              <Dot color={colors[i]} />
              {t(s)}
            </small>
          ))}
        </div>
        <div className={"planner" + (week ? " week" : "")}>
          {headings.map((h) => (
            <b className="weekday" key={h}>
              {h}
            </b>
          ))}
          {days.map((day, i) => {
            const list = posts.filter((r) => r.date === day);
            return (
              <div
                key={day}
                className={
                  "cell" +
                  (today === day ? " current" : "") +
                  (day.slice(0, 7) !== cursor.slice(0, 7) && !week ? " outside" : "")
                }
              >
                <button
                  className="plain day"
                  aria-label={day}
                  onClick={() => w.add("content", { date: day })}
                >
                  <span>{headings[i % 7]} </span>
                  {+day.slice(-2)}
                  <Plus />
                </button>
                {list.map((p) => (
                  <button className="creative" key={p.uid} onClick={() => w.edit(p)}>
                    <span className="line">
                      <Dot color={colors[states.findIndex((s) => keyOf(s) === p.status)]} />
                      {p.name}
                    </span>
                    <small>
                      {byId.get(p.parent)?.channel} · {t(label(states, p.status))}
                    </small>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </section>
      <Directory
        title="Creative approvals|Aprobación de piezas"
        w={w}
        rows={posts.toSorted((a, b) => a.date.localeCompare(b.date))}
        cols={[
          ["Creative|Pieza", (r) => r.name, (r) => r.name],
          ["Campaign|Campaña", (r) => campaigns.find((c) => c.uid === r.parent)?.name],
          ["Date|Fecha", (r) => date(r.date), (r) => r.date],
          ["Reviewer|Revisor", (r) => r.approver],
          ["Approval|Aprobación", (r) => t(label(states, r.status)), (r) => r.status],
          [
            "Next step|Siguiente paso",
            (r) => {
              const next = states[states.findIndex((s) => keyOf(s) === r.status) + 1];
              return next ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void w.save({ ...r, status: keyOf(next) });
                  }}
                >
                  {t(next)}
                  <ChevronRight />
                </button>
              ) : (
                <Check />
              );
            },
          ],
        ]}
      />
    </div>
  );
}
function Simulator({ w, campaigns, results }: { w: Workspace; campaigns: Row[]; results: Row[] }) {
  const { t, money } = w;
  const [selectedSource, from] = useState(campaigns[0]?.uid ?? "");
  const [selectedDestination, to] = useState(campaigns[1]?.uid ?? "");
  const [percent, set] = useState(20);
  if (campaigns.length < 2)
    return (
      <div className="stack">
        <h1>{t("Budget simulator|Simulador")}</h1>
        <p>
          {t(
            "Create two campaigns to compare budgets.|Crea dos campañas para comparar sus presupuestos.",
          )}
        </p>
        <Add w={w} kind="campaign" />
      </div>
    );
  const source = w.byId.get(selectedSource) ?? campaigns[0];
  const src = source.uid;
  const destination =
    campaigns.find((r) => r.uid === selectedDestination && r.uid !== src) ??
    campaigns.find((r) => r.uid !== src)!;
  const dst = destination.uid;
  const a = metrics(results.filter((r) => r.parent === src)),
    b = metrics(results.filter((r) => r.parent === dst));
  const available = Math.max(0, +source.budget - a.spend);
  const amount = Math.min(available, Math.round(percent * available) / 100);
  const sim = simulate(+source.budget, +destination.budget, amount, a.roas ?? 0, b.roas ?? 0);
  return (
    <div className="stack">
      <h1>{t("Budget simulator|Simulador de presupuesto")}</h1>
      <div className="panel inset stack">
        <div className="line wrap">
          {[
            [t("From|Desde"), src],
            [t("To|Hacia"), dst],
          ].map(([text, id], i) => (
            <label className="picker" key={text}>
              {text}
              <select
                value={id}
                onChange={(e) => {
                  const next = e.target.value;
                  if (!i) {
                    from(next);
                    if (next === dst) to(src);
                  } else to(next);
                }}
              >
                {campaigns.map((c) => (
                  <option key={c.uid} value={c.uid} disabled={i === 1 && c.uid === src}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <h2>
          {t("Transfer|Transferir")} {money(amount, true)} · {percent}%
        </h2>
        <input
          type="range"
          aria-label={t("Share of unspent budget|Porción del presupuesto restante")}
          min="0"
          max="100"
          step="0.1"
          value={percent}
          onChange={(e) => set(+e.target.value)}
        />
        <div className="line apart">
          <span>0%</span>
          <span>{money(available, true)} · 100%</span>
        </div>
        <p className="muted">
          {t(
            "Preview uses unspent budget and lifetime ROAS. Saved budgets stay unchanged.|Proyección con presupuesto disponible y ROAS histórico. Los presupuestos guardados se conservan.",
          )}
        </p>
      </div>
      <Metrics
        items={[
          [source.name, money(sim.from, true), Wallet],
          [destination.name, money(sim.to, true), Wallet],
          [
            t("Expected revenue change|Cambio de ingresos"),
            a.roas === null || b.roas === null ? "—" : money(sim.lift, true),
            TrendingUp,
          ],
        ]}
      />
      <Directory
        w={w}
        rows={[source, destination]}
        cols={[
          ["Campaign|Campaña", (r) => r.name],
          ["Budget|Presupuesto", (r) => money(+r.budget)],
          ["Spend|Gasto", (r) => money(r.uid === src ? a.spend : b.spend)],
          ["ROAS", (r) => ratio(r.uid === src ? a.roas : b.roas)],
        ]}
      />
    </div>
  );
}
const ratio = (n: number | null) => (n === null ? "—" : n.toFixed(2) + "×");
function Trend({ w, rows, period }: { w: Workspace; rows: Row[]; period: number }) {
  const { date, t, money, today } = w;
  const [view, choose] = useState<"revenue" | "roas" | "cac" | "cpl">("revenue");
  const [hover, track] = useState<number | null>(null);
  const buckets = new Map<string, Row[]>();
  for (const r of rows) {
    const group = buckets.get(r.date) ?? [];
    group.push(r);
    buckets.set(r.date, group);
  }
  const series = Array.from({ length: period }, (_, i) => {
    const day = shift(today, i - period + 1);
    return { day, ...metrics(buckets.get(day) ?? []) };
  });
  const both = view === "revenue";
  const rawMax = series.reduce((max, r) => Math.max(max, r[view] ?? 0, both ? r.spend : 0), 1);
  const unit = 10 ** Math.floor(Math.log10(rawMax)) / 4;
  const top = Math.ceil(rawMax / unit) * unit;
  const x = (i: number) => (720 * i) / (period - 1);
  const y = (n: number) => 190 - (182 * n) / top;
  const fmt = (v: number | null, axis = false) =>
    v === null
      ? "—"
      : view === "roas"
        ? ratio(v)
        : axis && v >= 1000
          ? money(v / 1000, true) + "k"
          : money(v, true);
  // Keep missing ratios as gaps instead of treating undefined CAC or ROAS as zero.
  function path(field: typeof view | "spend") {
    return series
      .map((p, i) => {
        const n = p[field],
          prev = series[i - 1]?.[field];
        if (n === null) return "";
        if (prev == null) return "M" + x(i) + "," + y(n);
        const step = (x(i) - x(i - 1)) * 0.38;
        return "C" + [x(i - 1) + step, y(prev), x(i) - step, y(n), x(i), y(n)].join(" ");
      })
      .join(" ");
  }
  const current = hover === null ? null : series[hover];
  return (
    <section className="panel inset stack trend">
      <div className="line apart wrap">
        <h2>{t("Performance trend|Evolución")}</h2>
        <select
          aria-label={t("Metric|Métrica")}
          value={view}
          onChange={(e) => choose(e.target.value as typeof view)}
        >
          <option value="revenue">{t("Revenue & spend|Ingresos y gasto")}</option>
          <option value="roas">ROAS</option>
          <option value="cac">CAC</option>
          <option value="cpl">CPL</option>
        </select>
      </div>
      <div className="line wrap legend">
        <small className="line">
          <Dot color="var(--brand)" />
          {both ? t("Revenue|Ingresos") : view.toUpperCase()}
        </small>
        {both && (
          <small className="line">
            <Dot color="#24b69c" />
            {t("Spend|Gasto")}
          </small>
        )}
      </div>
      <div className="plot">
        <div className="axis">
          {[4, 3, 2, 1, 0].map((n) => (
            <small key={n}>{fmt((top * n) / 4, true)}</small>
          ))}
        </div>
        <div
          className="graph"
          onPointerLeave={() => track(null)}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            track(
              Math.max(
                0,
                Math.min(
                  period - 1,
                  Math.round(((e.clientX - box.left) / box.width) * (period - 1)),
                ),
              ),
            );
          }}
        >
          <svg
            viewBox="0 0 720 190"
            preserveAspectRatio="none"
            role="img"
            aria-label={t("Daily performance|Rendimiento diario")}
          >
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="var(--brand)" stopOpacity=".21" />
                <stop offset="100%" stopColor="var(--brand)" stopOpacity=".01" />
              </linearGradient>
            </defs>
            {[4, 3, 2, 1, 0].map((i) => (
              <line
                key={i}
                x1="0"
                x2="720"
                y1={y((top * i) / 4)}
                y2={y((top * i) / 4)}
                stroke="var(--line)"
                strokeDasharray="4 4"
              />
            ))}
            {both && <path d={path(view) + "L720,190H0Z"} fill="url(#fill)" />}
            {[view, ...(both ? ["spend" as const] : [])].map((field, i) => (
              <path
                key={field}
                d={path(field)}
                fill="none"
                stroke={i ? "#24b69c" : "var(--brand)"}
                strokeWidth={2.5}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {!both &&
              series.map((r, i) => {
                const n = r[view];
                return n !== null &&
                  series[i - 1]?.[view] == null &&
                  series[i + 1]?.[view] == null ? (
                  <circle key={i} cx={x(i)} cy={y(n)} r={4} fill="var(--brand)" />
                ) : null;
              })}
            {hover !== null && (
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1="0"
                y2="190"
                stroke="var(--muted)"
                strokeDasharray="3 3"
              />
            )}
          </svg>
          {current && (
            <div className="tooltip panel" style={hover! < period / 2 ? { right: 0 } : { left: 0 }}>
              <strong>{date(current.day)}</strong>
              <p>
                {fmt(current[view])} {both ? t("revenue|ingresos") : view.toUpperCase()}
              </p>
              {both && (
                <p>
                  {fmt(current.spend)} {t("spend|gasto")}
                </p>
              )}
            </div>
          )}
          <div className="line apart ticks">
            {Array.from({ length: 7 }, (_, i) => (
              <small key={i}>{date(series[Math.round((i * (period - 1)) / 6)].day)}</small>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Screen({ w }: { w: Workspace }) {
  const { tab, t, money, rows, byId, today, date } = w;
  const [period, setPeriod] = useState(30);
  const [channel, filter] = useState("");
  const all = rows.filter((r) => r.kind === "campaign");
  const results = rows.filter((r) => r.kind === "result");
  const parent = (r: Row) => byId.get(r.parent)?.name ?? "—";
  if (tab === "calendar") return <Planner w={w} campaigns={all} />;
  if (tab === "budget") return <Simulator w={w} campaigns={all} results={results} />;
  if (tab === "results")
    return (
      <div className="stack">
        <div className="line apart wrap">
          <h1>{t("Daily results|Resultados diarios")}</h1>
          <Add w={w} kind="result" />
        </div>
        <Directory
          w={w}
          rows={results.toSorted((a, b) => b.date.localeCompare(a.date))}
          cols={[
            ["Campaign|Campaña", parent, parent],
            ["Date|Fecha", (r) => date(r.date), (r) => r.date],
            ["Ad set|Conjunto", (r) => r.name, (r) => r.name],
            [
              "Owner|Responsable",
              (r) => (
                <span className="line">
                  <Avatar name={byId.get(r.parent)?.owner ?? "—"} />
                  <span>{byId.get(r.parent)?.owner}</span>
                </span>
              ),
            ],
            ["Spend|Gasto", (r) => money(+r.spend, true), (r) => +r.spend],
            ["Revenue|Ingresos", (r) => money(+r.revenue, true), (r) => +r.revenue],
            ["Leads|Prospectos", (r) => r.leads, (r) => +r.leads],
            ["Customers|Clientes", (r) => r.customers, (r) => +r.customers],
          ]}
        />
      </div>
    );
  const start = shift(today, 1 - period);
  const recent = results.filter((r) => r.date >= start && r.date <= today);
  const previous = shift(start, -period);
  const now = metrics(recent),
    before = metrics(results.filter((r) => r.date >= previous && r.date < start));
  const campaigns = all.filter((r) => !channel || r.channel === channel);
  const split = channels.map((c) =>
    sum(
      recent.filter((r) => byId.get(r.parent)?.channel === c),
      "spend",
    ),
  );
  function delta(key: keyof typeof now) {
    const a = now[key],
      b = before[key];
    if (!b || a === null) return <small>—</small>;
    const n = (a / b - 1) * 100;
    const Icon = n > 0 ? ArrowUpRight : ArrowDownRight;
    return (
      <div className="line delta" title={t("vs previous period|vs periodo anterior")}>
        <span
          style={{
            color: (
              key === "cac" || key === "cpl"
                ? n < 0
                : key === "revenue" || key === "roas"
                  ? n > 0
                  : false
            )
              ? "var(--green)"
              : "var(--muted)",
          }}
        >
          <Icon />
          {Math.abs(n).toFixed(1)}%
        </span>
        <small>{t("vs prior " + period + "d|vs " + period + "d previos")}</small>
      </div>
    );
  }
  const groups = new Map(all.map((r) => [r.uid, { recent: [] as Row[], spent: 0 }]));
  for (const result of results) {
    const group = groups.get(result.parent);
    if (!group) continue;
    group.spent += Number(result.spend);
    if (result.date >= start && result.date <= today) group.recent.push(result);
  }
  const rollup = new Map(
    [...groups].map(([id, group]) => [id, { ...metrics(group.recent), spent: group.spent }]),
  );
  const stats = (r: Row) => rollup.get(r.uid)!;
  return (
    <div className="stack">
      <div className="line apart wrap marketingHead">
        <h1>{t("Campaign performance|Rendimiento")}</h1>
        <div className="line">
          <select
            value={period}
            aria-label={t("Date range|Periodo")}
            onChange={(e) => setPeriod(+e.target.value)}
          >
            {[7, 14, 30, 60, 90, 180, 365].map((n) => (
              <option key={n} value={n}>
                {t("Last " + n + " days|Últimos " + n + " días")}
              </option>
            ))}
          </select>
          <Add w={w} kind="campaign" title="New campaign|Nueva campaña" />
        </div>
      </div>
      <Metrics
        items={[
          [t("Total spend|Gasto total"), money(now.spend), Wallet, delta("spend")],
          [t("Revenue|Ingresos"), money(now.revenue), TrendingUp, delta("revenue")],
          [t("Blended ROAS|ROAS global"), ratio(now.roas), Target, delta("roas")],
          [
            t("Blended CAC|CAC global"),
            now.cac === null ? "—" : money(now.cac, true),
            Users,
            delta("cac"),
          ],
        ]}
      />
      <div className="charts">
        <Trend w={w} rows={recent} period={period} />
        <section className="panel inset mix stack">
          <h2>{t("Spend by channel|Gasto por canal")}</h2>
          <div className="ring">
            <svg viewBox="0 0 120 120" aria-hidden>
              <circle cx="60" cy="60" r="51" stroke="var(--soft)" strokeWidth="13" fill="none" />
              {now.spend > 0 &&
                split.map((v, i) => {
                  const share = (100 * v) / now.spend;
                  return (
                    <circle
                      key={i}
                      cx="60"
                      cy="60"
                      r="51"
                      pathLength="100"
                      stroke={colors[i % colors.length]}
                      strokeWidth="13"
                      fill="none"
                      strokeDasharray={Math.max(share - Math.min(0.65, share / 10), 0) + " 100"}
                      strokeDashoffset={
                        (-100 * split.slice(0, i).reduce((a, b) => a + b, 0)) / now.spend
                      }
                    />
                  );
                })}
            </svg>
            <div>
              <small>{t("Spend|Gasto")}</small>
              <h2>{money(now.spend)}</h2>
            </div>
          </div>
          <div className="breakdown">
            {channels.map((c, i) => (
              <div className="line" key={c}>
                <Dot color={colors[i % colors.length]} />
                {c}
                <b>{money(split[i])}</b>
                <small>{now.spend ? ((split[i] / now.spend) * 100).toFixed(1) + "%" : "—"}</small>
              </div>
            ))}
          </div>
        </section>
      </div>
      <Directory
        title="Campaigns|Campañas"
        w={w}
        rows={campaigns}
        extra={
          <select
            aria-label={t("Channel|Canal")}
            value={channel}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">{t("All channels|Todos los canales")}</option>
            {channels.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        }
        cols={[
          [
            "Campaign|Campaña",
            (r) => (
              <span className="line" title={t(label(statuses, r.status))}>
                <Dot color={r.status === "Active" ? "#24b69c" : "#9099a6"} />
                {r.name}
              </span>
            ),
            (r) => r.name,
          ],
          ["Channel|Canal", (r) => <Channel name={r.channel} />, (r) => r.channel],
          [
            "Budget used|Presupuesto usado",
            (r) => (
              <div className="pacing" title={money(stats(r).spent) + " / " + money(+r.budget)}>
                <progress max={+r.budget || 1} value={stats(r).spent} />
                {+r.budget ? Math.round((stats(r).spent / +r.budget) * 100) + "%" : "—"}
              </div>
            ),
            (r) => stats(r).spent / (+r.budget || 1),
          ],
          ["Spend|Gasto", (r) => money(stats(r).spend), (r) => stats(r).spend],
          ["Revenue|Ingresos", (r) => money(stats(r).revenue), (r) => stats(r).revenue],
          ["ROAS", (r) => <b>{ratio(stats(r).roas)}</b>, (r) => stats(r).roas ?? -1],
          [
            "CAC",
            (r) => (stats(r).cac === null ? "—" : money(stats(r).cac!, true)),
            (r) => stats(r).cac ?? -1,
          ],
          [
            "CPL",
            (r) => (stats(r).cpl === null ? "—" : money(stats(r).cpl!, true)),
            (r) => stats(r).cpl ?? -1,
          ],
        ]}
      />
    </div>
  );
}
const appStyles = `
.charts{display:grid;grid-template-columns:1.94fr 1fr;gap:20px}
.legend{gap:16px}.legend small{font-weight:630}
.delta span,.pacing{display:flex;align-items:center;gap:7px;font-weight:660;font-size:12px}
.delta span{gap:2px}.delta small{font-size:11px}
.workspace .trend select{font-size:12px;min-height:32px;padding:5px 9px}
.plot{display:flex;gap:12px;flex:1;padding:4px 0 29px}
.graph{flex:1;position:relative;min-height:184px}
.graph>svg{position:absolute;width:100%;height:100%;overflow:visible}
.axis{display:flex;flex-direction:column;justify-content:space-between;align-items:end;margin:1px 0 -8px}
.ticks{position:absolute;top:calc(100% + 10px);width:100%}
.plot small{font-size:11px}.tooltip{position:absolute;top:0;padding:12px 15px;font-size:12px;pointer-events:none}
.mix{gap:13px}.ring{position:relative;display:grid;place-items:center;width:154px;aspect-ratio:1;margin:auto}
.ring svg{width:100%;transform:rotate(-90deg)}.ring>div{position:absolute;text-align:center;width:70%}
.breakdown{display:grid;gap:8px;font-size:13px}
.breakdown b{margin-left:auto}.breakdown small{width:53px;text-align:right}
.pacing progress{width:72px;height:6px;border:none;appearance:none}
progress::-webkit-progress-bar{background:var(--soft);border-radius:6px}
progress::-webkit-progress-value{background:var(--brand);border-radius:6px}
.picker{flex:1 1 260px;display:grid;gap:5px}
.workspace input[type=range]{padding:0;width:100%;accent-color:var(--brand)}
.planner{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.cell,.weekday{background:var(--paper);padding:6px}.cell{min-height:105px}.week .cell{min-height:250px}
.weekday{text-align:center;font-size:12px}.outside{background:var(--canvas)}
.workspace .day{width:100%;justify-content:space-between;min-height:30px}
.day span{display:none}.workspace .current .day{background:var(--wash);color:var(--brand)}
.workspace .creative{flex-direction:column;align-items:start;text-align:left;font-size:12px;gap:3px;width:100%;margin-top:5px;padding:8px}
.creative small{font-size:11px}
@media(max-width:1100px){.charts{grid-template-columns:1.65fr 1fr}.workspace th,.workspace td{padding-inline:10px}}
@media(max-width:850px){.charts{grid-template-columns:1fr}.planner{grid-template-columns:1fr}.weekday{display:none}.day span{display:inline}.cell,.week .cell{min-height:0}.workspace .day{justify-content:start}.day svg{margin-left:auto}}
@media(max-width:680px){
.marketingHead>.line{justify-content:space-between;width:100%}.marketingHead{gap:13px}
.delta small{font-size:10px}.delta{gap:4px}.ticks small:nth-child(even){display:none}
.charts{gap:16px}.trend{gap:13px}.workspace .trend select{max-width:128px;font-size:11px}.trend h2{font-size:15px}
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
    layout: "month",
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
