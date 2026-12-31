import {
  ArrowDownUp,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  Clock3,
  Columns3,
  Database,
  Inbox,
  Mail,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
  Table2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const locale = window.mist.context.locale || "en";
const t = (en: string, es: string) => (locale.startsWith("es") ? es : en);
const day = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
function shifted(n: number, start = new Date()) {
  const d = new Date(start);
  d.setDate(d.getDate() + n);
  return day(d);
}
function dateText(value: string | number) {
  if (!value) return "—";
  const d = new Date(
    typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) ? value + "T12:00" : value,
  );
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(locale, { month: "short", day: "numeric" });
}
const signIn = t(
  "Sign in to Mist for live access.",
  "Inicia sesión en Mist para acceder a datos en vivo.",
);
function problem(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /token unavailable|signed.in|requires.member/.test(message) ? signIn : message;
}
function Link({ url, children }) {
  return typeof url === "string" && /^https:\/\//i.test(url) ? (
    <a href={url} rel="noopener noreferrer" target="_blank">
      {children} <ArrowUpRight size={14} />
    </a>
  ) : (
    <strong>{children}</strong>
  );
}

type Entry<T> = { id: string; version: number; data: T };
type Directory = Record<string, { connected: boolean }>;
function useWorkspace<T>(table: string, examples: Entry<T>[]) {
  const [rows, setRows] = useState<Entry<T>[]>([]);
  const [directory, setDirectory] = useState<Directory>({});
  const [demo, setDemo] = useState(true);
  const [reading, setReading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [updated, setUpdated] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    async function list() {
      const records: Entry<T>[] = [];
      for (;;) {
        const page = await window.mist.db.list(table, { limit: 500, offset: records.length });
        records.push(...page.records);
        if (!page.hasMore || !page.records.length) return records;
      }
    }
    async function load() {
      const [db, accounts] = await Promise.allSettled([list(), window.mist.connectors.list()]);
      if (!current) return;
      if (db.status === "fulfilled") {
        setRows(db.value);
        setDemo(false);
      } else if (!demo || !updated) {
        setRows(examples);
        setDemo(true);
      }
      setDirectory(accounts.status === "fulfilled" ? accounts.value.connectors : {});
      setLoadError(
        [
          ...new Set(
            [db, accounts].flatMap((r) => (r.status === "rejected" ? [problem(r.reason)] : [])),
          ),
        ].join(" · "),
      );
      setUpdated(
        new Date().toLocaleTimeString(locale, {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      );
      setReading(false);
    }
    load();
    return () => {
      current = false;
    };
  }, [revision]);
  async function save(data: T, existing?: Entry<T>) {
    if (reading || saving) return false;
    setSaving(true);
    setSaveError("");
    try {
      const next: Entry<T> = demo
        ? { id: existing?.id ?? crypto.randomUUID(), data, version: (existing?.version ?? 0) + 1 }
        : (existing
            ? await window.mist.db.update(table, existing.id, data, {
                expectedVersion: existing.version,
              })
            : await window.mist.db.insert(table, data)
          ).record;
      setRows((old) =>
        existing ? old.map((row) => (row.id === existing.id ? next : row)) : [next, ...old],
      );
      return true;
    } catch (error) {
      setSaveError(
        problem(error) + " · " + t("Refresh before retrying.", "Actualiza antes de reintentar."),
      );
      return false;
    } finally {
      setSaving(false);
    }
  }
  return {
    rows,
    directory,
    demo,
    reading,
    busy: reading || saving,
    updated,
    loadError,
    saveError,
    save,
    reset() {
      if (demo) setRows(examples);
    },
    refresh() {
      if (!reading && !saving) {
        setReading(true);
        setSaveError("");
        setRevision((n) => n + 1);
      }
    },
  };
}

function Toolbar({ work, children }) {
  const [theme, setTheme] = useState(window.mist.theme.get());
  const [open, setOpen] = useState(false);
  useEffect(() => window.mist.theme.subscribe(setTheme), []);
  return (
    <div className="line tools">
      <button
        className="quiet status"
        title={t("Data sources", "Fuentes de datos")}
        onClick={() => setOpen(true)}
      >
        <i
          className="dot"
          style={{ background: work.demo || work.loadError ? "#eaaa4b" : "#13b692" }}
        />
        {work.reading
          ? t("Loading", "Cargando")
          : work.demo
            ? t("Demo", "Demo")
            : work.loadError
              ? t("Check access", "Ver acceso")
              : t("Live", "En vivo")}
        <Database />
      </button>
      <span className="stamp">{work.updated && t("Updated ", "Actualizado ") + work.updated}</span>
      <button
        className="icon"
        title={t("Refresh", "Actualizar")}
        disabled={work.busy}
        onClick={work.refresh}
      >
        <RefreshCw className={work.reading ? "animate-spin" : ""} />
      </button>
      <button
        className="icon"
        title={t("Switch theme", "Cambiar tema")}
        onClick={() => window.mist.theme.set(theme === "light" ? "dark" : "light")}
      >
        {theme === "dark" ? <Sun /> : <Moon />}
      </button>
      {work.loadError && work.loadError !== signIn && (
        <div className="loadIssue" role="alert">
          {work.loadError} ·{" "}
          {t("Check access in Mist Connectors.", "Revisa el acceso en Conectores de Mist.")}
        </div>
      )}
      {open && (
        <Drawer title={t("Data sources", "Fuentes de datos")} close={() => setOpen(false)}>
          <div className="line">
            <Database />
            {work.demo
              ? t("Demo · session only", "Demo · solo esta sesión")
              : t("Shared Mist database", "Base de datos compartida")}
          </div>
          {work.loadError && <p role="status">{work.loadError}</p>}
          <p>
            {t(
              "Connect accounts in Mist Connectors or request access to restricted files.",
              "Conecta tus cuentas en Conectores de Mist o solicita acceso a los archivos restringidos.",
            )}
          </p>
          {children}
          {work.demo && work.reset && (
            <button
              className="btn"
              onClick={() => {
                work.reset();
                setOpen(false);
              }}
            >
              <RotateCcw />
              {t("Reset demo", "Reiniciar demo")}
            </button>
          )}
        </Drawer>
      )}
    </div>
  );
}
function Drawer({ title, close, children }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left)
          close();
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <button type="button" className="icon" title={t("Close", "Cerrar")} onClick={close}>
          <X />
        </button>
      </div>
      <div className="stack">{children}</div>
    </dialog>
  );
}

