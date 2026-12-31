import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Database,
  FileText,
  Laptop,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Slack,
  Sun,
  Triangle,
  UsersRound,
  Wallet,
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
const roles = [t("Engineering", "Ingeniería"), t("Design", "Diseño"), t("Sales", "Ventas")];
const topics = [t("Time off", "Vacaciones"), t("Benefits", "Beneficios"), t("Expenses", "Gastos")];
const sample: Item[] = [
  {
    source: t("People handbook · § 4.2", "Manual de personal · § 4.2"),
    title: t("Time off & holidays", "Vacaciones y días festivos"),
    detail: t(
      "Request time off in People → Leave. Add the dates to your team calendar once approved. For absences over five days, share a handover note with your lead.",
      "Pide vacaciones en Personal → Ausencias. Al aprobarse, agrega las fechas a tu calendario. Para más de cinco días, comparte un resumen con tu líder.",
    ),
  },
  {
    source: t("IT playbook · § 2.1", "Manual de TI · § 2.1"),
    title: t("Set up your workspace", "Configura tu espacio de trabajo"),
    detail: t(
      "Register your laptop in Device Manager, enable a passkey and sign in to Slack. Use the IT intake form for missing tools or access.",
      "Registra tu equipo, activa una llave de acceso e inicia sesión en Slack. Solicita herramientas o accesos desde el formulario de TI.",
    ),
  },
  {
    source: t("Finance guide · § 3.4", "Guía de finanzas · § 3.4"),
    title: t("Travel & expenses", "Viajes y gastos"),
    detail: t(
      "Submit expenses by the 25th. Attach the itemized receipt, select a cost center and include the project code for client travel.",
      "Entrega tus gastos antes del día 25. Adjunta el recibo, elige un centro de costos e incluye el código del proyecto para viajes.",
    ),
  },
  {
    source: t("People handbook · § 6", "Manual de personal · § 6"),
    title: t("Health benefits & enrollment", "Beneficios de salud e inscripción"),
    detail: t(
      "Choose a plan within 30 days of joining. Schedule a confidential benefits appointment with People Operations for dependent coverage.",
      "Elige un plan antes de 30 días. Programa una cita privada con Personal para hablar de cobertura familiar.",
    ),
  },
  {
    source: t("Team directory · § 1", "Directorio · § 1"),
    title: t("Your first week", "Tu primera semana"),
    detail: t(
      "Meet your onboarding partner, join the Monday team review and book a 30-minute check-in with your manager for Friday.",
      "Conoce a tu guía, asiste a la reunión del lunes y agenda 30 minutos con tu gerente para el viernes.",
    ),
  },
  {
    source: t("Product · § 3", "Producto · § 3"),
    title: t("Design & engineering reviews", "Revisiones de diseño e ingeniería"),
    detail: t(
      "Design posts prototypes on Tuesday. Engineers share technical proposals two working days before the Thursday review.",
      "Diseño comparte prototipos los martes. Ingeniería comparte propuestas dos días hábiles antes de la revisión del jueves.",
    ),
  },
  {
    source: t("Revenue playbook · § 2", "Manual comercial · § 2"),
    title: t("Sales qualification", "Calificación de ventas"),
    detail: t(
      "Confirm the decision maker, budget and timeline. Capture the next step in the CRM before moving a deal into proposal.",
      "Confirma responsable, presupuesto y plazos. Registra el siguiente paso en el CRM antes de enviar una propuesta.",
    ),
  },
];
const tracks = [
  [
    t("Clone the team repository", "Clona el repositorio"),
    t("Pair on a bug fix", "Resuelve un error en pareja"),
    t("Review a pull request", "Revisa una propuesta de cambio"),
    t("Ship your first feature", "Lanza tu primera función"),
  ],
  [
    t("Open the component library", "Abre la biblioteca de componentes"),
    t("Join a design critique", "Participa en una crítica"),
    t("Prototype a key flow", "Crea un prototipo"),
    t("Run a usability session", "Haz una prueba de usabilidad"),
  ],
  [
    t("Set up your CRM", "Configura tu CRM"),
    t("Shadow a discovery call", "Observa una llamada"),
    t("Practice a product demo", "Ensaya una demostración"),
    t("Lead a client meeting", "Dirige una reunión con cliente"),
  ],
];
const weeks = [
  t("Days 1–3", "Días 1–3"),
  t("Days 4–7", "Días 4–7"),
  t("Days 8–14", "Días 8–14"),
  t("Days 15–30", "Días 15–30"),
];
function plan(role: number) {
  return [
    [
      t("Complete your profile", "Completa tu perfil"),
      t("Set up two-factor authentication", "Activa la verificación en dos pasos"),
      t("Meet your onboarding buddy", "Conoce a tu guía"),
      tracks[role][0],
    ],
    [
      t("Review the team handbook", "Revisa el manual"),
      t("Set goals with your manager", "Define objetivos con tu gerente"),
      tracks[role][1],
    ],
    [
      t("Join a customer session", "Asiste a una sesión con clientes"),
      t("Review the quarterly roadmap", "Revisa el plan trimestral"),
      tracks[role][2],
    ],
    [tracks[role][3], t("Share a 30-day reflection", "Comparte tu balance de 30 días")],
  ];
}
type Journey = { role: number; progress: Record<number, string[]> };
const blank: Journey = { role: 0, progress: {} };
const starter: Journey = { role: 0, progress: { 0: ["0.0", "0.1", "0.2"] } };
function Checklist({ demo, ready }) {
  const [journey, setJourney] = useState(blank);
  const [week, setWeek] = useState(0);
  const [busy, setBusy] = useState(true);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!ready) return;
    let current = true;
    window.mist.storage
      .get("onboarding-v1")
      .then((r) => {
        if (current) {
          setJourney(r?.value ?? blank);
          setOffline(false);
        }
      })
      .catch((e) => {
        if (current) {
          setOffline(true);
          setJourney(demo ? starter : blank);
          if (!demo) setError(problem(e));
        }
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [ready, demo]);
  async function save(next: Journey) {
    if (busy) return;
    setBusy(true);
    try {
      if (!offline) await window.mist.storage.set("onboarding-v1", next);
      setJourney(next);
      setError("");
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }
  const { role, progress } = journey;
  const tasks = plan(role);
  const done = progress[role] || [];
  const count = tasks.flat().length;
  const pct = Math.round((done.length / count) * 100);
  return (
    <section className="panel pad checklist">
      <div className="row">
        <h2>{t("My first 30 days", "Mis primeros 30 días")}</h2>
        <select
          aria-label={t("Role", "Puesto")}
          disabled={busy}
          value={role}
          onChange={(e) => {
            setWeek(0);
            save({ ...journey, role: Number(e.target.value) });
          }}
        >
          {roles.map((r, i) => (
            <option value={i} key={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
      <div className="row progressLabel">
        <span>{t("My progress", "Mi progreso")}</span>
        <b>
          {done.length} / {count} · {pct}%
        </b>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label={t("My progress", "Mi progreso")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        {tasks.flat().map((name, i) => (
          <i key={name} style={{ background: i < done.length ? "var(--accent)" : "var(--wash)" }} />
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {weeks.map((label, i) => (
        <div key={label} className="week">
          <button
            className="row"
            aria-expanded={week === i}
            onClick={() => setWeek(week === i ? -1 : i)}
          >
            <b>{label}</b>
            <span className="line meta">
              {done.filter((k) => k.startsWith(i + ".")).length} / {tasks[i].length}
              <ChevronDown />
            </span>
          </button>
          {week === i &&
            tasks[i].map((task, j) => {
              const key = i + "." + j;
              const checked = done.includes(key);
              return (
                <button
                  key={task}
                  className="line task"
                  role="checkbox"
                  aria-checked={checked}
                  disabled={busy || (offline && !demo)}
                  onClick={() =>
                    save({
                      role,
                      progress: {
                        ...progress,
                        [role]: checked ? done.filter((n) => n !== key) : [...done, key],
                      },
                    })
                  }
                >
                  <span>{checked && <Check />}</span>
                  {task}
                </button>
              );
            })}
        </div>
      ))}
      {offline && demo && (
        <button
          className="quiet"
          onClick={() => {
            setJourney(starter);
            setWeek(0);
          }}
        >
          <RotateCcw />
          {t("Reset demo plan", "Reiniciar plan demo")}
        </button>
      )}
    </section>
  );
}
function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 820 260"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".82" stopColor="var(--horizon)" />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="var(--mist)" />
          <stop offset=".48" stopColor="var(--mist)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="river" x2="0" y2="1">
          <stop stopColor="#ffdeb9" />
          <stop offset="1" stopColor="#b3c3fa" />
        </linearGradient>
      </defs>
      <rect width="820" height="260" fill="url(#sky)" />
      <circle cx="564" cy="98" r="76" fill="#ffd4ad" opacity=".18" />
      <circle cx="564" cy="98" r="56" fill="#fff1cc" />
      {[
        [263, 49, 1],
        [378, 82, 0.57],
        [660, 34, 0.64],
      ].map(([x, y, s]) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) scale(${s})`}
          d="M0 9h124q-9-8-33-9Q66-34 43-3 18-3 0 9Z"
          fill="#fff"
          opacity=".42"
        />
      ))}
      <path
        d="M0 181 206 121 249 136 338 65 375 92 405 80 516 148 618 103 665 126 755 58 820 84V260H0Z"
        fill="var(--far)"
      />
      <path
        d="m338 65 37 27 30-12 18 12-20-5-16 11-14-2-15-12-20-9-23 14Z"
        fill="#fff"
        opacity=".62"
      />
      <path d="m755 58 65 26v13l-58-27-31 20-24 6Z" fill="#ffe9df" opacity=".87" />
      <path
        d="M0 155 250 87 310 123 351 114 427 145 555 164 696 86 732 106 820 96V260H0Z"
        fill="var(--ridge)"
      />
      <path d="M0 180Q149 82 304 153T568 166L820 102V260H0Z" fill="var(--hill)" />
      <path
        d="M514 168q125 6-3 20t73 30l112 42H326q-4-40 155-49t-18-15q-47-7 42-13t9-15"
        fill="url(#river)"
      />
      <path
        d="M0 132Q97 107 187 151T482 198Q379 207 366 260H0ZM820 124Q687 139 573 202L820 259Z"
        fill="#645ba9"
      />
      <path d="M820 174Q670 179 518 260H820ZM0 168Q266 188 396 260H0Z" fill="#3e3d7e" />
      {Array.from({ length: 40 }, (_, i) => {
        const x = (i * 97) % 160;
        const right = i % 2 === 0;
        const y = right ? 199 + x * 0.34 : 228 + x * 0.15;
        const scale = (0.12 + ((i * 37) % 11) / 25) * (right ? 1 : 0.7);
        return (
          <path
            key={i}
            transform={`translate(${right ? 820 - x : 170 + x} ${y}) scale(${scale})`}
            d="M0-143 -24-82 -13-86 -34-40 -22-44 -43 0H43L22-44 34-40 13-86 24-82Z"
            fill={i % 3 ? "#3e3d7e" : "#333364"}
          />
        );
      })}
      <path d="M820 210 Q727 212 621 260H820Z" fill="#302d5d" />
      <g stroke="var(--bird)" fill="none" strokeWidth="2" strokeLinecap="round">
        <path d="M436 40q8-2 13 6 5-7 14-6M474 28q6 0 9 5 5-6 11-5M459 61q5-1 8 4 3-5 9-5" />
      </g>
      <rect width="820" height="260" fill="url(#fade)" />
    </svg>
  );
}
const tools = [
  { key: "slack", name: "Slack", icon: Slack, color: "#ab5182" },
  { key: "google_drive", name: "Google Drive", icon: Triangle, color: "#21946f" },
  { key: "sharepoint", name: "SharePoint / OneDrive", icon: Cloud, color: "#4288df" },
];
// The KB ranks search terms. Include common onboarding aliases without generation.
const vocabulary = [
  {
    match: /\b(pto|vacations?|time off|holidays?|vacaciones|leave)\b/i,
    terms: "PTO vacation leave holidays vacaciones",
  },
  {
    match: /\b(expenses?|receipts?|reimbursements?|gastos|viáticos)\b/i,
    terms: "expenses receipts reimbursement gastos",
  },
  {
    match: /\b(benefits|insurance|health|beneficios|seguro)\b/i,
    terms: "benefits insurance health beneficios",
  },
  {
    match: /\b(mfa|2fa|passkeys?|login|password|contraseña)\b/i,
    terms: "passkey authentication login acceso",
  },
];
function searchSources(dir: Directory, q: string, includeTools: boolean) {
  const aliases = vocabulary.find((group) => group.match.test(q))?.terms;
  const expanded = aliases && q.length + aliases.length < 500 ? q + " " + aliases : q;
  const sources = [knowledge(expanded)];
  if (includeTools) {
    sources.push(...files(dir, q));
    if (dir.slack?.connected)
      sources.push({
        name: "Slack",
        async run() {
          const data = await window.mist.connectors.query("slack", "search", { query: q });
          return data.messages.slice(0, 5).map((m) => ({
            source: "Slack",
            title: m.channel?.name ? "#" + m.channel.name : "Slack",
            detail: m.text,
            url: m.permalink,
            date: Number(m.ts) * 1000,
          }));
        },
      });
  }
  return sources;
}
type Ticket = { subject: string; team: "IT" | "HR"; owner: string; date: string; state: number };
const states = [
  t("Submitted", "Recibida"),
  t("In progress", "En curso"),
  t("Resolved", "Resuelta"),
];
const demoRequests: Entry<Ticket>[] = [
  {
    id: "a",
    version: 1,
    data: {
      subject: t("Design software license", "Licencia de diseño"),
      team: "IT",
      owner: "Maya Cruz",
      date: shifted(-1),
      state: 1,
    },
  },
  {
    id: "b",
    version: 1,
    data: {
      subject: t("Benefits orientation", "Sesión de beneficios"),
      team: "HR",
      owner: "Robin Lee",
      date: shifted(-2),
      state: 0,
    },
  },
  {
    id: "c",
    version: 1,
    data: {
      subject: t("External monitor", "Monitor externo"),
      team: "IT",
      owner: "Jordan Patel",
      date: shifted(-6),
      state: 2,
    },
  },
];
function Requests({ work, add }) {
  return (
    <section className="panel pad">
      <div className="row">
        <h2>{t("IT & HR requests", "Solicitudes de TI y RR. HH.")}</h2>
        <button className="btn" disabled={work.busy} onClick={add}>
          <Plus />
          {t("New request", "Nueva solicitud")}
        </button>
      </div>
      {!work.rows.length && (
        <p className="divider">{t("No shared requests yet.", "Aún no hay solicitudes.")}</p>
      )}
      {work.rows.map((r: Entry<Ticket>) => (
        <div key={r.id} className="row request">
          <div className="line">
            {r.data.team === "IT" ? <Laptop /> : <UsersRound />}
            <div>
              <b>{r.data.subject}</b>
              <small>
                {r.data.team} · {r.data.owner} · {dateText(r.data.date)}
              </small>
            </div>
          </div>
          <select
            disabled={work.busy}
            aria-label={r.data.subject}
            value={r.data.state}
            onChange={(e) => work.save({ ...r.data, state: Number(e.target.value) }, r)}
          >
            {states.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </div>
      ))}
      {work.saveError && <p role="alert">{work.saveError}</p>}
    </section>
  );
}
export default function Brain() {
  const work = useWorkspace("intake", demoRequests);
  const [input, setInput] = useState("");
  const [includeTools, setInclude] = useState(false);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [article, setArticle] = useState<Item>();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(input.trim());
      setExpanded(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [input]);
  const term = query || t("onboarding handbook", "manual de incorporación");
  const feed = useFeed(work.reading ? [] : searchSources(work.directory, term, includeTools), [
    term,
    includeTools,
    work.directory,
    work.reading,
  ]);
  const offline = work.demo && feed.errors.length > 0 && !feed.items.length;
  const alias = vocabulary.find((g) => g.match.test(query));
  const hits = offline
    ? sample.filter((item) => {
        const body = item.title + " " + item.source + " " + item.detail;
        return body.toLowerCase().includes(query.toLowerCase()) || alias?.match.test(body);
      })
    : feed.items;
  const pending = work.reading || feed.pending || query !== input.trim();
  const newRequest = t("New request", "Nueva solicitud");
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (
      await work.save({
        team: form.get("team") === "HR" ? "HR" : "IT",
        subject: String(form.get("subject")).trim(),
        owner: window.mist.context.userDisplayName || t("Team member", "Integrante"),
        date: day(),
        state: 0,
      })
    )
      setAdding(false);
  }
  return (
    <div className="app brain">
      <style>{base + css}</style>
      <header>
        <div className="wrap row">
          <div className="brand">
            <svg width="32" height="32" viewBox="0 0 32 32">
              <rect width="32" height="32" rx="10" fill="#7054cb" />
              <path d="M16 3Q17 15 29 16 17 17 16 29 15 17 3 16 15 15 16 3Z" fill="white" />
              <circle cx="24" cy="8" r="2" fill="white" />
            </svg>
            Waypoint
          </div>
          <Toolbar work={work}>
            <p>
              {t(
                "Search uses Company Brain. Include connected tools to send your search to Slack, Google Drive and Microsoft.",
                "La búsqueda usa el Cerebro de la Empresa. Incluye tus herramientas para buscar también en Slack, Google Drive y Microsoft.",
              )}
            </p>
            {feed.errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </Toolbar>
        </div>
      </header>
      <main className="wrap stack">
        <section className="hero">
          <Landscape />
          <div className="searchArea">
            <h1>{t("Company Brain", "Cerebro de la Empresa")}</h1>
            <form
              className="searchBox line"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                setQuery(input.trim());
                setExpanded(false);
              }}
            >
              <Search />
              <input
                type="search"
                placeholder={t("Search policies and guides", "Busca políticas y guías")}
                value={input}
                maxLength={500}
                onChange={(e) => setInput(e.target.value)}
              />
              <button className="primary" title={t("Search", "Buscar")}>
                <ArrowRight />
              </button>
            </form>
            <div className="line suggestions">
              {topics.map((topic) => (
                <button key={topic} onClick={() => setInput(topic)}>
                  {topic}
                </button>
              ))}
            </div>
          </div>
        </section>
        <div className="layout">
          <div className="stack">
            <section className="panel pad results">
              <div className="row">
                <h2>
                  {input.trim()
                    ? t("Search results", "Resultados")
                    : t("Essential reading", "Lecturas esenciales")}
                </h2>
                <label className="line">
                  <input
                    type="checkbox"
                    checked={includeTools}
                    onChange={(e) => setInclude(e.target.checked)}
                  />
                  {t("Include connected tools", "Incluir herramientas")}
                </label>
              </div>
              <div aria-live="polite">
                {(!offline || !feed.errors.every((error) => error.includes(signIn))) && (
                  <Access errors={feed.errors} />
                )}
                {pending && <p className="divider">{t("Searching…", "Buscando…")}</p>}
                {query === input.trim() && (
                  <>
                    {hits.slice(0, expanded ? hits.length : 3).map((item, i) => {
                      const Icon = [BookOpen, ShieldCheck, Wallet, FileText][i % 4];
                      return (
                        <button className="result" key={i} onClick={() => setArticle(item)}>
                          <span
                            className="tile"
                            style={{ color: ["#8966da", "#39957f", "#c7803b", "#4f81d4"][i % 4] }}
                          >
                            <Icon />
                          </span>
                          <span>
                            <b>{item.title}</b>
                            <span className="excerpt">{item.detail}</span>
                            <small>
                              {item.source}
                              {item.date && " · " + dateText(item.date)}
                            </small>
                          </span>
                          <ChevronRight />
                        </button>
                      );
                    })}
                    {hits.length > 3 && (
                      <button className="quiet showAll" onClick={() => setExpanded(!expanded)}>
                        {expanded
                          ? t("Show fewer", "Mostrar menos")
                          : t("View all", "Ver todo") + " (" + hits.length + ")"}
                        <ChevronDown />
                      </button>
                    )}
                    {!pending && !hits.length && (
                      <p className="divider">
                        {t(
                          "No matches. Try another phrase or check your access.",
                          "Sin resultados. Prueba otra frase o revisa tus permisos.",
                        )}
                      </p>
                    )}
                  </>
                )}
              </div>
            </section>
            <Requests work={work} add={() => setAdding(true)} />
          </div>
          <div className="stack">
            <Checklist demo={work.demo} ready={!!work.updated} />
            <section className="panel pad">
              <h2>{t("Connected tools", "Herramientas conectadas")}</h2>
              {tools.map(({ name, key, icon: Icon, color }) => {
                const connected = work.directory[key]?.connected;
                return (
                  <div key={key} className="row tool">
                    <div className="line">
                      <Icon style={{ color }} />
                      {name}
                    </div>
                    <span className="line meta">
                      <i
                        className="dot"
                        style={{ background: connected ? "var(--good)" : "var(--soft)" }}
                      />
                      {connected
                        ? t("Ready", "Lista")
                        : work.demo
                          ? t("Offline", "Sin conexión")
                          : t("Disconnected", "Desconectada")}
                    </span>
                  </div>
                );
              })}
              <p className="meta">
                {t(
                  "Manage access in Mist Connectors.",
                  "Gestiona los permisos en Conectores de Mist.",
                )}
              </p>
            </section>
          </div>
        </div>
      </main>
      {article && (
        <Drawer title={article.title} close={() => setArticle(undefined)}>
          <p style={{ whiteSpace: "pre-wrap", color: "var(--ink)" }}>{article.detail}</p>
          <div className="divider">
            <Link url={article.url}>{article.source}</Link>
          </div>
        </Drawer>
      )}
      {adding && (
        <Drawer title={newRequest} close={() => setAdding(false)}>
          <form className="stack" onSubmit={submit}>
            <label>
              {t("Team", "Equipo")}
              <select name="team">
                <option>IT</option>
                <option>HR</option>
              </select>
            </label>
            <label>
              {t("Subject", "Asunto")}
              <input required name="subject" maxLength={110} pattern=".*\S.*" />
            </label>
            <p>
              {t(
                "Visible to everyone with access to this app. Leave out personal or confidential information.",
                "Visible para quienes tienen acceso a la app. Omite datos personales o confidenciales.",
              )}
            </p>
            {work.saveError && <p role="alert">{work.saveError}</p>}
            <button disabled={work.busy} className="primary">
              {work.demo
                ? t("Save in demo", "Guardar en demo")
                : t("Submit shared request", "Enviar solicitud compartida")}
            </button>
          </form>
        </Drawer>
      )}
    </div>
  );
}
const css = `
.app.brain{--accent:#7051ca;--sky:#c3c8f6;--horizon:#f9d3c2;--mist:#eae7fa;--far:#c2a6d2;--ridge:#a595d6;--hill:#887cca;--bird:#594f86}
.dark .brain{--accent:#baa2ff;--sky:#262357;--horizon:#a0658d;--mist:#272441;--far:#73639c;--ridge:#594f94;--hill:#484780;--bird:#d2c9ea}
.brain .wrap{max-width:1248px}
.brain main,.layout,.layout>.stack{gap:22px}
.hero{position:relative;isolation:isolate;overflow:hidden;background:var(--mist);border-radius:17px}
.landscape{position:absolute;z-index:-1;right:0;top:0;height:100%;width:67%}
.searchArea{padding:34px 40px 24px;width:min(64%,760px)}
.hero h1{font-size:clamp(32px,3.1vw,46px);letter-spacing:-.05em;font-weight:800;color:#262341}
.dark .hero h1{color:var(--ink)}
.searchBox{border-radius:12px;box-shadow:0 4px 18px #29225415,0 0 0 1px #5a4f7612;background:var(--paper);padding:7px 8px 7px 18px;margin-top:19px}
.searchBox input{border:0;flex:1;outline:none;padding-inline:3px;font-size:15px}
.searchBox:focus-within{outline:2px solid var(--accent)}
.searchBox>svg{height:21px;width:21px;color:var(--soft)}
.searchBox .primary{background:#7256ca;padding:0;width:44px;color:white}
.suggestions{margin-top:7px;gap:22px;flex-wrap:wrap}
.suggestions button{height:38px;font-size:13px;font-weight:700;color:#5a4689}
.dark .suggestions button{color:#d1c4ff}
.suggestions button:hover{text-decoration:underline}
.layout{display:grid;grid-template-columns:1.47fr 1fr}
.brain .pad{padding:24px 26px}
.results label{font-size:12px;color:var(--soft);gap:6px;cursor:pointer}
.results label input{width:15px;height:15px;accent-color:var(--accent);min-height:0}
.result{display:grid;width:100%;grid-template-columns:42px 1fr 20px;align-items:start;gap:16px;padding:21px 0}
.result+.result,.week,.request{border-top:1px solid var(--rule)}
.result b{font-size:15px;letter-spacing:-.015em}
.result>svg{align-self:center;color:var(--soft)}
.tile{background:color-mix(in srgb,currentColor 11%,var(--paper));display:grid;place-items:center;width:42px;height:42px;border-radius:11px}
.tile svg{width:21px;height:21px}
.excerpt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--soft);font-size:13px;margin:4px 0;line-height:1.6}
.result small{font-weight:650;font-size:12px}
.showAll,.result:hover b,.progressLabel b{color:var(--accent)}
.showAll{padding:0}
.brain select{font-size:13px;padding:6px 8px;min-height:35px;font-weight:700}
.progressLabel{margin:18px 0 9px;color:var(--soft);font-size:13px}
.progress{display:flex;gap:4px;margin-bottom:23px}
.progress i{height:8px;flex:1;border-radius:3px}
.week button{width:100%}
.week .row{padding:15px 0}
.week [aria-expanded=true] svg{transform:rotate(180deg)}
.task{padding:8px 0;gap:11px;font-size:13px;min-height:40px}
.task:last-child{margin-bottom:11px}
.task>span{width:19px;height:19px;border-radius:6px;box-shadow:inset 0 0 0 1.5px var(--soft);display:grid;place-items:center;flex:none}
.task[aria-checked=true]{text-decoration:line-through;color:var(--soft)}
.task[aria-checked=true]>span{background:#7656cf;box-shadow:none;color:white}
.task svg{height:14px;stroke-width:3}
.request,.tool{padding:16px 0}
.request:first-of-type,.row+.request{margin-top:12px}
.request small{display:block}
.tool svg{height:21px;width:21px}
@media(max-width:1024px){.brain .pad{padding:19px}.searchArea{padding:25px;width:69%}.layout{grid-template-columns:1.18fr 1fr}.result{grid-template-columns:36px 1fr;gap:13px}.result>svg{display:none}.tile{width:36px;height:36px}}
@media(max-width:850px){.brain select,.task,.results label,.suggestions button{min-height:44px}.layout,.layout>.stack,.brain main{gap:16px}.searchArea{padding:22px 20px 12px}.brain .pad{padding:17px}}
@media(max-width:665px){.layout{grid-template-columns:1fr}.layout>.stack{display:contents}.results{order:-2}.checklist{order:-1}.searchArea{width:100%;padding:20px 16px 91px}.landscape{top:auto;bottom:0;width:100%;height:114px;mask:linear-gradient(transparent,black 42%)}.hero h1{font-size:30px}.searchBox{margin-top:13px;padding:4px 4px 4px 10px;gap:4px}.searchBox input{font-size:14px}.suggestions{gap:16px;margin:4px 0 0}.suggestions button{font-size:12px}.result{padding:16px 0}.results>.row{gap:0}.brain .brand{font-size:18px}}
`;
