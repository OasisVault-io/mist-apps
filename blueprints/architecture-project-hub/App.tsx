import {
  ArrowUpRight,
  Check,
  ChevronRight,
  ClipboardList,
  Database,
  Eye,
  FileText,
  FolderOpen,
  GanttChart,
  MapPin,
  Moon,
  PenLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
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
function files(directory: Directory, query: string, driveId?: string): Source[] {
  return (["google_drive", "sharepoint"] as const)
    .filter((key) => directory[key]?.connected)
    .map((key) => {
      const name = key === "google_drive" ? "Google Drive" : "SharePoint / OneDrive";
      return {
        name,
        async run() {
          const data = await window.mist.connectors.query(key, "list_files", {
            query,
            pageSize: 10,
            top: 10,
            ...(key === "sharepoint" && driveId ? { driveId } : {}),
          });
          return data.files.map((f) => ({
            source: name,
            title: f.name,
            url: f.webViewLink || f.webUrl,
            date: f.modifiedTime || f.lastModifiedDateTime,
          }));
        },
      };
    });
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
type Project = {
  kind: "project";
  name: string;
  location: string;
  budget: number;
  actual: number;
  start: string;
  months: number;
  style: number;
  driveId?: string;
};
type RequestData = {
  kind: "RFI" | "CO";
  project: string;
  subject: string;
  due: string;
  amount: number;
  status: "pending" | "approved" | "declined";
  response: string;
};
type RecordData = Project | RequestData;
type ProjectRow = Entry<Project>;
const phases = [
  t("Concept", "Concepto"),
  t("Schematic design", "Anteproyecto"),
  t("Design development", "Desarrollo"),
  t("Construction docs", "Planos de obra"),
  t("Construction", "Obra"),
  t("Handover", "Entrega"),
];
const stops = [0, 12, 30, 47, 64, 94, 100];
const tones = ["#9e6246", "#648788", "#857a60", "#b37345", "#70858c", "#6f8863"];
const money = (n: number) =>
  n.toLocaleString(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
function monthStart(offset: number) {
  const now = new Date();
  return day(new Date(now.getFullYear(), now.getMonth() + offset, 1));
}
const portfolio: Project[] = [
  {
    kind: "project",
    name: "Casa Brisa",
    location: "Valle de Bravo, MX",
    budget: 1450000,
    actual: 896500,
    start: monthStart(-4),
    months: 8,
    style: 0,
  },
  {
    kind: "project",
    name: "Juniper Lodge",
    location: "Bend, OR",
    budget: 980000,
    actual: 311200,
    start: monthStart(-2),
    months: 9,
    style: 1,
  },
  {
    kind: "project",
    name: "Marina Residences",
    location: "San Diego, CA",
    budget: 3260000,
    actual: 2638000,
    start: monthStart(-8),
    months: 11,
    style: 2,
  },
];
const register: [number, RequestData["kind"], string, number, number][] = [
  [0, "RFI", t("Atrium glazing detail", "Detalle de vidrio del atrio"), 0, 1],
  [0, "CO", t("Travertine pool deck", "Terraza de travertino"), 18600, 4],
  [0, "RFI", t("West wall drainage", "Drenaje del muro oeste"), 0, 6],
  [0, "CO", t("Oak millwork package", "Carpintería de roble"), 12500, 9],
  [1, "CO", t("Extended roof canopy", "Ampliación de alero"), 8900, 7],
  [1, "RFI", t("Snow load allowance", "Carga de nieve"), 0, 12],
  [2, "RFI", t("Courtyard lighting", "Iluminación del patio"), 0, 2],
  [2, "CO", t("Acoustic lobby panels", "Paneles acústicos"), 14250, 5],
];
const examples: Entry<RecordData>[] = [
  ...portfolio.map((data, i) => ({ data, id: String(i), version: 1 })),
  ...register.map(([project, kind, subject, amount, n], i) => ({
    id: "r" + i,
    version: 1,
    data: {
      project: String(project),
      kind,
      subject,
      amount,
      status: "pending" as const,
      due: shifted(n),
      response: "",
    },
  })),
];
function schedule(project: Project) {
  const start = new Date(project.start + "T12:00");
  const finish = new Date(start);
  finish.setDate(1);
  finish.setMonth(start.getMonth() + project.months);
  finish.setDate(
    Math.min(start.getDate(), new Date(finish.getFullYear(), finish.getMonth() + 1, 0).getDate()),
  );
  const at = (pct: number) =>
    new Date(start.getTime() + ((finish.getTime() - start.getTime()) * pct) / 100);
  const progress = ((Date.now() - start.getTime()) / (finish.getTime() - start.getTime())) * 100;
  const phase =
    progress < 0
      ? t("Scheduled", "Programado")
      : progress >= 100
        ? t("Complete", "Completo")
        : phases[stops.findIndex((n) => n > progress) - 1];
  return { at, progress, phase };
}

// Three original elevations. The projects remain legible offline under the worker's CSP.
function Elevation({ variant, id }: { variant: number; id: string }) {
  const [sky, air, hills, trees, earth, wall, shade, glass, reflection] = [
    [
      "#d7b998",
      "#fae7c5",
      "#c69d7b",
      "#586252",
      "#c6936b",
      "#f9e4c6",
      "#b07450",
      "#393f40",
      "#8a8880",
    ],
    [
      "#9db8b7",
      "#e7ded0",
      "#8b9e97",
      "#304944",
      "#978369",
      "#c79567",
      "#644936",
      "#243233",
      "#92a6a3",
    ],
    [
      "#8baec6",
      "#f2e5d4",
      "#93a5a8",
      "#486a6a",
      "#c8b49b",
      "#f6ebda",
      "#b19c83",
      "#365363",
      "#8da8b3",
    ],
  ][variant];
  const panes = (x: number, y: number, width: number, height: number, n: number) => (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={"url(#glass" + id + ")"} />
      <path
        d={`M${x} ${y}h${width}v${height * 0.2}L${x} ${y + height * 0.6}Z`}
        fill="#151d20"
        opacity=".34"
      />
      {Array.from({ length: n + 1 }, (_, i) => (
        <rect key={i} x={x + (i * width) / n} y={y} width="2" height={height} fill={glass} />
      ))}
    </g>
  );
  const pine = (x, y, s) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={trees}>
      <path d="M0 0l-16 34 7-2-15 26 10-4-15 29 14-5-18 26h66L15 78l14 5-15-29 10 4L9 32l7 2Z" />
      <path d="M0 0v104h33L15 78l14 5-15-29 10 4L9 32l7 2Z" fill="#162823" opacity=".45" />
    </g>
  );
  return (
    <svg
      className="elevation"
      viewBox="0 0 460 160"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={"sky" + id} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={air} />
        </linearGradient>
        <linearGradient id={"glass" + id} x2="0" y2="1">
          <stop stopColor={glass} />
          <stop offset="1" stopColor={reflection} />
        </linearGradient>
        <pattern id={"slats" + id} width="4" height="20" patternUnits="userSpaceOnUse">
          <rect width="4" height="20" fill={shade} />
          <path d="M0 0v20" stroke={glass} />
        </pattern>
      </defs>
      <rect width="460" height="160" fill={"url(#sky" + id + ")"} />
      <circle cx={variant === 1 ? 326 : 92} cy="45" r="26" fill="#ffefd0" opacity=".94" />
      <path
        d="M0 58 25 62 59 48 107 76 158 65 205 83 300 68 391 39 426 56 460 44V160H0Z"
        fill={hills}
        opacity=".52"
      />
      <path d="M0 93 58 69 123 93 200 85 320 100 399 62 460 76V160H0Z" fill={hills} />
      <path d="M0 112Q68 84 160 105T375 98L460 82V160H0Z" fill={trees} opacity=".62" />
      <path d="M0 130 460 117V160H0Z" fill={earth} />
      {variant === 0 ? (
        <g>
          <path d="M78 66H235V28H360V130H78Z" fill={wall} />
          <path d="M360 28 394 47V131H360Z" fill={shade} />
          <path d="M235 28 221 43V66H235Z" fill={shade} />
          {panes(249, 39, 88, 34, 5)}
          <rect x="105" y="70" width="227" height="61" fill={shade} />
          {panes(124, 74, 187, 55, 9)}
          <path d="M103 73H333V101L103 83Z" fill="#281e19" opacity=".42" />
          <path d="M55 63H347V75H55Z" fill={wall} />
          <path d="M347 63 364 74H347Z" fill={shade} />
          <rect x="80" y="75" width="42" height="55" fill={"url(#slats" + id + ")"} />
          <path d="M74 129H392L430 138H50Z" fill={wall} />
          <path d="M103 138H328L401 160H146Z" fill="#75a8a9" />
          <path d="M120 143H292M193 151H347M161 155H219" stroke="#fcf5e0" opacity=".65" />
          {[36, 415, 429].map((x, i) => (
            <ellipse key={x} cx={x} cy={97 - i * 7} rx={9} ry={43 + i * 5} fill={trees} />
          ))}
        </g>
      ) : variant === 1 ? (
        <g>
          {[20, 48, 73, 91, 390, 417, 445].map((x, i) => (
            <g key={x}>{pine(x, 36 + (i % 3) * 16, 0.92)}</g>
          ))}
          <path d="M74 130V71L174 16 265 70V130Z" fill={wall} />
          <path d="M174 16H267L354 72H265Z" fill="#29363a" />
          <path d="M84 77 174 26 255 77Z" fill={glass} />
          {panes(95, 74, 150, 56, 8)}
          <path d="M174 26v104M137 47v29m74-29v29M90 74h163" stroke={wall} strokeWidth="4" />
          <path d="M65 78 174 15 276 77" stroke="#263639" strokeWidth="7" fill="none" />
          <rect x="232" y="84" width="151" height="48" fill={"url(#slats" + id + ")"} />
          <path d="M223 76H393V86H223Z" fill="#263536" />
          {panes(248, 88, 62, 41, 3)}
          <path d="M73 130H384V135H73Z" fill="#4c4339" />
          <path d="M145 135H205L248 160H114Z" fill="#dbcaac" />
          {pine(36, 15, 1.45)}
          {pine(406, 3, 1.5)}
        </g>
      ) : (
        <g>
          <path d="M112 130V51H191V13H316V45H368V130Z" fill={wall} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${i === 0 ? 82 : 0},${i * 29})`}>
              <rect x="112" y="16" width={i === 0 ? 122 : 256} height="26" fill={shade} />
              {panes(121, 18, i === 0 ? 100 : 232, 24, i === 0 ? 5 : 11)}
              <rect x="99" y="11" width={i === 0 ? 142 : 286} height="7" fill={wall} />
              <path
                d={i === 0 ? "M102 33h131M102 33v9m131-9v9" : "M104 33H380M104 33v9m276-9v9"}
                fill="none"
                stroke="#f7edde"
              />
            </g>
          ))}
          <rect x="164" y="43" width="27" height="91" fill={"url(#slats" + id + ")"} />
          <rect x="295" y="18" width="13" height="116" fill={wall} />
          <path d="M0 136H460V160H0Z" fill="#6294a9" />
          <path d="M22 146H168M203 154H286M264 142H423" stroke="#e7f1f5" strokeWidth="2" />
          {[63, 398].map((x, i) => (
            <g key={x} transform={`translate(${x} ${43 - i * 15})`} fill={trees}>
              <path d="M-5 105 -2 0H2L5 105Z" />
              {[-95, -55, -20, 17, 51, 96].map((n) => (
                <path key={n} transform={"rotate(" + n + ")"} d="M0 0Q10-29 37-23Q14-17 0 0" />
              ))}
            </g>
          ))}
        </g>
      )}
      <path d="M0 141q30-38 82-7l36 26H0Zm460-25q-34 6-62 44h62Z" fill={trees} />
      <path d="M0 156q36-24 99 4H0Zm460-13-41 17h41Z" fill="#263e37" />
    </svg>
  );
}
function Timeline({ project }: { project: Project }) {
  const { progress, at } = schedule(project);
  const checkpoints = [
    t("Brief", "Programa"),
    t("Layout", "Planta"),
    t("Design", "Diseño"),
    t("Permit", "Permiso"),
    t("Inspection", "Inspección"),
    t("Keys", "Llaves"),
  ];
  return (
    <section className="panel pad">
      <div className="row">
        <h2 className="line">
          <GanttChart />
          {t("Project timeline", "Cronograma")}
        </h2>
        <small>
          {dateText(project.start)} {at(0).getFullYear()} – {dateText(at(100).getTime())}{" "}
          {at(100).getFullYear()}
        </small>
      </div>
      <div className="gantt">
        <div className="ganttHead meta">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i}>{dateText(at((i * 100) / 6).getTime())}</span>
          ))}
        </div>
        {phases.map((phase, i) => (
          <div className="track" key={phase}>
            <div>
              <b>{phase}</b>
              <small>
                {checkpoints[i]} · {dateText(at(stops[i + 1]).getTime())}
              </small>
            </div>
            <div className="rail">
              {progress >= 0 && progress <= 100 && (
                <i className="today" style={{ left: progress + "%" }} />
              )}
              <div
                className="phase"
                style={{
                  left: stops[i] + "%",
                  width: stops[i + 1] - stops[i] + "%",
                  background: progress >= stops[i] ? "var(--accent)" : tones[i],
                }}
              >
                <i />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
const statusNames = {
  pending: t("Pending", "Pendiente"),
  approved: t("Approved", "Aprobado"),
  declined: t("Declined", "Rechazado"),
};
function documents(project: Project, dir: Directory, query: string) {
  const sources = files(dir, query, project.driveId);
  return [...sources, ...mail(dir, query), knowledge(query)];
}
function PathList({ items }: { items: Item[] }) {
  return (
    <div>
      {items.map((item, i) => (
        <div className="divider" key={i}>
          <div className="line">
            <FileText />
            <Link url={item.url}>{item.title}</Link>
          </div>
          <small>
            {item.source} {item.date && " · " + dateText(item.date)}
          </small>
          {item.detail && <p>{item.detail}</p>}
        </div>
      ))}
    </div>
  );
}
export default function Studio() {
  const work = useWorkspace("studio", examples);
  const [selected, setSelected] = useState("");
  const [prefError, setPrefError] = useState("");
  const [preview, setPreview] = useState(false);
  const [modal, setModal] = useState("");
  const [review, setReview] = useState<Entry<RequestData>>();
  const [query, setQuery] = useState("");
  const projects = work.rows.filter((r): r is ProjectRow => r.data.kind === "project");
  const active = projects.find((r) => r.id === selected) || projects[0];
  const project = active?.data;
  const requests = work.rows.filter(
    (r): r is Entry<RequestData> => r.data.kind !== "project" && r.data.project === active?.id,
  );
  function cost(row: ProjectRow) {
    return (
      row.data.budget +
      work.rows.reduce(
        (sum, { data: d }) =>
          sum + (d.kind === "CO" && d.project === row.id && d.status === "approved" ? d.amount : 0),
        0,
      )
    );
  }
  useEffect(() => {
    let current = true;
    window.mist.storage
      .get("project")
      .then((r) => {
        if (current && r?.value) setSelected(r.value);
      })
      .catch((error) => setPrefError(problem(error)));
    return () => {
      current = false;
    };
  }, []);
  function select(id: string) {
    setSelected(id);
    setQuery("");
    if (!work.demo && !preview)
      window.mist.storage.set("project", id).catch((error) => setPrefError(problem(error)));
  }
  const term = query || project?.name;
  const feed = useFeed(
    !preview && !work.reading && !work.demo && project
      ? documents(project, work.directory, term)
      : [],
    [preview, work.reading, work.demo, active?.id, work.directory, term, project?.driveId],
  );
  const sampleFiles: Item[] = project
    ? [
        { title: project.name + " · A-201.pdf", source: "SharePoint", date: day() },
        {
          title: project.name + " · " + t("Finishes.xlsx", "Acabados.xlsx"),
          source: "Google Drive",
          date: shifted(-2),
        },
        {
          title: project.name + " · " + t("Site report", "Informe de obra"),
          source: "Outlook",
          date: shifted(-5),
        },
        {
          title: project.name + " · " + t("Tender package", "Licitación"),
          source: "OneDrive",
          date: shifted(-6),
        },
      ]
    : [];
  async function submit(e) {
    e.preventDefault();
    if (preview || work.busy) return;
    const form = new FormData(e.currentTarget);
    const text = (k: string) => String(form.get(k) || "").trim();
    if (modal === "project" || modal === "edit") {
      const entry: Project = {
        kind: "project",
        name: text("name"),
        location: text("location"),
        budget: Number(text("budget")),
        actual: Number(text("actual")),
        start: text("start"),
        months: Number(text("months")),
        style: Number(text("style")),
        driveId: text("drive"),
      };
      if (!(await work.save(entry, modal === "edit" ? active : undefined))) return;
      if (modal === "project") select("");
      else setQuery("");
    } else if (modal === "request") {
      const kind = text("kind") === "CO" ? "CO" : "RFI";
      if (
        !(await work.save({
          kind,
          project: active.id,
          subject: text("subject"),
          amount: kind === "CO" ? Number(text("amount")) : 0,
          due: text("due"),
          status: "pending",
          response: "",
        }))
      )
        return;
    } else if (review && review.data.status === "pending") {
      const status = e.nativeEvent.submitter?.value;
      if (!["approved", "declined"].includes(status)) return;
      if (!(await work.save({ ...review.data, status, response: text("response") }, review)))
        return;
    }
    setModal("");
  }
  const current = modal === "edit" ? project : undefined;
  const newProject = t("New project", "Nuevo proyecto");
  const titles = {
    project: newProject,
    edit: t("Edit project", "Editar proyecto"),
    request: t("New request", "Nueva solicitud"),
    review: review?.data.subject,
    docs: t("Project files", "Archivos del proyecto"),
  };
  const [kind, setKind] = useState("RFI");
  return (
    <div className="app studio">
      <style>{base + css}</style>
      <header>
        <div className="wrap row">
          <div className="brand">
            <svg
              width="33"
              height="33"
              viewBox="0 0 34 34"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="3.2"
            >
              <path d="M3 31V12L17 3l14 9v19H3Zm7 0V16l7-5 7 5v15m-7 0V11" />
            </svg>
            Atelier
          </div>
          <Toolbar work={preview ? { ...work, reset: undefined } : work}>
            {prefError && <p>{prefError}</p>}
            {["SharePoint / OneDrive", "Google Drive", "Gmail", "Outlook"].map((name, i) => (
              <div className="row" key={name}>
                {name}
                <small>
                  {work.directory[["sharepoint", "google_drive", "gmail", "outlook"][i]]?.connected
                    ? t("Connected", "Conectado")
                    : t("Offline", "Sin conexión")}
                </small>
              </div>
            ))}
          </Toolbar>
        </div>
      </header>
      <main className="wrap stack">
        <div className="row">
          <h1>{t("Project portfolio", "Portafolio")}</h1>
          <div className="line actions">
            <button
              className="btn"
              aria-pressed={preview}
              onClick={() => {
                setPreview(!preview);
                setModal("");
                setQuery("");
              }}
            >
              <Eye />
              {t("Client portal", "Vista de cliente")}
              <i className="toggle" />
            </button>
            {!preview && (
              <button disabled={work.busy} className="primary" onClick={() => setModal("project")}>
                <Plus />
                {newProject}
              </button>
            )}
          </div>
        </div>
        {preview && (
          <p role="status">
            {t(
              "Read-only preview. Sharing permissions are unchanged.",
              "Vista de solo lectura. Los permisos de acceso no cambian.",
            )}
          </p>
        )}
        <div className="portfolio">
          {projects.map((row) => {
            const p = row.data;
            const total = cost(row);
            const burn = Math.round((p.actual / total) * 100);
            return (
              <button
                key={row.id}
                aria-pressed={row.id === active.id}
                onClick={() => {
                  select(row.id);
                  if (window.matchMedia("(max-width:620px)").matches)
                    document.querySelector(".active")?.scrollIntoView({ block: "start" });
                }}
                className="panel project"
              >
                <Elevation variant={p.style} id={row.id} />
                <div className="caption">
                  <div className="row">
                    <h2>{p.name}</h2>
                    <span className="line meta">
                      <i className="dot" style={{ background: tones[p.style] }} />
                      {schedule(p).phase}
                    </span>
                  </div>
                  <small className="line place">
                    <MapPin />
                    {p.location}
                  </small>
                  <div
                    className="row costs"
                    title={t("Actual spend / approved budget", "Gasto real / presupuesto aprobado")}
                  >
                    <span>
                      {t("Spent", "Gasto")} <b>{money(p.actual)}</b> / {money(total)}
                    </span>
                    <b style={{ color: burn > 100 ? "var(--alert)" : "var(--ink)" }}>{burn}%</b>
                  </div>
                  <div className="burn">
                    <i
                      style={{
                        width: Math.min(burn, 100) + "%",
                        background: burn > 100 ? "var(--alert)" : tones[p.style],
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        {project ? (
          <>
            <div className="row active">
              <h2>{project.name}</h2>
              {!preview && (
                <div className="line">
                  <button className="quiet" disabled={work.busy} onClick={() => setModal("edit")}>
                    <PenLine />
                    {t("Edit", "Editar")}
                  </button>
                  <button className="btn" onClick={() => setModal("docs")}>
                    <FolderOpen />
                    {t("Documents", "Documentos")}
                    {feed.errors.length > 0 && (
                      <i className="dot" style={{ background: "var(--alert)" }} />
                    )}
                  </button>
                </div>
              )}
            </div>
            <div className="detail">
              <Timeline project={project} />
              <section className="panel pad">
                <div className="row">
                  <h2 className="line">
                    <ClipboardList />
                    {t("RFIs & changes", "Consultas y cambios")}
                  </h2>
                  {!preview && (
                    <button
                      className="icon"
                      title={titles.request}
                      disabled={work.busy}
                      onClick={() => {
                        setKind("RFI");
                        setModal("request");
                      }}
                    >
                      <Plus />
                    </button>
                  )}
                </div>
                <div className="register">
                  {requests.map((r) => {
                    const d = r.data;
                    return (
                      <button
                        key={r.id}
                        className="row ticket"
                        disabled={work.busy}
                        onClick={() => {
                          setReview(r);
                          setModal("review");
                        }}
                      >
                        <span>
                          <b>{d.subject}</b>
                          <small>
                            {d.kind} · {dateText(d.due)}{" "}
                            {d.kind === "CO" && " · " + money(d.amount)}
                          </small>
                        </span>
                        <span className="line meta">
                          <i
                            className="dot"
                            style={{
                              background:
                                d.status === "pending"
                                  ? "#e8a24c"
                                  : d.status === "approved"
                                    ? "var(--good)"
                                    : "var(--alert)",
                            }}
                          />
                          {statusNames[d.status]}
                          <ChevronRight />
                        </span>
                      </button>
                    );
                  })}
                  {requests.length === 0 && (
                    <p>{t("No requests for this project.", "Sin solicitudes.")}</p>
                  )}
                </div>
              </section>
            </div>
          </>
        ) : (
          <p>{t("No projects yet.", "Aún no hay proyectos.")}</p>
        )}
      </main>
      {modal && (
        <Drawer title={titles[modal]} close={() => setModal("")}>
          {modal === "docs" && !preview ? (
            <>
              <form
                className="line docSearch"
                onSubmit={(e) => {
                  e.preventDefault();
                  setQuery(String(new FormData(e.currentTarget).get("q")).trim());
                }}
              >
                <input
                  type="search"
                  name="q"
                  defaultValue={term}
                  maxLength={110}
                  aria-label={t("Search files", "Buscar archivos")}
                />
                <button className="btn">
                  <Search />
                  {t("Search", "Buscar")}
                </button>
              </form>
              <p>
                {work.demo
                  ? t("Demo documents", "Documentos de ejemplo")
                  : t(
                      "Private results from your connected accounts and Company Brain.",
                      "Resultados privados de tus cuentas y Cerebro de la Empresa.",
                    )}
              </p>
              <Access errors={feed.errors} />
              {feed.pending ? (
                <p>{t("Searching…", "Buscando…")}</p>
              ) : (
                <PathList
                  items={
                    work.demo
                      ? sampleFiles.filter((d) =>
                          d.title.toLowerCase().includes(term.toLowerCase()),
                        )
                      : feed.items
                  }
                />
              )}
              {work.demo &&
                !sampleFiles.some((d) => d.title.toLowerCase().includes(term.toLowerCase())) && (
                  <p>{t("No matching demo files.", "Sin archivos de ejemplo.")}</p>
                )}
              {!feed.pending && !feed.items.length && !work.demo && (
                <p>
                  {t(
                    "No matches. Check access in Mist Connectors.",
                    "Sin resultados. Verifica tus permisos en Conectores de Mist.",
                  )}
                </p>
              )}
            </>
          ) : (
            <form className="stack" onSubmit={submit}>
              {modal === "review" && review ? (
                <>
                  <div className="row">
                    {review.data.kind} · {dateText(review.data.due)}
                    <b>{statusNames[review.data.status]}</b>
                  </div>
                  {review.data.kind === "CO" && (
                    <p>
                      {t("Budget change", "Cambio de presupuesto")} · {money(review.data.amount)}
                    </p>
                  )}
                  {!preview && review.data.status === "pending" ? (
                    <>
                      <label>
                        {t("Decision notes", "Respuesta")}
                        <textarea name="response" required maxLength={800} />
                      </label>
                      <button
                        name="status"
                        value="approved"
                        className="primary"
                        disabled={work.busy}
                      >
                        <Check />
                        {t("Approve", "Aprobar")}
                      </button>
                      <button name="status" value="declined" className="btn" disabled={work.busy}>
                        {t("Decline", "Rechazar")}
                      </button>
                    </>
                  ) : (
                    <p>{review.data.response}</p>
                  )}
                </>
              ) : (
                !preview && (
                  <>
                    {modal === "request" ? (
                      <>
                        <label>
                          {t("Type", "Tipo")}
                          <select
                            name="kind"
                            value={kind}
                            onChange={(e) => setKind(e.target.value)}
                          >
                            <option value="RFI">
                              {t("Request for information", "Solicitud de información")}
                            </option>
                            <option value="CO">{t("Change order", "Orden de cambio")}</option>
                          </select>
                        </label>
                        <label>
                          {t("Subject", "Asunto")}
                          <input name="subject" required pattern=".*\S.*" maxLength={150} />
                        </label>
                        <label>
                          {t("Review by", "Fecha límite")}
                          <input name="due" type="date" defaultValue={shifted(7)} required />
                        </label>
                        {kind === "CO" && (
                          <label>
                            {t("Budget increase", "Incremento de presupuesto")} · USD
                            <input name="amount" type="number" required min={0} max={999999999} />
                          </label>
                        )}
                      </>
                    ) : (
                      <>
                        <label>
                          {t("Project", "Proyecto")}
                          <input
                            name="name"
                            required
                            pattern=".*\S.*"
                            defaultValue={current?.name}
                            maxLength={80}
                          />
                        </label>
                        <label>
                          {t("Location", "Lugar")}
                          <input
                            name="location"
                            required
                            defaultValue={current?.location}
                            maxLength={80}
                          />
                        </label>
                        <label>
                          {t("Base budget", "Presupuesto base")} · USD
                          <input
                            name="budget"
                            type="number"
                            min={1}
                            max={999999999}
                            required
                            defaultValue={current?.budget}
                          />
                        </label>
                        <label>
                          {t("Actual spend", "Gasto real")} · USD
                          <input
                            name="actual"
                            type="number"
                            min={0}
                            max={999999999}
                            required
                            defaultValue={current?.actual ?? 0}
                          />
                        </label>
                        <label>
                          {t("Start date", "Inicio")}
                          <input
                            type="date"
                            name="start"
                            required
                            defaultValue={current?.start || day()}
                          />
                        </label>
                        <label>
                          {t("Duration in months", "Duración en meses")}
                          <input
                            name="months"
                            type="number"
                            min={1}
                            max={120}
                            required
                            defaultValue={current?.months || 9}
                          />
                        </label>
                        <label>
                          {t("Cover", "Portada")}
                          <select name="style" defaultValue={current?.style ?? 0}>
                            <option value="0">{t("House", "Casa")}</option>
                            <option value="1">{t("Lodge", "Cabaña")}</option>
                            <option value="2">{t("Apartments", "Apartamentos")}</option>
                          </select>
                        </label>
                        <label>
                          {t(
                            "SharePoint drive ID (optional)",
                            "ID de unidad de SharePoint (opcional)",
                          )}
                          <input name="drive" defaultValue={current?.driveId} maxLength={200} />
                        </label>
                      </>
                    )}
                    <button disabled={work.busy} className="primary">
                      {work.demo
                        ? t("Save in demo", "Guardar en demo")
                        : t("Save to studio", "Guardar en el estudio")}
                    </button>
                  </>
                )
              )}
              {work.saveError && <p role="alert">{work.saveError}</p>}
            </form>
          )}
        </Drawer>
      )}
    </div>
  );
}
const css = `
.app.studio{--bg:#f6f5f2;--rule:#e3e1dc;--ink:#252723;--soft:#6a6d69;--accent:#a95633;--wash:#efece7}
.dark .studio{--bg:#111312;--paper:#1a1d1c;--ink:#f9f5ed;--rule:#353934;--soft:#aeb4ae;--accent:#efa884;--wash:#262a28}
.studio main{gap:18px;padding-top:24px}.studio .active{scroll-margin-top:12px}
.studio h1,.studio .brand,.active h2{font-family:"Space Grotesk",sans-serif;font-weight:650}
.studio .brand{font-size:24px}
.toggle{display:block;width:29px;border-radius:12px;padding:3px;background:var(--soft)}
.toggle:after{content:"";display:block;border-radius:50%;width:11px;height:11px;background:var(--paper)}
[aria-pressed=true] .toggle{background:var(--good)}
[aria-pressed=true] .toggle:after{margin-left:auto}
.portfolio{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.project{display:flex;flex-direction:column;overflow:hidden}
.project[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent),var(--shadow)}
.project:hover{border-color:var(--accent)}
.elevation{width:100%;height:clamp(122px,10.5vw,155px)}
.dark .elevation{filter:brightness(.82)}
.caption{width:100%;padding:14px 19px 17px;display:flex;flex-direction:column;flex:1}
.caption .row{gap:3px}
.place{gap:4px;margin:3px 0 auto}
.place svg{width:14px}
.costs{padding-top:16px;color:var(--soft);font-size:13px}
.costs b{color:var(--ink)}
.burn{height:6px;border-radius:4px;background:var(--wash);margin-top:9px}
.burn i{display:block;border-radius:4px;height:100%}
.active h2{font-size:25px}
.detail{display:grid;grid-template-columns:1.65fr 1fr;gap:20px}
.detail h2 svg{width:20px;height:20px;color:var(--accent)}
.gantt{--labels:30%;margin-top:17px}
.ganttHead{margin-left:var(--labels);display:grid;grid-template-columns:repeat(6,1fr);padding-bottom:10px}
.track{display:grid;grid-template-columns:var(--labels) 1fr;border-top:1px solid var(--rule)}
.track>div:first-child{padding:6px 5px 6px 0;font-size:13px}
.track small,.ticket small{display:block;font-weight:550;font-size:11px}
.rail{background:linear-gradient(90deg,var(--rule) 1px,transparent 1px) 0 0/16.66667% 100%;position:relative;display:flex;align-items:center}
.today{position:absolute;height:100%;border-left:1.5px dashed var(--accent);z-index:2}
.phase{position:relative;height:13px;border-radius:4px;display:flex;align-items:center;justify-content:end}
.phase i{height:11px;width:11px;background:inherit;box-shadow:0 0 0 2px var(--paper);transform:rotate(45deg);margin-right:-4px;border-radius:1px}
.register{margin-top:18px}
.ticket{width:100%;padding:17px 0;border-top:1px solid var(--rule);gap:5px}
.ticket:hover{color:var(--accent)}
.ticket small{margin-top:4px;font-size:12px}
.docSearch input{flex:1}
@media(max-width:1020px){.detail{grid-template-columns:1fr}.portfolio{gap:12px}.caption{padding:14px}.caption h2{font-size:17px}.caption>.row{align-items:start;flex-direction:column}}
@media(max-width:850px){.portfolio{grid-template-columns:repeat(2,1fr)}.caption>.row{flex-direction:row;align-items:center}.actions{flex-wrap:wrap}.studio .brand{font-size:21px}}
@media(max-width:620px){.studio main{gap:16px}.portfolio{grid-template-columns:1fr}.actions{width:100%;justify-content:space-between;gap:5px}.actions button{padding-inline:10px;font-size:12px}.studio .elevation{height:111px}.ganttHead{font-size:10px}.track>div:first-child{font-size:12px}.gantt{--labels:35%}.ganttHead span{max-width:30px;line-height:1.2}.active h2{font-size:21px}.studio .active{gap:6px}.detail .pad{padding:15px}.ticket{font-size:13px}}
`;