const base = `
.app{--bg:#f5f6f8;--paper:#fff;--ink:#19212e;--soft:#647084;--rule:#e0e4ea;--wash:#edf0f5;--accent:#315ad9;--good:#0b8065;--alert:#b74033;--shadow:0 2px 4px #1b253609,0 1px 1px #1b253605;background:var(--bg);color:var(--ink);min-height:100vh;font:550 14px/1.5 Manrope,system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.dark .app{--bg:#0f1115;--paper:#191c23;--ink:#f3f5fa;--soft:#a3aebe;--rule:#303641;--wash:#232731;--accent:#93acff;--good:#52dabc;--alert:#ff9889;--shadow:0 2px 5px #0002}
.app *{min-width:0}.app :is(button,input,select,textarea){touch-action:manipulation}
.wrap{width:min(100% - clamp(32px,7vw,116px),1344px);margin:auto}
header{background:var(--paper);border-bottom:1px solid var(--rule)}
header>.wrap{min-height:68px}
main{padding:32px 0 48px}
.line,.row,.btn,.icon,.quiet,.primary,.brand{display:flex;align-items:center;gap:9px}
.row{justify-content:space-between;gap:12px;flex-wrap:wrap}
.stack{display:grid;gap:18px;align-content:start}
.brand{font-size:22px;font-weight:850;letter-spacing:-1px;line-height:1.1}
h1,h2,h3,strong,b{font-weight:800}
h1{font-size:clamp(26px,2.4vw,34px);line-height:1.25;letter-spacing:-.045em}
h2{font-size:19px;line-height:1.35;letter-spacing:-.035em}
h3{font-size:15px;letter-spacing:-.015em}
small,.stamp,.meta{font-size:12px;color:var(--soft);font-weight:600}
p{color:var(--soft);line-height:1.65}
svg{flex-shrink:0}
.lucide{width:17px;height:17px;stroke-width:1.8}
button{cursor:pointer;text-align:inherit;transition:background .15s,border-color .15s,color .15s,box-shadow .15s}
button:disabled{opacity:.58;cursor:wait}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.btn,.primary,.quiet,.icon{font-size:13px;font-weight:700;justify-content:center;border-radius:8px;min-height:38px;padding:0 14px}
.btn,.icon,input,select,textarea{border:1px solid var(--rule);background:var(--paper);color:var(--ink)}
.btn:hover,.icon:hover,.quiet:hover{background:var(--wash);color:var(--ink)}
.quiet{color:var(--soft);padding:0 8px}
.icon{padding:0;width:38px;flex-shrink:0}
.primary{background:var(--ink);color:var(--paper);min-height:42px;padding:0 17px}
.primary:hover{opacity:.86}
.dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex:none}
.loadIssue{max-width:300px;font-weight:550}.tools:has(.loadIssue){flex-wrap:wrap;padding-block:8px}.status .lucide{width:14px;height:14px}.stamp{margin-right:8px}
.panel{background:var(--paper);border:1px solid var(--rule);border-radius:12px;box-shadow:var(--shadow)}
.pad{padding:22px}
.divider{border-top:1px solid var(--rule);padding-block:15px}
a{color:var(--accent);text-decoration:none;font-weight:700}
a:hover{text-decoration:underline}
a svg{vertical-align:middle}
input,select,textarea{border-radius:8px;padding:9px 11px;font-weight:550;max-width:100%;min-height:39px}
input::placeholder{color:var(--soft)}
select{cursor:pointer}
label{display:grid;gap:6px;font-size:13px;font-weight:700}
dialog{background:var(--paper);color:var(--ink);padding:26px;margin:0 0 0 auto;width:min(470px,100%);max-width:100%;height:100dvh;max-height:100dvh;box-shadow:-6px 0 40px #0002;overscroll-behavior:contain}
dialog>.row{flex-wrap:nowrap;margin-bottom:24px}
dialog::backdrop{background:#0c15254f;backdrop-filter:blur(3px)}
body:has(dialog[open]){overflow:hidden}
[role=alert]{color:var(--alert);font-size:13px}
@media(max-width:850px){.stamp{display:none}.wrap{width:calc(100% - 32px)}.tools{gap:5px}.btn,.icon,.quiet,.primary,input,select{min-height:44px}input,textarea{font-size:16px}.icon{width:44px}.pad,dialog{padding:18px}main{padding-top:22px}}
@media(max-width:540px){header>.wrap{min-height:64px;gap:4px}.brand{font-size:20px}.tools .icon{border:none}.tools{gap:0}.status{padding:0 4px;font-size:12px;gap:5px}.tools .quiet>svg{display:none}}
`;
type Item = {
  source: string;
  title: string;
  detail?: string;
  url?: string;
  date?: string | number;
  amount?: number;
  account?: string;
};
type Source = { name: string; run: () => Promise<Item[]> };
function useFeed(sources: Source[], dependencies: unknown[]) {
  const [feed, setFeed] = useState({ items: [] as Item[], errors: [] as string[], pending: false });
  useEffect(() => {
    let current = true;
    setFeed({ items: [], errors: [], pending: sources.length > 0 });
    // Publish fast responses immediately while preserving the declared source order.
    const batches: Item[][] = [];
    const failures: string[] = [];
    let remaining = sources.length;
    sources.forEach(async (s, i) => {
      try {
        batches[i] = await s.run();
      } catch (error) {
        failures[i] = s.name + " · " + problem(error);
      }
      remaining--;
      if (current)
        setFeed({
          items: batches.flat(),
          errors: failures.filter(Boolean),
          pending: remaining > 0,
        });
    });
    return () => {
      current = false;
    };
  }, dependencies);
  return feed;
}
function Access({ errors }: { errors: string[] }) {
  return errors.length > 0 ? (
    <div role="alert">
      {errors.map((error) => (
        <div key={error}>{error}</div>
      ))}
      {t(
        "Connect in Mist Connectors or request access.",
        "Conecta en Conectores de Mist o solicita acceso.",
      )}
    </div>
  ) : null;
}
function knowledge(query: string): Source {
  const name = t("Company Brain", "Cerebro de la Empresa");
  return {
    name,
    async run() {
      const data = await window.mist.kb.search(query);
      if (data.error) throw new Error(data.error);
      return data.sources.map((s) => ({
        source: name + " · v" + s.version + " · §" + (s.chunk + 1),
        title: s.title,
        detail: s.text,
        url: s.source_url,
      }));
    },
  };
}
function mail(directory: Directory, query: string): Source[] {
  const sources: Source[] = [];
  if (directory.gmail?.connected)
    sources.push({
      name: "Gmail",
      async run() {
        const data = await window.mist.connectors.query("gmail", "search", {
          q: query,
          maxResults: 4,
        });
        return Promise.all(
          (data.messages ?? []).map(async ({ id }) => {
            const { message } = await window.mist.connectors.query("gmail", "get_message", {
              id,
              format: "metadata",
            });
            const field = (key: string) =>
              message.payload?.headers?.find((h) => h.name.toLowerCase() === key)?.value;
            return {
              source: "Gmail",
              title: field("subject") || t("No subject", "Sin asunto"),
              detail: field("from"),
              date: Number(message.internalDate),
              url: "https://mail.google.com/mail/u/0/#all/" + encodeURIComponent(id),
            };
          }),
        );
      },
    });
  if (directory.outlook?.connected)
    sources.push({
      name: "Outlook",
      async run() {
        const data = await window.mist.connectors.query("outlook", "search_messages", {
          search: query,
          top: 6,
        });
        return data.messages.map((m) => ({
          source: "Outlook",
          title: m.subject || t("No subject", "Sin asunto"),
          detail: m.from?.emailAddress?.address,
          date: m.receivedDateTime,
          url: m.webLink,
        }));
      },
    });
  return sources;
}
const stages = [
  t("Discovery", "Exploración"),
  t("Qualified", "Calificado"),
  t("Proposal", "Propuesta"),
  t("Negotiation", "Negociación"),
  t("Won", "Ganado"),
  t("Lost", "Perdido"),
];
const colors = ["#7890ad", "#4885ee", "#9365dc", "#e8a244", "#14ae86", "#d96560"];
const weights = [0.15, 0.35, 0.6, 0.85, 1, 0];
const people = ["Emma Li", "Sam Ortiz", "Ari Park", "Tom Cole"];
const money = (n: number) =>
  n.toLocaleString(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compact = (n: number) => (n >= 1000000 ? "$" + (n / 1000000).toFixed(1) + "M" : money(n));
type Deal = {
  company: string;
  person: string;
  value: number;
  stage: number;
  furthest: number;
  owner: string;
  next: string;
  due: string;
  fit: number;
  notes?: string[];
};
const seed: [string, string, number, number, number, string, number][] = [
  ["Meridian", "Maya Chen", 42000, 0, 82, t("Send introduction", "Enviar introducción"), 0],
  ["Forma Labs", "David Ross", 28500, 0, 69, t("Scope discovery", "Definir alcance"), 1],
  ["Bloom Studio", "Inés Luna", 17200, 0, 54, t("Confirm team size", "Confirmar equipo"), 3],
  ["Orbit Finance", "Ethan Park", 84000, 1, 91, t("Product walkthrough", "Demo de producto"), 0],
  ["Archway", "Clara Vega", 36000, 1, 77, t("Review integration", "Revisar integración"), 2],
  ["Lucent", "Noah Klein", 52000, 1, 73, t("Map stakeholders", "Identificar responsables"), 4],
  ["Stackline", "Mateo Cruz", 64500, 2, 88, t("Review pricing", "Revisar precios"), 1],
  ["Canopy Health", "April Dean", 48000, 2, 84, t("Send revised scope", "Enviar alcance"), 2],
  ["Fieldwork", "Sofía Gómez", 22600, 2, 70, t("Discuss timeline", "Revisar plazos"), 5],
  ["Helio Energy", "James Holt", 96000, 3, 96, t("Final sign-off", "Firma final"), 0],
  ["Northstar", "Ivy Wang", 74500, 3, 93, t("Legal review", "Revisión legal"), 1],
  ["Layers", "Leon Wu", 33000, 3, 89, t("Confirm terms", "Confirmar términos"), 3],
  ["Vale", "Kai Ho", 35000, 4, 95, "", 0],
  ["Nori", "Ben Knight", 25000, 4, 92, "", 0],
  ["Easton", "Kelly Ford", 54000, 5, 52, "", 0],
  ["Sable", "Emil Martin", 31500, 5, 48, "", 0],
];
const examples: Entry<Deal>[] = seed.map(([company, person, value, stage, fit, next, n], i) => ({
  id: String(i),
  version: 1,
  data: {
    company,
    person,
    value,
    stage,
    fit,
    next,
    due: shifted(n),
    furthest: stage === 5 ? i % 3 : stage,
    owner: people[i % 4],
    notes: [
      t("Meeting · ", "Reunión · ") +
        person +
        t(" reviewed the rollout plan.", " revisó el plan de implementación."),
      t("Email · ", "Correo · ") +
        company +
        t(" requested a cost breakdown.", " solicitó costos detallados."),
    ],
  },
}));
const palette = [
  "#4767e9",
  "#e66b46",
  "#ce608c",
  "#4d68d2",
  "#1a9d8b",
  "#8362d8",
  "#4969bf",
  "#21997a",
  "#d17b48",
  "#ec9040",
  "#5272bd",
  "#885bc1",
];
function Mark({ deal }: { deal: Deal }) {
  const idx = seed.findIndex((item) => item[0] === deal.company);
  const i = idx < 0 ? deal.company.charCodeAt(0) % 12 : idx;
  return (
    <svg width="37" height="37" viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="11" fill={palette[i % 12]} />
      <g fill="white">
        {
          [
            <path d="M6 27 14 12h6l-8 15zm10 0 8-15h5l5 15h-6l-2-7-4 7z" />,
            <path d="M10 30V10h21l-5 6H16v3h9l-5 6h-4v5z" />,
            <g>
              {[0, 60, 120].map((n) => (
                <ellipse
                  key={n}
                  cx="20"
                  cy="20"
                  rx="5"
                  ry="14"
                  transform={"rotate(" + n + " 20 20)"}
                />
              ))}
            </g>,
            <g transform="rotate(-38 20 20)">
              <circle cx="20" cy="20" r="9" />
              <ellipse cx="20" cy="20" rx="16" ry="4" fill="none" stroke="white" strokeWidth="2" />
            </g>,
            <path d="M9 30V20a11 11 0 1 1 22 0v10h-6V20a5 5 0 1 0-10 0v10z" />,
            <path d="m20 5 3 11 12 4-12 4-3 11-3-11-12-4 12-4z" />,
            <path d="m8 14 12-6 12 6-12 6zm0 6 4-2 8 4 8-4 4 2-12 6zm0 6 4-2 8 4 8-4 4 2-12 6z" />,
            <path d="M19 30Q5 29 7 13q15 1 12 17m2-3Q17 7 33 9q1 16-12 18" />,
            <path d="M8 11h25v5H8zm0 7h19v5H8zm0 7h12v5H8z" />,
            <g>
              {Array.from({ length: 12 }, (_, j) => (
                <rect
                  key={j}
                  x="18.6"
                  y="6"
                  width="2.8"
                  height="9"
                  transform={"rotate(" + 30 * j + " 20 20)"}
                />
              ))}
            </g>,
            <path d="m20 5 4 11 11 4-11 4-4 11-4-11-11-4 11-4z" />,
            <path d="m9 23 11 6 11-6v5l-11 6-11-6zm0-7 11 6 11-6v5l-11 6-11-6zm0-7 11 6 11-6v5l-11 6-11-6z" />,
          ][i % 12]
        }
      </g>
    </svg>
  );
}
function leadScore(d: Deal) {
  const progress = [3, 10, 16, 20, 20, 0][d.stage];
  return Math.round(d.fit * 0.7) + progress + (d.person ? 5 : 0) + (d.due && d.next ? 5 : 0);
}
function Score({ score }) {
  return (
    <span
      className="line score"
      title={t(
        "Lead score · fit 70, stage 20, contact and dated task 10",
        "Puntuación · afinidad 70, etapa 20, contacto y tarea con fecha 10",
      )}
    >
      <span
        style={{ color: score >= 80 ? "var(--good)" : score >= 65 ? "#d89128" : "var(--soft)" }}
      >
        {[0, 1, 2, 3].map((i) => (
          <i key={i} style={{ height: 5 + i * 3, opacity: score > i * 25 ? 1 : 0.22 }} />
        ))}
      </span>
      {score}
    </span>
  );
}
function salesSources(dir: Directory, sheet: string, deal?: Deal) {
  const q = deal?.company || "";
  const sources = mail(dir, q ? '"' + q.replace(/"/g, "") + '"' : "proposal");
  if (dir.google_calendar?.connected)
    sources.push({
      name: "Calendar",
      async run() {
        const data = await window.mist.connectors.query("google_calendar", "list_events", {
          q,
          maxResults: 8,
        });
        return data.items.map((e) => ({
          source: "Calendar",
          title: e.summary || t("Meeting", "Reunión"),
          date: e.start?.dateTime || e.start?.date,
          url: e.htmlLink,
        }));
      },
    });
  if (dir.outlook?.connected)
    sources.push({
      name: "Outlook Calendar",
      async run() {
        const data = await window.mist.connectors.query("outlook", "list_events", { top: 30 });
        return data.events
          .filter((e) => !q || e.subject?.toLowerCase().includes(q.toLowerCase()))
          .map((e) => ({
            source: "Outlook Calendar",
            title: e.subject,
            date: e.start?.dateTime,
            url: e.webLink,
          }));
      },
    });
  if (deal) sources.push(knowledge(q));
  else if (dir.zoho?.connected)
    sources.push({
      name: "Zoho",
      async run() {
        const response = await window.mist.connectors.query("zoho", "records", {
          module: "Deals",
          fields: ["Deal_Name", "Account_Name", "Amount", "Stage", "Closing_Date"],
        });
        return (response.data ?? []).map((d) => ({
          source: "Zoho",
          title: d.Deal_Name,
          account: d.Account_Name?.name || d.Deal_Name,
          amount: Number(d.Amount) || 0,
          detail: d.Stage,
          date: d.Closing_Date,
        }));
      },
    });
  if (sheet)
    sources.push({
      name: "Google Sheets",
      async run() {
        const response = await window.mist.connectors.query("google_sheets", "read_range", {
          spreadsheetId: sheet,
          range: "A1:E501",
        });
        if (
          !["Source", "Company", "Subject", "Date", "Amount"].every((key) =>
            response.headers.includes(key),
          )
        )
          throw new Error(t("Check the five column names.", "Revisa las cinco columnas."));
        return response.rows
          .filter(
            (r) =>
              ["WhatsApp", "HubSpot"].includes(r.Source) &&
              (!q || String(r.Company).toLowerCase() === q.toLowerCase()),
          )
          .map((r) => ({
            source: r.Source + " · Sheets",
            title: String(r.Subject || r.Company),
            date: r.Date,
            account: String(r.Company),
            amount: Number(r.Amount) || 0,
          }));
      },
    });
  return sources;
}
const sampleFeed: Item[] = [
  { source: "Calendar", title: "Orbit Finance · Product walkthrough", date: day() },
  { source: "WhatsApp · Sheets", title: "Helio Energy · Final terms confirmed", date: day() },
  {
    source: "HubSpot · Sheets",
    title: "Onda · Platform rollout",
    account: "Onda",
    amount: 72000,
    date: shifted(15),
  },
  {
    source: "Zoho",
    title: "Caldera · North region",
    account: "Caldera",
    amount: 41000,
    date: shifted(8),
  },
];
function Log({ items, add }: { items: Item[]; add?: (item: Item) => void }) {
  return (
    <div>
      {items.map((item, i) => (
        <div key={i} className="divider">
          <div className="row meta">
            <span className="line">
              {item.source.includes("Calendar") ? <CalendarDays /> : <Mail />}
              {item.source}
            </span>
            {dateText(item.date)}
          </div>
          <div style={{ marginTop: 6 }}>
            <Link url={item.url}>{item.title}</Link>
          </div>
          {item.detail && <p>{item.detail}</p>}
          {item.account && add && (
            <button className="quiet" onClick={() => add(item)}>
              <Plus />
              {t("Add to pipeline", "Agregar al tablero")} · {money(item.amount || 0)}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
function DealActivity({ dir, sheet, deal, demo }) {
  const feed = useFeed(demo ? [] : salesSources(dir, sheet, deal), [
    dir,
    sheet,
    deal.company,
    demo,
  ]);
  return (
    <>
      <h2>{t("Activity", "Actividad")}</h2>
      {feed.pending && <p>{t("Checking sources…", "Consultando fuentes…")}</p>}
      <Access errors={feed.errors} />
      <Log items={feed.items} />
      {deal.notes?.map((note, i) => (
        <div className="divider" key={i}>
          {note}
        </div>
      ))}
      {!feed.pending && !deal.notes?.length && !feed.items.length && (
        <p>{t("No matching activity.", "Sin actividad relacionada.")}</p>
      )}
    </>
  );
}
function Summary({ deals, analyze }) {
  const open = deals.filter((d) => d.stage < 4);
  const sum = open.reduce((n, d) => n + d.value, 0);
  const forecast = open.reduce((n, d) => n + d.value * weights[d.stage], 0);
  const won = deals.filter((d) => d.stage === 4).length;
  const closed = deals.length - open.length;
  const rate = closed ? Math.round((100 * won) / closed) : 0;
  const due = open.filter((d) => d.due && d.due <= day()).length;
  return (
    <section className="panel metrics">
      <div>
        <span>{t("Open pipeline", "Cartera activa")}</span>
        <b>{compact(sum)}</b>
        <div className="ribbon">
          {colors.slice(0, 4).map((color, i) => (
            <i
              key={i}
              style={{
                background: color,
                flex: open.filter((d) => d.stage === i).reduce((n, d) => n + d.value, 0),
              }}
            />
          ))}
        </div>
      </div>
      <div title={t("Value × probability by stage", "Valor × probabilidad por etapa")}>
        <span>{t("Weighted pipeline", "Valor ponderado")}</span>
        <b>{compact(forecast)}</b>
        <small>
          {sum ? Math.round((100 * forecast) / sum) : 0}% {t("of open value", "de cartera activa")}
        </small>
      </div>
      <div>
        <span>{t("Win rate", "Tasa de éxito")}</span>
        <div className="line">
          <b>{closed ? rate + "%" : "—"}</b>
          <i
            className="ring"
            style={{ background: "conic-gradient(var(--good) " + rate + "%,var(--wash) 0)" }}
          />
        </div>
        <small>
          {won} {t("of", "de")} {closed} {t("closed deals", "cierres")}
        </small>
      </div>
      <div>
        <span>{t("Follow-ups due", "Pendientes")}</span>
        <b>{due}</b>
        <small>{t("Today or overdue", "Para hoy o vencidos")}</small>
      </div>
      <button className="quiet" onClick={analyze}>
        <ChartNoAxesCombined />
        {t("Stage conversion", "Conversión")}
        <ChevronRight />
      </button>
    </section>
  );
}
function Conversion({ deals }) {
  const reached = stages.slice(0, 5).map((_, i) => deals.filter((d) => d.furthest >= i).length);
  return (
    <>
      <p>
        {t(
          "Share of deals that reached the next stage. Returning to a previous stage keeps the high-water mark.",
          "Proporción que alcanzó la etapa siguiente. Se conserva el máximo alcanzado.",
        )}
      </p>
      {reached.slice(0, 4).map((n, i) => {
        const rate = n ? Math.round((100 * reached[i + 1]) / n) : 0;
        return (
          <div key={i}>
            <div className="row">
              <b>
                {stages[i]} → {stages[i + 1]}
              </b>
              {n ? rate + "%" : "—"}
            </div>
            <div className="bar">
              <div style={{ width: rate + "%", background: colors[i + 1] }} />
            </div>
            <small>
              {reached[i + 1]} / {n}
            </small>
          </div>
        );
      })}
      <h3>{t("Forecast weights", "Ponderaciones")}</h3>
      {stages.slice(0, 4).map((s, i) => (
        <div className="row" key={s}>
          {s}
          <b>{Math.round(weights[i] * 100)}%</b>
        </div>
      ))}
    </>
  );
}
export default function Sales() {
  const work = useWorkspace("deals", examples);
  const [view, setView] = useState("board");
  const [dialog, setDialog] = useState("");
  const [active, setActive] = useState<Entry<Deal>>();
  const [suggestion, setSuggestion] = useState<Item>();
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState(0);
  const [owner, setOwner] = useState("");
  const [sort, setSort] = useState<{ key: keyof Deal; dir: number }>({ key: "value", dir: -1 });
  const [sheet, setSheet] = useState("");
  const [prefError, setPrefError] = useState("");
  const [prefSaved, setPrefSaved] = useState(false);
  useEffect(() => {
    window.mist.storage
      .get("sales-sheet")
      .then((r) => setSheet(r?.value || ""))
      .catch((e) => setPrefError(problem(e)));
  }, []);
  const feed = useFeed(salesSources(work.directory, sheet), [work.directory, sheet]);
  const filtered = work.rows.filter(
    ({ data: d }) =>
      (!owner || d.owner === owner) &&
      [d.company, d.person, d.next].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const columns: [keyof Deal, string][] = [
    ["company", t("Company", "Empresa")],
    ["person", t("Contact", "Contacto")],
    ["value", t("Value", "Valor")],
    ["fit", t("Score", "Puntos")],
    ["stage", t("Stage", "Etapa")],
    ["owner", t("Owner", "Responsable")],
    ["due", t("Due", "Fecha")],
    ["next", t("Next step", "Siguiente paso")],
  ];
  function open(row?: Entry<Deal>, item?: Item) {
    setActive(row);
    setSuggestion(item);
    setDialog("deal");
  }
  async function move(row: Entry<Deal>, i: number) {
    const d = row.data;
    if (
      i !== d.stage &&
      (await work.save(
        { ...d, stage: i, furthest: i === 5 ? d.furthest : Math.max(i, d.furthest) },
        row,
      ))
    )
      setStage(i);
  }
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) || "").trim();
    const index = Number(text("stage"));
    const notes = active?.data.notes || [];
    const data: Deal = {
      company: text("company"),
      person: text("person"),
      stage: index,
      furthest: Math.max(active?.data.furthest || 0, index === 5 ? 0 : index),
      value: Number(text("value")),
      owner: text("owner"),
      next: text("next"),
      due: text("due"),
      fit: Number(text("fit")),
      notes: text("note") ? [day() + " · " + text("note"), ...notes] : notes,
    };
    if (await work.save(data, active)) {
      setDialog("");
      setQuery("");
      setOwner("");
      if (index < 4) setStage(index);
      else setView("table");
    }
  }
  const current = active?.data;
  const owners = Array.from(
    new Set([
      ...work.rows.map((r) => r.data.owner),
      window.mist.context.userDisplayName || t("Me", "Yo"),
    ]),
  );
  return (
    <div className="app sales">
      <style>{base + css}</style>
      <header>
        <div className="wrap row">
          <div className="brand">
            <svg width="31" height="31" viewBox="0 0 32 32">
              <rect width="32" height="32" rx="9" fill="#4569eb" />
              <path d="m5 21 8-13h6l-8 13zm8 3 8-13h6l-8 13z" fill="white" />
            </svg>
            Relay<span className="product">CRM</span>
          </div>
          <Toolbar work={work}>
            {["gmail", "outlook", "google_calendar", "zoho", "google_sheets"].map((k, i) => (
              <div className="row" key={k}>
                {["Gmail", "Outlook", "Google Calendar", "Zoho", "Google Sheets"][i]}
                <small>
                  {work.directory[k]?.connected
                    ? t("Connected", "Conectado")
                    : t("Offline", "Sin conexión")}
                </small>
              </div>
            ))}
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const value = String(new FormData(e.currentTarget).get("sheet")).trim();
                try {
                  await window.mist.storage.set("sales-sheet", value);
                  setSheet(value);
                  setPrefError("");
                  setPrefSaved(true);
                } catch (error) {
                  setPrefError(problem(error));
                }
              }}
            >
              <label>
                HubSpot / WhatsApp · Google Sheets
                <input
                  onChange={() => setPrefSaved(false)}
                  name="sheet"
                  defaultValue={sheet}
                  placeholder={t("Spreadsheet ID or URL", "ID o URL de la hoja")}
                />
              </label>
              <p>
                {t(
                  "First tab, columns A–E. Use HubSpot or WhatsApp in Source.",
                  "Primera pestaña, columnas A–E. Usa HubSpot o WhatsApp en Source.",
                )}{" "}
                <b>Source, Company, Subject, Date, Amount</b> (USD)
              </p>
              {prefError ? (
                <p role="alert">{prefError}</p>
              ) : (
                prefSaved && <p role="status">{t("Source saved", "Fuente guardada")}</p>
              )}
              <button className="btn">{t("Save private source", "Guardar fuente privada")}</button>
            </form>
          </Toolbar>
        </div>
      </header>
      <main className="wrap stack">
        <div className="row">
          <h1>{t("Sales pipeline", "Ventas")}</h1>
          <button className="primary" disabled={work.busy} onClick={() => open()}>
            <Plus />
            {t("Add deal", "Agregar")}
          </button>
        </div>
        <Summary deals={filtered.map((r) => r.data)} analyze={() => setDialog("analytics")} />
        <div className="row filters">
          <div className="line">
            <div className="switch line">
              {["board", "table"].map((v, i) => (
                <button
                  className="quiet"
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                >
                  {i ? <Table2 /> : <Columns3 />}
                  {i ? t("Table", "Tabla") : t("Board", "Tablero")}
                </button>
              ))}
            </div>
            <button className="quiet" onClick={() => setDialog("feed")}>
              <Inbox />
              {t("Inbox", "Bandeja")}
              {feed.errors.length > 0 && (
                <i className="dot" style={{ background: "var(--alert)" }} />
              )}
            </button>
          </div>
          <div className="line">
            <label className="line find">
              <Search />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Search deals", "Buscar")}
              />
            </label>
            <select
              aria-label={t("Owner", "Responsable")}
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            >
              <option value="">{t("All owners", "Todos")}</option>
              {owners.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
        {work.saveError && !dialog && <p role="alert">{work.saveError}</p>}
        {view === "board" ? (
          <>
            <select
              className="mobileStage"
              aria-label={t("Board stage", "Etapa del tablero")}
              value={stage}
              onChange={(e) => setStage(Number(e.target.value))}
            >
              {stages.slice(0, 4).map((s, i) => (
                <option value={i} key={s}>
                  {s} · {filtered.filter((r) => r.data.stage === i).length}
                </option>
              ))}
            </select>
            <div className="board">
              {stages.slice(0, 4).map((s, i) => {
                const cards = filtered.filter((r) => r.data.stage === i);
                return (
                  <section
                    key={s}
                    className={stage === i ? "lane chosen" : "lane"}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const r = filtered.find((r) => r.id === e.dataTransfer.getData("text/plain"));
                      if (r) move(r, i);
                    }}
                  >
                    <div className="row lanehead">
                      <div className="line">
                        <i className="dot" style={{ background: colors[i] }} />
                        <b>{s}</b>
                        <small>{cards.length}</small>
                      </div>
                      <span>{compact(cards.reduce((n, r) => n + r.data.value, 0))}</span>
                    </div>
                    {cards.map((r) => {
                      const d = r.data;
                      return (
                        <button
                          className="panel deal"
                          key={r.id}
                          disabled={work.busy}
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData("text/plain", r.id)}
                          onClick={() => open(r)}
                        >
                          <span className="line">
                            <Mark deal={d} />
                            <span>
                              <b>{d.company}</b>
                              <small>{d.person}</small>
                            </span>
                            <span
                              className="avatar"
                              style={{ background: palette[owners.indexOf(d.owner) % 12] + "25" }}
                              title={d.owner}
                            >
                              {d.owner
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((x) => x[0])}
                            </span>
                          </span>
                          <span className="row value">
                            {money(d.value)}
                            <Score score={leadScore(d)} />
                          </span>
                          <span className="row meta">
                            <span>{d.next || t("No next step", "Sin seguimiento")}</span>
                            <span
                              className="line"
                              style={{
                                color: d.due && d.due <= day() ? "var(--accent)" : undefined,
                              }}
                            >
                              <Clock3 />
                              {d.due === day() ? t("Today", "Hoy") : dateText(d.due)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                    {!cards.length && (
                      <p className="pad">{t("No open deals", "Sin oportunidades")}</p>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        ) : (
          <div className="panel scroll">
            <table>
              <thead>
                <tr>
                  {columns.map(([key, name]) => (
                    <th
                      key={key}
                      aria-sort={
                        sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"
                      }
                    >
                      <button
                        className="line"
                        onClick={() => setSort({ key, dir: sort.key === key ? -sort.dir : 1 })}
                      >
                        {name}
                        <ArrowDownUp />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered
                  .toSorted(
                    ({ data: a }, { data: b }) =>
                      sort.dir *
                      (sort.key === "fit"
                        ? leadScore(a) - leadScore(b)
                        : typeof a[sort.key] === "number"
                          ? Number(a[sort.key]) - Number(b[sort.key])
                          : String(a[sort.key]).localeCompare(String(b[sort.key]), locale, {
                              numeric: true,
                            })),
                  )
                  .map((r) => (
                    <tr key={r.id}>
                      {columns.map(([k]) => (
                        <td key={k}>
                          {k === "company" ? (
                            <button disabled={work.busy} onClick={() => open(r)}>
                              <b>{r.data.company}</b>
                            </button>
                          ) : k === "stage" ? (
                            <select
                              aria-label={r.data.company}
                              disabled={work.busy}
                              value={r.data.stage}
                              onChange={(e) => move(r, Number(e.target.value))}
                            >
                              {stages.map((s, i) => (
                                <option key={s} value={i}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : k === "value" ? (
                            money(r.data.value)
                          ) : k === "fit" ? (
                            <Score score={leadScore(r.data)} />
                          ) : k === "due" ? (
                            dateText(r.data.due)
                          ) : (
                            r.data[k]
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
            {!filtered.length && <p className="pad">{t("No matches", "Sin resultados")}</p>}
          </div>
        )}
      </main>
      {dialog === "analytics" && (
        <Drawer title={t("Stage conversion", "Conversión")} close={() => setDialog("")}>
          <Conversion deals={filtered.map((r) => r.data)} />
        </Drawer>
      )}
      {dialog === "feed" && (
        <Drawer title={t("Sales inbox", "Bandeja de ventas")} close={() => setDialog("")}>
          <Access errors={feed.errors} />
          {work.demo && !feed.items.length && (
            <small>{t("Demo activity", "Actividad de ejemplo")}</small>
          )}
          {feed.pending ? (
            <p>{t("Refreshing…", "Actualizando…")}</p>
          ) : (
            <>
              {!feed.items.length && (
                <p>
                  {t(
                    "Connect your email, calendar, Zoho or a HubSpot / WhatsApp sheet in Data sources.",
                    "Conecta correo, calendario, Zoho o una hoja de HubSpot / WhatsApp en Fuentes de datos.",
                  )}
                </p>
              )}
              <Log
                items={work.demo && !feed.items.length ? sampleFeed : feed.items}
                add={(item) => open(undefined, item)}
              />
            </>
          )}
        </Drawer>
      )}
      {dialog === "deal" && (
        <Drawer
          title={current?.company || t("Add deal", "Nueva oportunidad")}
          close={() => setDialog("")}
        >
          <form className="stack" onSubmit={submit}>
            <label>
              {columns[0][1]}
              <input
                required
                pattern=".*\S.*"
                name="company"
                defaultValue={current?.company || suggestion?.account}
                maxLength={80}
              />
            </label>
            <label>
              {columns[1][1]}
              <input name="person" defaultValue={current?.person} maxLength={80} />
            </label>
            <div className="pair">
              <label>
                USD
                <input
                  type="number"
                  min="0"
                  max="999999999"
                  required
                  name="value"
                  defaultValue={current?.value ?? suggestion?.amount}
                />
              </label>
              <label>
                {t("Customer fit", "Afinidad")} · 0–100
                <input
                  type="number"
                  name="fit"
                  min="0"
                  max="100"
                  required
                  defaultValue={current?.fit ?? 50}
                />
              </label>
            </div>
            <div className="pair">
              <label>
                {columns[4][1]}
                <select name="stage" defaultValue={current?.stage ?? stage}>
                  {stages.map((s, i) => (
                    <option key={s} value={i}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {columns[5][1]}
                <input
                  name="owner"
                  list="owners"
                  maxLength={60}
                  required
                  pattern=".*\S.*"
                  defaultValue={
                    current?.owner || window.mist.context.userDisplayName || t("Me", "Yo")
                  }
                />
                <datalist id="owners">
                  {owners.map((o) => (
                    <option value={o} key={o} />
                  ))}
                </datalist>
              </label>
            </div>
            <label>
              {columns[7][1]}
              <input name="next" defaultValue={current?.next} maxLength={160} />
            </label>
            <label>
              {t("Reminder date", "Recordatorio")}
              <input name="due" type="date" defaultValue={current?.due ?? day()} />
            </label>
            {current && (
              <div className="row">
                <span>{t("Lead score", "Puntuación")}</span>
                <Score score={leadScore(current)} />
              </div>
            )}
            <label>
              {t("Log activity", "Registrar actividad")}
              <input
                name="note"
                maxLength={300}
                placeholder={t("Email or meeting notes", "Notas de correo o reunión")}
              />
            </label>
            {work.saveError && <p role="alert">{work.saveError}</p>}
            <button disabled={work.busy} className="primary">
              {work.demo
                ? t("Save in demo", "Guardar en demo")
                : t("Save to shared pipeline", "Guardar y compartir")}
            </button>
          </form>
          {current && (
            <DealActivity deal={current} sheet={sheet} dir={work.directory} demo={work.demo} />
          )}
        </Drawer>
      )}
    </div>
  );
}
const css = `
.product{font-size:12px;letter-spacing:.04em;color:var(--soft);padding-left:11px;border-left:1px solid var(--rule)}
.sales main{gap:22px}
.metrics{display:grid;grid-template-columns:1.2fr 1.25fr 1fr 1fr auto;align-items:center;padding:22px 8px}
.metrics>div{padding:0 clamp(15px,2.1vw,35px);display:grid;gap:3px;align-content:center;border-right:1px solid var(--rule);min-height:79px}
.metrics>div>span{color:var(--soft);font-size:13px;font-weight:650}
.metrics b{font-size:clamp(22px,2.1vw,30px);letter-spacing:-.045em}
.metrics button{color:var(--accent);margin:0 14px}
.ribbon{display:flex;gap:3px;height:7px;margin:5px 0;max-width:175px}
.ribbon i,.bar,.bar div{border-radius:4px}
.ring{width:28px;height:28px;border-radius:50%;mask:radial-gradient(transparent 46%,black 49%)}
.bar{margin:7px 0;background:var(--wash)}
.bar div{height:8px}
.switch{background:var(--rule);border-radius:10px;padding:3px;gap:0}
.switch button{padding-inline:14px;min-height:34px}
.switch [aria-pressed=true]{background:var(--paper);color:var(--ink);box-shadow:var(--shadow)}
.find{position:relative}
.find svg{position:absolute;left:11px;color:var(--soft)}
.find input{padding-left:37px;width:217px}
.filters select{font-size:13px;max-width:145px}
.board{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.lane{display:grid;align-content:start;gap:12px}
.lanehead{padding:0 3px 3px;font-weight:700}
.lanehead b{letter-spacing:-.01em;font-size:15px}
.lanehead .dot{width:10px;height:10px}
.lanehead small{background:var(--rule);padding:1px 7px;border-radius:5px}
.lanehead>span{color:var(--soft);font-size:13px}
.deal{display:grid;gap:12px;padding:16px;width:100%}
.deal:hover{border-color:var(--accent);box-shadow:0 4px 12px #172b4b0d}
.deal>.line{gap:12px}
.deal b{display:block;font-size:15px;letter-spacing:-.025em}
.avatar{display:grid;place-items:center;border-radius:50%;height:29px;width:29px;font-size:11px;font-weight:750;margin-left:auto;flex:none}
.value{font-weight:800;font-size:20px;letter-spacing:-.035em}
.score{font-size:13px;letter-spacing:0;gap:6px}
.score>span{display:flex;align-items:end;gap:2px}
.score i{width:3px;border-radius:2px;background:currentColor}
.deal .meta{padding-top:10px;border-top:1px solid var(--rule);gap:5px}
.deal .meta .line{gap:5px}
.meta .lucide,th .lucide{width:14px;height:14px}
.scroll{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch}
table{width:100%;font-size:13px;white-space:nowrap}
th,td{padding:7px 14px;text-align:left;border-bottom:1px solid var(--rule)}
th{color:var(--soft);padding-block:14px}
td select{padding:3px;min-height:32px}
td button{color:var(--accent)}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mobileStage{display:none}
@media(max-width:1100px){.metrics{grid-template-columns:repeat(4,1fr);padding-bottom:6px}.metrics button{grid-column:1/-1;margin-top:10px}.metrics>div:nth-child(4){border:0}.board{grid-template-columns:1fr 1fr}}
@media(max-width:740px){.metrics{grid-template-columns:1fr 1fr;padding:8px}.metrics>div{padding:10px 14px}.metrics>div:nth-child(even){border:0}.metrics>div:nth-child(n+3){border-top:1px solid var(--rule)}.metrics button{margin:0}.sales main{gap:17px}.filters>.line{width:100%;justify-content:space-between}.find,.find input{width:100%}.filters select{flex-shrink:0}.switch button{min-height:40px}.sales .product{display:none}.scroll button,.scroll select{min-height:44px}}
@media(max-width:620px){.board{grid-template-columns:1fr}.lane:not(.chosen){display:none}.mobileStage{display:block;width:100%}.lanehead{display:none}.deal{gap:10px;padding:15px}.metrics>div>span{font-size:12px}}
`;
