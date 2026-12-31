/** Fork here. Use 'auto' for Mist locale, 'en' or 'es' to override.
 * Keep the table and custom field keys stable. Demo seeds on first open.
 * SLA arrays run from urgent to low, in elapsed minutes. Each connector
 * is a read-only lookup with a query parameter. Never embed credentials.
 */
const COMPANY_CONFIG = {
  companyName: "Relay Desk",
  accent: "#6545d7",
  locale: "auto" as "auto" | Locale,
  currency: "USD",
  table: "tickets",
  features: { demo: true, connectors: true, analytics: true, macros: true },
  agents: ["Mia Chen", "Leo Ramos", "Ava Patel", "Daniel Park"],
  replyMinutes: [30, 60, 240, 480],
  resolutionMinutes: [240, 480, 1440, 2880],
  customFields: [{ key: "account", en: "Account number", es: "Número de cuenta" }],
  macros: [
    {
      name: ["Refund timeline", "Plazo de reembolso"],
      text: [
        "Your refund is on its way. Please allow 5–10 business days for your bank to post it.",
        "Tu reembolso está en camino. El banco puede tardar entre 5 y 10 días hábiles en aplicarlo.",
      ],
    },
    {
      name: ["Order lookup", "Buscar pedido"],
      text: [
        "Could you share your order number and the email used at checkout?",
        "¿Puedes compartir el número de pedido y el correo que usaste en la compra?",
      ],
    },
    {
      name: ["Escalation", "Escalamiento"],
      text: [
        "I’ve shared this with our specialist team. I’ll follow up here with the next update.",
        "Compartí el caso con nuestro equipo especializado. Te informaré por este medio.",
      ],
    },
  ],
  connectorBindings: [
    { name: "Gmail", connector: "gmail", action: "search", param: "q" },
    { name: "Outlook", connector: "outlook", action: "search_messages", param: "search" },
    { name: "Slack", connector: "slack", action: "search", param: "query" },
    { name: "Notion", connector: "notion", action: "search", param: "query" },
    { name: "Shopify", connector: "shopify", action: "orders", param: "query" },
    { name: "Stripe", connector: "stripe", action: "customers", param: "email" },
  ],
};
import {
  Inbox,
  MessagesSquare,
  MessageSquare,
  Mail,
  Phone,
  Globe,
  Clock3,
  Timer,
  AlarmClock,
  Star,
  ChartNoAxesColumn,
  ArrowLeft,
  CheckCircle2,
  SlidersHorizontal,
  Bookmark,
  LifeBuoy,
  CornerUpLeft,
} from "lucide-react";
import {
  Moon,
  Sun,
  RefreshCw,
  Database,
  Download,
  Upload,
  Trash2,
  Search,
  X,
  Check,
  Plus,
  Pencil,
  BookOpen,
  type LucideIcon,
} from "lucide-react";
import { useState, useEffect, useRef, type ReactNode, type CSSProperties } from "react";

type Theme = "light" | "dark";
type Locale = "en" | "es";
type Prefs = { locale: Locale; theme: Theme; view: string };
type Translate = (en: string, es: string) => string;
type Binding = {
  name: string;
  connector: string;
  action: string;
  param?: string;
  params?: Record<string, unknown>;
};
type Entry = Payload & { uid: string; demo: boolean; custom: Record<string, string> };
type Row = Entry & { id: string; version: number };
type DbRecord = { id: string; version: number; data: Entry };
type Mist = {
  context: { locale: string; userDisplayName: string };
  theme: {
    get: () => Theme;
    set: (next: Theme) => void;
    subscribe: (fn: (next: Theme) => void) => () => void;
  };
  db: {
    list: (
      table: string,
      opts: { offset: number; limit: number; orderBy: string },
    ) => Promise<{ records: DbRecord[]; hasMore: boolean }>;
    insert: (table: string, data: Entry) => Promise<{ record: DbRecord }>;
    update: (
      table: string,
      id: string,
      data: Entry,
      options: { expectedVersion: number; replace: boolean },
    ) => Promise<{ record: DbRecord }>;
    bulkInsert: (table: string, rows: Entry[]) => Promise<unknown>;
    clear: (table: string) => Promise<unknown>;
    delete: (table: string, id: string) => Promise<unknown>;
  };
  storage: {
    get: (key: string, opts?: { shared: boolean }) => Promise<{ value?: unknown }>;
    set: (key: string, value: unknown, opts?: { shared: boolean }) => Promise<unknown>;
  };
  kb: {
    search: (
      query: string,
    ) => Promise<{ sources: { title: string; text: string }[]; error?: string }>;
  };
  connectors: {
    query: (connector: string, action: string, params: Record<string, unknown>) => Promise<unknown>;
  };
};
declare const window: Window & { mist: Mist };
const mist = window.mist;
const cfg = COMPANY_CONFIG;
const bindings: Binding[] = cfg.connectorBindings;
const table = cfg.table;
// Keep demo writes isolated. A reset never truncates the business table.
const demoTable = table + "_demo";
function tableFor(entry: Entry) {
  return entry.demo ? demoTable : table;
}
function base() {
  return { uid: crypto.randomUUID(), demo: false, custom: {} };
}
function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function strings(obj: Record<string, unknown>, keys: string[]) {
  return keys.every((key) => typeof obj[key] === "string");
}
function valid(value: unknown): value is Entry {
  return (
    isObject(value) &&
    typeof value.uid === "string" &&
    !!value.uid &&
    typeof value.demo === "boolean" &&
    isObject(value.custom) &&
    Object.values(value.custom).every((v) => typeof v === "string") &&
    validPayload(value)
  );
}
function dataOnly(row: Entry): Entry {
  const data = { ...row } as Partial<Row>;
  delete data.id;
  delete data.version;
  return data as Entry;
}
function unpack(record: DbRecord): Row {
  return { ...record.data, id: record.id, version: record.version };
}
async function listAll() {
  const [live, demo] = await Promise.all([readRows(table), readRows(demoTable)]);
  return live.concat(demo);
}
async function readRows(source: string) {
  const rows: Row[] = [];
  for (;;) {
    const { records, hasMore } = await window.mist.db.list(source, {
      offset: rows.length,
      limit: 500,
      orderBy: "uid",
    });
    for (const record of records) {
      if (!valid(record.data) || tableFor(record.data) !== source)
        throw Error("Unexpected record in " + source);
      rows.push(unpack(record));
    }
    if (!hasMore) return rows;
    if (!records.length) throw Error("Incomplete Mist DB response");
  }
}
async function insertBatches(target: string, items: Entry[]) {
  // The Mist DB bulk endpoint accepts up to 500 rows in a request.
  for (let i = 0; i < items.length; i += 500)
    await window.mist.db.bulkInsert(target, items.slice(i, i + 500));
}
function download(name: string, text: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
function useWorkspace() {
  const [prefs, setPrefs] = useState<Prefs>({
    locale:
      cfg.locale === "auto" ? (mist.context.locale.startsWith("es") ? "es" : "en") : cfg.locale,
    theme: mist.theme.get(),
    view: "",
  });
  const [rows, setRows] = useState<Row[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState<Date>();
  const persist = useRef(Promise.resolve());
  const [popup, setPopup] = useState<"data" | "lookup" | "">("");
  const lock = useRef(false);
  const { locale, theme } = prefs;
  const t: Translate = (en, es) => (locale === "es" ? es : en);
  const money = (n: number) =>
    new Intl.NumberFormat(locale === "es" ? "es-MX" : "en-US", {
      style: "currency",
      currency: cfg.currency,
      maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
    }).format(n);
  function failed(e: unknown) {
    setError(e instanceof Error ? e.message : String(e));
  }
  function prefer(change: Partial<Prefs>) {
    const next = { ...prefs, ...change };
    setPrefs(next);
    if (change.theme) mist.theme.set(change.theme);
    persist.current = persist.current
      .then(async () => {
        await window.mist.storage.set("preferences", next);
      })
      .catch(failed);
  }
  async function run(job: () => Promise<void>) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await job();
      setUpdated(new Date());
      return true;
    } catch (e) {
      failed(e);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function load() {
    let list = await listAll();
    const flag = table + "-initialized";
    const initialized = await window.mist.storage.get(flag, { shared: true });
    if (!initialized?.value) {
      if (!list.length && cfg.features.demo) {
        await insertBatches(
          demoTable,
          samples().map((row) => ({ ...row, demo: true })),
        );
        list = await listAll();
      }
      await window.mist.storage.set(flag, true, { shared: true });
    }
    setRows(list);
    setReady(true);
  }
  function refresh() {
    return run(load);
  }
  useEffect(() => {
    const unsubscribe = mist.theme.subscribe((theme) => setPrefs((old) => ({ ...old, theme })));
    void run(async () => {
      const { value } = await window.mist.storage.get("preferences");
      if (isObject(value)) {
        const theme =
          value.theme === "dark" || value.theme === "light" ? value.theme : mist.theme.get();
        mist.theme.set(theme);
        setPrefs((old) => ({
          ...old,
          theme,
          locale: value.locale === "es" || value.locale === "en" ? value.locale : old.locale,
          view: typeof value.view === "string" ? value.view : "",
        }));
      }
      await load();
    });
    return unsubscribe;
  }, []);
  function save(entry: Entry, old?: Row) {
    return run(async () => {
      const data = dataOnly(entry);
      if (!valid(data))
        throw Error(t("Check the record fields.", "Revisa los campos del registro."));
      const { record } = old
        ? await window.mist.db.update(tableFor(old), old.id, data, {
            expectedVersion: old.version,
            replace: true,
          })
        : await window.mist.db.insert(tableFor(data), data);
      const saved = unpack(record);
      setRows((rows) =>
        old ? rows.map((row) => (row.id === old.id ? saved : row)) : [saved, ...rows],
      );
    });
  }
  async function remove(row: Row) {
    return run(async () => {
      await window.mist.db.delete(tableFor(row), row.id);
      setRows((rows) => rows.filter((r) => r.id !== row.id));
    });
  }
  function clearDemo() {
    return run(async () => {
      await window.mist.db.clear(demoTable);
      setRows((rows) => rows.filter((r) => !r.demo));
      setPopup("");
    });
  }
  function restore(file: File) {
    return run(async () => {
      const json: unknown = JSON.parse(await file.text());
      if (
        !isObject(json) ||
        json.table !== table ||
        json.schema !== 1 ||
        !Array.isArray(json.rows) ||
        !json.rows.every(valid)
      )
        throw Error(t("Invalid backup for this app.", "Respaldo no válido para esta aplicación."));
      const known = new Set((await listAll()).map((r) => r.uid));
      const incoming = json.rows
        .filter((row) => {
          if (known.has(row.uid)) return false;
          known.add(row.uid);
          return true;
        })
        .map(dataOnly);
      try {
        await insertBatches(
          table,
          incoming.filter((r) => !r.demo),
        );
        await insertBatches(
          demoTable,
          incoming.filter((r) => r.demo),
        );
      } finally {
        setRows(await listAll());
      }
      setPopup("");
    });
  }
  return {
    rows,
    ready,
    busy,
    error,
    setError,
    updated,
    popup,
    setPopup,
    prefs,
    prefer,
    locale,
    theme,
    t,
    money,
    refresh,
    save,
    remove,
    clearDemo,
    restore,
  };
}
type Workspace = ReturnType<typeof useWorkspace>;
function IconButton({
  icon: Icon,
  title,
  onClick,
  disabled = false,
}: {
  icon: LucideIcon;
  title: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="iconBtn"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon size={18} />
    </button>
  );
}
function Modal({
  title,
  close,
  children,
  error = "",
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  error?: string;
  wide?: boolean;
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
      className={wide ? "bigDialog" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="line modalTitle">
        <h2>{title}</h2>
        <IconButton
          icon={X}
          title={document.documentElement.lang === "es" ? "Cerrar" : "Close"}
          onClick={close}
        />
      </div>
      {error && <div role="alert">{error}</div>}
      {children}
    </dialog>
  );
}
function Editor({
  w,
  title,
  close,
  record,
  submit,
  children,
}: {
  w: Workspace;
  title: string;
  close: () => void;
  record?: Row;
  submit: (values: FormData, custom: Record<string, string>) => Promise<boolean>;
  children: ReactNode;
}) {
  const { t, busy } = w;
  const [issue, setIssue] = useState("");
  const [deleting, setDeleting] = useState(false);
  return (
    <Modal title={title} close={close} error={issue || w.error}>
      {record?.demo && (
        <p className="demoHint">
          {t(
            "Sample record · Start Fresh removes these changes.",
            "Ejemplo · Empezar de cero borra estos cambios.",
          )}
        </p>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          const custom = {
            ...record?.custom,
            ...Object.fromEntries(
              cfg.customFields.map((f) => [f.key, field(values, "custom-" + f.key)]),
            ),
          };
          try {
            setIssue("");
            if (await submit(values, custom)) close();
          } catch (e) {
            setIssue(String(e));
          }
        }}
      >
        <div className="fields">
          {children}
          {cfg.customFields.map((f) => (
            <label key={f.key}>
              {f[w.locale]}
              <input name={"custom-" + f.key} defaultValue={record?.custom[f.key]} />
            </label>
          ))}
        </div>
        <div className="actions">
          {record && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={async () => {
                if (!deleting) setDeleting(true);
                else if (await w.remove(record)) close();
              }}
            >
              <Trash2 />
              {deleting ? t("Confirm deletion", "Confirmar borrado") : t("Delete", "Eliminar")}
            </button>
          )}
          <button type="button" className="outlineBtn push" onClick={close}>
            {t("Cancel", "Cancelar")}
          </button>
          <button className="primary" disabled={busy}>
            <Check />
            {t("Save", "Guardar")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function field(values: FormData, key: string) {
  return String(values.get(key) ?? "").trim();
}
function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (s: string) => void;
  label: string;
}) {
  return (
    <div className="searchBox">
      <Search size={16} />
      <input
        type="search"
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}
function Avatar({ name, hue = 220 }: { name: string; hue?: number }) {
  return (
    <span className="avatar" style={{ "--tone": "hsl(" + hue + " 60% 48%)" } as CSSProperties}>
      {initials(name)}
    </span>
  );
}
function Stats({ data }: { data: [LucideIcon, string, ReactNode, string][] }) {
  return (
    <section className="stats">
      {data.map(([Icon, label, value, detail]) => (
        <div className="metric" key={label}>
          <div className="line meta">
            <Icon size={16} />
            {label}
          </div>
          <div className="line figures">
            <strong>{value}</strong>
            {detail && <small>{detail}</small>}
          </div>
        </div>
      ))}
    </section>
  );
}
function Lookup({
  w,
  initial = "",
  useText,
}: {
  w: Workspace;
  initial?: string;
  useText?: (text: string) => void;
}) {
  const { t } = w;
  const [query, setQuery] = useState(initial);
  const [source, setSource] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<{ title: string; text: string }[]>();
  const binding = bindings[source];
  return (
    <Modal title={t("Look up information", "Consultar información")} close={() => w.setPopup("")}>
      <form
        className="stack"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          setResults(undefined);
          try {
            if (binding) {
              const params = {
                ...binding.params,
                ...(binding.param ? { [binding.param]: query.trim() } : {}),
              };
              const result = await window.mist.connectors.query(
                binding.connector,
                binding.action,
                params,
              );
              setResults([{ title: binding.name, text: JSON.stringify(result, null, 2) }]);
            } else {
              const response = await window.mist.kb.search(query.trim());
              if (response.error) throw Error(response.error);
              setResults(response.sources);
            }
          } catch (e) {
            setError(
              String(e) +
                " · " +
                t(
                  "Check your Mist connection and access.",
                  "Revisa tu conexión y permisos en Mist.",
                ),
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          {t("Source", "Origen")}
          <select
            disabled={busy}
            value={source}
            onChange={(e) => {
              setSource(Number(e.target.value));
              setQuery(Number(e.target.value) < 0 ? initial : "");
              setResults(undefined);
              setError("");
            }}
          >
            <option value="-1">{t("Company Brain", "Cerebro de empresa")}</option>
            {cfg.features.connectors &&
              bindings.map((b, i) => (
                <option key={b.name} value={i}>
                  {b.name}
                </option>
              ))}
          </select>
        </label>
        {(!binding || binding.param) && (
          <input
            required
            aria-label={t("Query", "Consulta")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              binding?.param === "spreadsheetId"
                ? t("Spreadsheet ID or URL", "ID o URL de la hoja")
                : binding?.param === "shareUrl"
                  ? t("Excel sharing URL", "URL compartida de Excel")
                  : binding?.param === "email"
                    ? t("Customer email", "Correo del cliente")
                    : t("Enter a search term", "Escribe tu consulta")
            }
          />
        )}
        <button className="primary" disabled={busy}>
          <Search />
          {busy ? "…" : t("Search", "Buscar")}
        </button>
        {error && <div role="alert">{error}</div>}
        {results?.length === 0 && <p>{t("No matches", "Sin resultados")}</p>}
        {results?.map(({ title, text }, i) => (
          <article className="result" key={i}>
            <b>{title}</b>
            <pre>{text}</pre>
            {useText && !binding && (
              <button
                type="button"
                className="outlineBtn"
                onClick={() => {
                  useText(text);
                  w.setPopup("");
                }}
              >
                {t("Insert in draft", "Insertar en borrador")}
              </button>
            )}
          </article>
        ))}
      </form>
    </Modal>
  );
}
type Tab = [string, string, LucideIcon];
function Shell({
  w,
  tabs,
  current,
  go,
  children,
  lookup,
  mark: Mark,
}: {
  w: Workspace;
  tabs: Tab[];
  current: string;
  go: (key: string) => void;
  children: ReactNode;
  lookup?: ReactNode;
  mark: LucideIcon;
}) {
  const { t, locale, theme, ready, busy, updated, popup, setPopup, rows } = w;
  const demos = rows.filter((r) => r.demo).length;
  const file = useRef<HTMLInputElement>(null);
  const lookupTitle = t("Company Brain & connectors", "Cerebro de empresa y conectores");
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <main data-ready={ready} lang={locale} style={{ "--brand": cfg.accent } as CSSProperties}>
      <style>{styles}</style>
      <header>
        <div className="frame mast">
          <div className="wordmark">
            <span>
              <Mark size={21} strokeWidth={2.4} />
            </span>
            {cfg.companyName}
          </div>
          <nav>
            {tabs.map(([key, name, Icon]) => (
              <button
                key={key}
                aria-current={current === key ? "page" : undefined}
                onClick={() => go(key)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="line utilities">
            <IconButton
              icon={RefreshCw}
              disabled={busy}
              title={
                t("Refresh", "Actualizar") +
                (updated ? " · " + updated.toLocaleTimeString(locale) : "")
              }
              onClick={w.refresh}
            />
            <IconButton icon={BookOpen} title={lookupTitle} onClick={() => setPopup("lookup")} />
            <IconButton
              icon={Database}
              title={t("Manage data", "Administrar datos")}
              onClick={() => setPopup("data")}
            />
            <span className="separator" />
            <button
              className="iconBtn"
              onClick={() => w.prefer({ locale: locale === "en" ? "es" : "en" })}
            >
              {locale === "en" ? "ES" : "EN"}
            </button>
            <IconButton
              icon={theme === "light" ? Moon : Sun}
              title={t("Toggle theme", "Cambiar tema")}
              onClick={() => w.prefer({ theme: theme === "light" ? "dark" : "light" })}
            />
            {mist.context.userDisplayName && <Avatar name={mist.context.userDisplayName} />}
          </div>
        </div>
      </header>
      <div className="frame content">
        {w.error && (
          <div className="line" role="alert">
            {w.error}
            <button className="push" onClick={() => w.setError("")}>
              <X />
            </button>
          </div>
        )}
        {ready ? (
          children
        ) : (
          <div className="empty">
            {busy ? (
              t("Loading…", "Cargando…")
            ) : (
              <button onClick={w.refresh}>{t("Try again", "Reintentar")}</button>
            )}
          </div>
        )}
      </div>
      {popup === "lookup" && (lookup ?? <Lookup w={w} />)}
      {popup === "data" && (
        <Modal
          title={t("Manage data", "Administrar datos")}
          close={() => setPopup("")}
          error={w.error}
        >
          <div className="stack">
            <p>
              {rows.length} {t("records", "registros")} · {demos} {t("demo", "de ejemplo")}
            </p>
            <button
              disabled={busy || !ready}
              className="outlineBtn"
              onClick={() =>
                download(
                  table + ".json",
                  JSON.stringify({ schema: 1, table, rows: rows.map(dataOnly) }, null, 2),
                  "application/json",
                )
              }
            >
              <Download />
              {t("Export JSON", "Exportar JSON")}
            </button>
            <button
              disabled={busy || !ready}
              className="outlineBtn"
              onClick={() => file.current?.click()}
            >
              <Upload />
              {t("Import JSON", "Importar JSON")}
            </button>
            <input
              type="file"
              hidden
              accept=".json,application/json"
              ref={file}
              onChange={(e) => {
                const item = e.target.files?.[0];
                if (item) void w.restore(item);
                e.target.value = "";
              }}
            />
            <small>
              {t(
                "Imports add missing records and preserve existing IDs.",
                "Se agregan registros faltantes y se conservan los ID existentes.",
              )}
            </small>
            <button className="danger" disabled={busy || !demos} onClick={w.clearDemo}>
              <Trash2 />
              {t("Clear Demo Data / Start Fresh", "Borrar datos de ejemplo / Empezar de cero")}
            </button>
            <small>
              {t(
                "Removes sample records and their edits for everyone. Keeps new records.",
                "Borra los ejemplos y sus cambios para todos. Conserva los registros nuevos.",
              )}
            </small>
          </div>
        </Modal>
      )}
    </main>
  );
}
type Message = { by: string; role: "customer" | "reply" | "note"; at: number; text: string };
type Payload = {
  code: string;
  subject: string;
  name: string;
  email: string;
  priority: number;
  channel: number;
  agent: string;
  created: number;
  thread: Message[];
  resolved: number;
  resolution: string;
  csat: number;
  value: number;
};
const minute = 60000;
const priorities = (t: Translate) => [
  t("Urgent", "Urgente"),
  t("High", "Alta"),
  t("Normal", "Normal"),
  t("Low", "Baja"),
];
const channels = (t: Translate) => [
  t("Email", "Correo"),
  t("Chat", "Chat"),
  t("Phone", "Teléfono"),
  t("Web", "Web"),
];
const icons = [Mail, MessageSquare, Phone, Globe];
const priorityColors = ["var(--bad)", "var(--amber)", "var(--blue)", "var(--muted)"];
const agentList = (r?: Row) => [...new Set([...cfg.agents, ...(r?.agent ? [r.agent] : [])])];
function validPayload(o: Record<string, unknown>) {
  return (
    strings(o, ["code", "name", "email", "subject", "agent", "resolution"]) &&
    !!o.name &&
    !!o.subject &&
    [0, 1, 2, 3].some((n) => o.priority === n) &&
    [0, 1, 2, 3].some((n) => o.channel === n) &&
    [0, 1, 2, 3, 4, 5].some((n) => o.csat === n) &&
    typeof o.value === "number" &&
    Number.isFinite(o.value) &&
    Number.isFinite(o.created) &&
    Number.isFinite(o.resolved) &&
    Array.isArray(o.thread) &&
    o.thread.length > 0 &&
    o.thread.every(
      (msg) =>
        isObject(msg) &&
        strings(msg, ["by", "text"]) &&
        ["customer", "reply", "note"].includes(String(msg.role)) &&
        Number.isFinite(msg.at),
    )
  );
}
function samples(): Entry[] {
  const now = Date.now();
  const names = [
    "Sofia Rivera",
    "Noah Wilson",
    "Amara Lee",
    "James Hall",
    "Lucas Martín",
    "Mei Tan",
    "Ella Morgan",
    "Mateo Ortiz",
    "June Park",
    "Kai Patel",
    "Nina Reed",
    "Inés Mora",
    "Mason Webb",
    "Yara Ali",
  ];
  const subjects = [
    "Charged twice for my order",
    "Delivery address change",
    "Unable to access workspace",
    "Missing item in shipment",
    "Invoice for last month",
    "Return label expired",
    "Update billing contact",
    "Order still processing",
    "New team member invitation",
    "Refund confirmation",
    "Password reset link",
    "Tracking code missing",
    "Request for tax invoice",
    "Exchange size request",
  ];
  const messages = [
    "Hi team, I placed order #48291 this morning and noticed two charges of $128 on my card. Can you check if I was billed twice?",
    "Could you update my shipping address before order #59013 leaves the warehouse?",
    "I sign in with my work email but can only see a blank screen. Could you take a look?",
    "The parcel arrived today without the cable kit. Is there a second shipment?",
    "Please send a copy of the November invoice to our accounts team.",
    "My return label expired yesterday. Could you issue a replacement?",
    "How do I change the email address used for our billing notices?",
    "Order #8890 still shows as processing after three days. What is the ETA?",
    "Our newest teammate hasn’t received her invitation. Could you resend it?",
    "Could you confirm the refund was issued?",
    "The link expired. Can I get another one?",
    "Can I get a tracking link?",
    "Please add our tax number to this invoice.",
    "Can I swap my jacket for a medium?",
  ];
  return names.map((name, i) => {
    const created =
      now - [226, 36, 19, 85, 123, 17, 32, 308, 72, 358, 520, 785, 1270, 1850][i] * minute;
    const agent = cfg.agents[i % cfg.agents.length] ?? "Support";
    const thread: Message[] = [{ by: name, role: "customer", at: created, text: messages[i] }];
    const resolved = i >= 9 ? created + 98 * minute : 0;
    const resolution =
      [
        "Refund verified",
        "Reset link reissued",
        "Tracking sent",
        "Invoice updated",
        "Exchange approved",
      ][i - 9] ?? "";
    if (i === 0) {
      thread.push(
        {
          by: agent,
          role: "reply",
          at: created + 12 * minute,
          text: "Hi Sofia, I see one paid order. Could you confirm whether both transactions are posted or if one is still pending?",
        },
        {
          by: name,
          role: "customer",
          at: now - 4 * minute,
          text: "Both show as posted now. The second charge has a different reference number.",
        },
      );
    } else if (resolved || i === 4)
      thread.push({
        by: agent,
        role: "reply",
        at: created + (8 + i) * minute,
        text: resolution || "I’ll pull the invoice from our billing archive for you.",
      });
    return {
      ...base(),
      name,
      email: name.toLowerCase().replace(" ", ".") + "@example.com",
      code: String(4821 - i),
      subject: subjects[i],
      priority: [0, 1, 0, 1, 2, 2, 3, 2, 2, 1, 1, 2, 2, 3][i],
      channel: [0, 1, 3, 0, 2, 0, 1, 0, 1, 3, 0, 2, 0, 1][i],
      agent: i === 3 ? "" : agent,
      created,
      thread,
      resolved,
      resolution,
      csat: resolved ? [5, 5, 4, 5, 4][i - 9] : 0,
      value: i === 0 ? 128 : 40 + i * 18,
    };
  });
}
function firstResponse(r: Row) {
  return r.thread.find((msg) => msg.role === "reply")?.at;
}
function sla(r: Row, now: number) {
  const replied = firstResponse(r);
  const target = (replied ? cfg.resolutionMinutes : cfg.replyMinutes)[r.priority] * minute;
  const remaining = r.created + target - (r.resolved || now);
  const minutes = Math.ceil(Math.abs(remaining) / minute);
  const clock = (minutes >= 60 ? Math.floor(minutes / 60) + "h " : "") + (minutes % 60) + "m";
  const color =
    remaining <= 0 ? "var(--bad)" : remaining <= 30 * minute ? "var(--amber)" : "var(--good)";
  return { remaining, clock, color, replied, target };
}
function Due({ row, now, t }: { row: Row; now: number; t: Translate }) {
  const { remaining, clock, color } = sla(row, now);
  return row.resolved ? (
    <span className="due" style={{ color: "var(--good)" }}>
      <CheckCircle2 />
      {t("Resolved", "Resuelto")}
    </span>
  ) : (
    <span className="due" style={{ color }}>
      <Clock3 />
      {clock} {remaining <= 0 ? t("late", "tarde") : t("left", "rest.")}
    </span>
  );
}
function TicketForm({
  w,
  row,
  close,
  select,
}: {
  w: Workspace;
  row?: Row;
  close: () => void;
  select: (key: string) => void;
}) {
  const { t } = w;
  return (
    <Editor
      w={w}
      record={row}
      title={row ? t("Edit ticket", "Editar ticket") : t("New ticket", "Nuevo ticket")}
      close={close}
      submit={async (fd, custom) => {
        const name = field(fd, "name"),
          created = row?.created ?? Date.now();
        const existing = row ?? base();
        const ok = await w.save(
          {
            ...existing,
            custom,
            name,
            created,
            code:
              row?.code ??
              String(w.rows.reduce((max, r) => Math.max(max, Number(r.code) || 0), 0) + 1),
            email: field(fd, "email"),
            subject: field(fd, "subject"),
            priority: Number(field(fd, "priority")),
            channel: Number(field(fd, "channel")),
            agent: field(fd, "agent"),
            value: Number(field(fd, "value")),
            resolved: row?.resolved ?? 0,
            resolution: row?.resolution ?? "",
            csat: row?.csat ?? 0,
            thread: [
              { by: name, role: "customer", at: created, text: field(fd, "message") },
              ...(row?.thread.slice(1) ?? []),
            ],
          },
          row,
        );
        if (ok) select(existing.uid);
        return ok;
      }}
    >
      <label className="full">
        {t("Subject", "Asunto")}
        <input name="subject" required defaultValue={row?.subject} />
      </label>
      <label>
        {t("Customer", "Cliente")}
        <input name="name" required defaultValue={row?.name} />
      </label>
      <label>
        {t("Email", "Correo")}
        <input name="email" type="email" defaultValue={row?.email} />
      </label>
      <label>
        {t("Priority", "Prioridad")}
        <select name="priority" defaultValue={row?.priority ?? 2}>
          {priorities(t).map((v, i) => (
            <option value={i} key={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Channel", "Canal")}
        <select name="channel" defaultValue={row?.channel}>
          {channels(t).map((v, i) => (
            <option value={i} key={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Assignee", "Responsable")}
        <select name="agent" defaultValue={row?.agent}>
          <option value="">{t("Unassigned", "Sin asignar")}</option>
          {agentList(row).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        {t("Order value", "Valor del pedido")} ({cfg.currency})
        <input name="value" type="number" min="0" step="any" defaultValue={row?.value} />
      </label>
      <label className="full">
        {t("Initial message", "Mensaje inicial")}
        <textarea name="message" required defaultValue={row?.thread[0].text} />
      </label>
    </Editor>
  );
}
function Conversation({
  w,
  row,
  now,
  edit,
  back,
  draft,
  change,
}: {
  w: Workspace;
  row: Row;
  now: number;
  edit: () => void;
  back: () => void;
  draft: string;
  change: (v: string) => void;
}) {
  const { t, busy, save, locale } = w;
  const [role, setRole] = useState<Message["role"]>("reply");
  const [resolve, setResolve] = useState(false);
  const { remaining, target, color, replied } = sla(row, now);
  const Channel = icons[row.channel];
  const author = row.agent || mist.context.userDisplayName || t("Support", "Soporte");
  return (
    <article className="thread">
      <div className="threadTitle">
        <div className="line meta">
          <button className="back" onClick={back}>
            <ArrowLeft />
            {t("Queue", "Cola")}
          </button>
          <Channel size={15} />
          {channels(t)[row.channel]} · #{row.code}
          <span className="line">
            <i className="dot" style={{ color: priorityColors[row.priority] }} />
            {priorities(t)[row.priority]}
          </span>
          <IconButton icon={Pencil} title={t("Edit ticket", "Editar ticket")} onClick={edit} />
        </div>
        <h2>{row.subject}</h2>
        <div className="line wrap meta identity">
          {row.email} {row.value > 0 && " · " + w.money(row.value)}
          <button className="push" onClick={() => w.setPopup("lookup")}>
            <BookOpen />
            {t("Company Brain", "Cerebro de empresa")}
          </button>
        </div>
      </div>
      <div className="line wrap slaBar">
        <label className="line">
          <Avatar name={row.agent || "?"} hue={264} />
          <select
            aria-label={t("Assignee", "Responsable")}
            value={row.agent}
            disabled={busy}
            onChange={(e) => save({ ...row, agent: e.target.value }, row)}
          >
            <option value="">{t("Unassigned", "Sin asignar")}</option>
            {agentList(row).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        {!row.resolved && (
          <div className="timerGroup push">
            <div className="line meta">
              {replied
                ? t("Resolution SLA", "SLA de resolución")
                : t("First reply SLA", "SLA de respuesta")}
              <Due row={row} t={t} now={now} />
            </div>
            <div className="meter">
              <div
                style={{
                  width: Math.min(100, Math.max(0, 100 - (100 * remaining) / target)) + "%",
                  background: color,
                }}
              />
            </div>
          </div>
        )}
        <button
          className="outlineBtn"
          disabled={busy}
          onClick={() =>
            row.resolved
              ? save({ ...row, resolved: 0, resolution: "", csat: 0 }, row)
              : setResolve(true)
          }
        >
          <CheckCircle2 />
          {row.resolved ? t("Reopen", "Reabrir") : t("Resolve", "Resolver")}
        </button>
      </div>
      <div className="messages">
        {row.thread.map((message, i) => (
          <div className={"message " + message.role} key={i}>
            <Avatar name={message.by} hue={message.role === "customer" ? 184 : 264} />
            <div className="grow">
              <div className="line">
                <b>{message.by}</b>
                {message.role === "note" && <small>{t("Internal note", "Nota interna")}</small>}
                <small className="push">
                  {new Date(message.at).toLocaleString(locale, {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </small>
              </div>
              <p>{message.text}</p>
            </div>
          </div>
        ))}
      </div>
      {row.resolved ? (
        <div className="resolution">
          <h3>{t("Resolution", "Resolución")}</h3>
          <p>{row.resolution}</p>
          <label className="line">
            CSAT
            <select
              disabled={busy}
              value={row.csat}
              onChange={(e) => save({ ...row, csat: Number(e.target.value) }, row)}
            >
              {[0, 1, 2, 3, 4, 5].map((v) => (
                <option value={v} key={v}>
                  {v ? v + " / 5" : t("Unrated", "Sin calificar")}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <div className="compose">
          <div className="line wrap">
            <CornerUpLeft size={16} />
            <select
              aria-label={t("Message type", "Tipo de mensaje")}
              value={role}
              onChange={(e) => setRole(e.target.value as Message["role"])}
            >
              <option value="reply">{t("Reply", "Respuesta")}</option>
              <option value="note">{t("Internal note", "Nota interna")}</option>
              <option value="customer">{t("Customer", "Cliente")}</option>
            </select>
            {cfg.features.macros && (
              <select
                className="push"
                value=""
                aria-label={t("Macros", "Macros")}
                onChange={(e) =>
                  change(
                    [draft, cfg.macros[Number(e.target.value)].text[locale === "es" ? 1 : 0]]
                      .filter(Boolean)
                      .join("\n"),
                  )
                }
              >
                <option value="" disabled>
                  {t("Insert macro", "Usar macro")}
                </option>
                {cfg.macros.map((m, i) => (
                  <option value={i} key={i}>
                    {m.name[locale === "es" ? 1 : 0]}
                  </option>
                ))}
              </select>
            )}
          </div>
          <textarea
            aria-label={t("Message", "Mensaje")}
            value={draft}
            onChange={(e) => change(e.target.value)}
            placeholder={t("Write a message…", "Escribe un mensaje…")}
          />
          <div className="line">
            <small className="grow">
              {t("Saved to the ticket only", "Se guarda solo en el ticket")}
            </small>
            <button
              disabled={busy || !draft.trim()}
              className="primary"
              onClick={async () => {
                const msg = {
                  by: role === "customer" ? row.name : author,
                  at: Date.now(),
                  role,
                  text: draft.trim(),
                };
                if (await save({ ...row, thread: [...row.thread, msg] }, row)) change("");
              }}
            >
              <Bookmark />
              {role === "reply"
                ? t("Log reply", "Registrar respuesta")
                : t("Add message", "Añadir mensaje")}
            </button>
          </div>
        </div>
      )}
      {resolve && (
        <Modal
          title={t("Resolve ticket", "Resolver ticket")}
          close={() => setResolve(false)}
          error={w.error}
        >
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const resolution = field(new FormData(e.currentTarget), "resolution");
              if (resolution && (await save({ ...row, resolution, resolved: Date.now() }, row)))
                setResolve(false);
            }}
          >
            <label>
              {t("Resolution summary", "Resumen de resolución")}
              <textarea required name="resolution" />
            </label>
            <button disabled={busy} className="primary">
              {t("Mark resolved", "Marcar resuelto")}
            </button>
          </form>
        </Modal>
      )}
    </article>
  );
}
function Analytics({ w }: { w: Workspace }) {
  const { rows, t } = w;
  return (
    <section className="panel analytics">
      <h2>{t("Performance by assignee", "Rendimiento por responsable")}</h2>
      {[...new Set(rows.map((r) => r.agent))].map((agent) => {
        const team = rows.filter((r) => r.agent === agent);
        const solved = team.filter((r) => r.resolved).length;
        const replies = team.filter(firstResponse);
        const met = replies.filter(
          (r) => firstResponse(r)! - r.created <= cfg.replyMinutes[r.priority] * minute,
        ).length;
        return (
          <div key={agent} className="listRow">
            <Avatar name={agent || "?"} />
            <div className="grow">
              {agent || t("Unassigned", "Sin asignar")}
              <small>
                {solved}/{team.length} {t("resolved", "resueltos")}
              </small>
            </div>
            <div>
              {t("First response SLA", "SLA de respuesta")}{" "}
              <b>{replies.length ? Math.round((100 * met) / replies.length) + "%" : "—"}</b>
              <div className="meter">
                <div
                  style={{
                    width: (replies.length ? (100 * met) / replies.length : 0) + "%",
                    background: "var(--accent)",
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
      {!rows.length && <p className="empty">{t("No tickets", "Sin tickets")}</p>}
    </section>
  );
}
const allFilters = { q: "", priority: "", channel: "", agent: "" };
export default function App() {
  const w = useWorkspace();
  const { rows, t } = w;
  const [now, setNow] = useState(Date.now);
  const [tab, go] = useState("inbox");
  const [filters, setFilters] = useState(allFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [key, select] = useState("");
  const [editing, edit] = useState<Row | "new">();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  useEffect(() => {
    setNow(Date.now());
    const handle = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(handle);
  }, [rows]);
  const open = rows.filter((r) => !r.resolved);
  const replies = rows.filter(firstResponse);
  const ratings = rows.filter((r) => r.csat);
  const overdue = open.filter((r) => sla(r, now).remaining <= 0);
  const solved = tab === "resolved";
  const byDeadline = w.prefs.view === "sla";
  const queue = (solved ? rows.filter((r) => r.resolved) : open)
    .filter(
      (r) =>
        (!filters.priority || String(r.priority) === filters.priority) &&
        (!filters.channel || String(r.channel) === filters.channel) &&
        (!filters.agent || (r.agent || "-") === filters.agent) &&
        [r.code, r.name, r.email, r.subject]
          .join(" ")
          .toLowerCase()
          .includes(filters.q.toLowerCase()),
    )
    .sort((a, b) =>
      solved
        ? b.resolved - a.resolved
        : byDeadline
          ? sla(a, now).remaining - sla(b, now).remaining
          : b.thread.at(-1)!.at - a.thread.at(-1)!.at ||
            b.code.localeCompare(a.code, undefined, { numeric: true }),
    );
  const chosen = queue.find((r) => r.uid === key);
  const row = chosen ?? queue[0];
  const tabs: Tab[] = [
    ["inbox", t("Inbox", "Bandeja"), Inbox],
    ["resolved", t("Resolved", "Resueltos"), CheckCircle2],
  ];
  if (cfg.features.analytics)
    tabs.push(["analytics", t("Analytics", "Análisis"), ChartNoAxesColumn]);
  function reset(next: string) {
    go(next);
    setFilters(allFilters);
    select("");
  }
  function change(text: string) {
    if (row) setDrafts((old) => ({ ...old, [row.uid]: text }));
  }
  function filter(field: "priority" | "channel" | "agent", name: string, values: string[]) {
    return (
      <select
        key={field}
        aria-label={name}
        value={filters[field]}
        onChange={(e) => {
          setFilters({ ...filters, [field]: e.target.value });
          select("");
        }}
      >
        <option value="">{name}</option>
        {values.map((v, i) => (
          <option key={v} value={field === "agent" ? (i ? v : "-") : i}>
            {v}
          </option>
        ))}
      </select>
    );
  }
  const analytics = tab === "analytics";
  return (
    <Shell
      w={w}
      mark={LifeBuoy}
      tabs={tabs}
      current={tab}
      go={reset}
      lookup={
        <Lookup
          w={w}
          initial={row?.subject}
          useText={
            !analytics && row && !row.resolved
              ? (text) => change([drafts[row.uid], text].filter(Boolean).join("\n"))
              : undefined
          }
        />
      }
    >
      <div className={chosen ? "reading" : ""}>
        <div className="titleBar">
          <h1>
            {analytics
              ? t("Analytics", "Análisis")
              : solved
                ? t("Resolved tickets", "Resueltos")
                : t("Team inbox", "Bandeja de equipo")}
          </h1>
          <button className="primary" onClick={() => edit("new")}>
            <Plus />
            {t("New ticket", "Nuevo ticket")}
          </button>
        </div>
        <Stats
          data={[
            [
              MessagesSquare,
              t("Open tickets", "Tickets abiertos"),
              open.length,
              open.filter((r) => !r.agent).length + t(" unassigned", " sin asignar"),
            ],
            [
              AlarmClock,
              t("SLA breaches", "SLA vencidos"),
              <span style={{ color: "var(--bad)" }}>{overdue.length}</span>,
              open.filter((r) => {
                const left = sla(r, now).remaining;
                return left > 0 && left <= 30 * minute;
              }).length + t(" due soon", " por vencer"),
            ],
            [
              Timer,
              t("First response", "Primera respuesta"),
              replies.length
                ? Math.round(
                    replies.reduce((sum, r) => sum + firstResponse(r)! - r.created, 0) /
                      replies.length /
                      minute,
                  ) + "m"
                : "—",
              t("Average", "Promedio"),
            ],
            [
              Star,
              t("Satisfaction", "Satisfacción"),
              ratings.length
                ? (ratings.reduce((sum, r) => sum + r.csat, 0) / ratings.length).toLocaleString(
                    w.locale,
                    { maximumFractionDigits: 1 },
                  ) + " / 5"
                : "—",
              ratings.length + t(" ratings", " opiniones"),
            ],
          ]}
        />
        {analytics ? (
          <Analytics w={w} />
        ) : (
          <div className="panel desk">
            <section className="queue">
              <div className="tools">
                <div className="line">
                  <SearchBox
                    value={filters.q}
                    onChange={(q) => {
                      setFilters({ ...filters, q });
                      select("");
                    }}
                    label={t("Search tickets", "Buscar tickets")}
                  />
                  <button
                    className="outlineBtn"
                    aria-expanded={showFilters}
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    <SlidersHorizontal />
                    {t("Filters", "Filtros")}
                    {(filters.agent || filters.priority || filters.channel) && " •"}
                  </button>
                </div>
                {showFilters && (
                  <div className="line wrap filters">
                    {filter("priority", t("Priority", "Prioridad"), priorities(t))}
                    {filter("channel", t("Channel", "Canal"), channels(t))}
                    {filter("agent", t("Assignee", "Responsable"), [
                      t("Unassigned", "Sin asignar"),
                      ...new Set([...cfg.agents, ...rows.map((r) => r.agent).filter(Boolean)]),
                    ])}
                    {!solved && (
                      <select
                        aria-label={t("Sort by", "Ordenar por")}
                        value={byDeadline ? "sla" : "latest"}
                        onChange={(e) => {
                          w.prefer({ view: e.target.value });
                          select("");
                        }}
                      >
                        <option value="latest">{t("Latest activity", "Actividad reciente")}</option>
                        <option value="sla">{t("SLA deadline", "Vencimiento SLA")}</option>
                      </select>
                    )}
                    <button onClick={() => setFilters(allFilters)}>
                      {t("Reset", "Restablecer")}
                    </button>
                  </div>
                )}
              </div>
              {queue.map((ticket, i) => {
                const Icon = icons[ticket.channel];
                return (
                  <button
                    key={ticket.id}
                    className="ticket"
                    aria-pressed={row === ticket}
                    onClick={() => select(ticket.uid)}
                  >
                    <Avatar name={ticket.name} hue={[184, 250, 30, 332, 210, 146][i % 6]} />
                    <span className="grow">
                      <span className="line">
                        <b>{ticket.name}</b>
                        <small className="push">#{ticket.code}</small>
                      </span>
                      <span className="subject">{ticket.subject}</span>
                      <span className="line meta">
                        <Icon />
                        <i className="dot" style={{ color: priorityColors[ticket.priority] }} />
                        {priorities(t)[ticket.priority]}
                        <Due row={ticket} now={now} t={t} />
                      </span>
                    </span>
                  </button>
                );
              })}
              {!queue.length && <p className="empty">{t("No matches", "Sin resultados")}</p>}
            </section>
            {row ? (
              <Conversation
                key={row.id}
                w={w}
                row={row}
                now={now}
                edit={() => edit(row)}
                back={() => select("")}
                draft={drafts[row.uid] ?? ""}
                change={change}
              />
            ) : (
              <div className="empty blankThread">
                <Inbox size={32} />
                <p>{t("No tickets here", "Sin tickets")}</p>
              </div>
            )}
          </div>
        )}
      </div>
      {editing && (
        <TicketForm
          w={w}
          row={editing === "new" ? undefined : editing}
          close={() => edit(undefined)}
          select={(id) => {
            reset(editing !== "new" && editing.resolved ? "resolved" : "inbox");
            select(id);
          }}
        />
      )}
    </Shell>
  );
}
const styles = `
main{
 --paper:#fff;--canvas:#f6f7f9;--stroke:#e1e5ec;--soft:#f1f3f7;--ink:#19202e;--muted:#626e81;--faint:#8994a5;--bad:#c63546;--good:#008766;--amber:#ba6a08;--blue:#2672db;--violet:#8651cc;
 --accent:var(--brand);--wash:color-mix(in srgb,var(--accent) 8%,var(--paper));--shadow:0 1px 2px #151f3210;
 background:var(--canvas);color:var(--ink);min-height:100dvh;font:500 14px/1.5 Manrope,system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;letter-spacing:-.015em
}
.dark main{
 --paper:#191c23;--canvas:#101218;--stroke:#303641;--soft:#222731;--ink:#f2f5fc;--muted:#a5afc1;--faint:#96a1b5;--bad:#ff838f;--good:#49d6ac;--amber:#f7b454;--blue:#76aaff;--violet:#b594ff;--accent:color-mix(in srgb,var(--brand) 51%,white);--shadow:0 1px 2px #0003
}
main *{min-width:0}
button,select,a{cursor:pointer}
button{display:inline-flex;align-items:center;justify-content:center;gap:7px;color:inherit;font-weight:700;line-height:1.35;transition:background .14s,border-color .14s}
button:disabled{cursor:default;opacity:.5}
button svg{width:16px;height:16px;flex:none}
button:hover:not(:disabled){color:var(--accent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
svg{flex:none;vertical-align:middle}
.frame{width:min(100%,1600px);margin:auto;padding-inline:clamp(22px,3.1vw,56px)}
.content{padding-block:30px 56px}
header{background:var(--paper);border-bottom:1px solid var(--stroke)}
.mast,.wordmark,nav,.line,.actions,.titleBar,.toolbar,.figures,.segment{display:flex;align-items:center;gap:10px}
.mast{min-height:70px;gap:clamp(18px,4vw,70px)}
.wordmark{font-size:20px;font-weight:800;letter-spacing:-.055em;line-height:1.15}
.wordmark span{height:34px;width:34px;display:grid;place-items:center;background:var(--brand);color:white;border-radius:10px;flex:none}
nav{align-self:stretch;gap:24px}
nav button{position:relative;color:var(--muted);font-size:13px;align-self:stretch;white-space:nowrap}
nav button[aria-current]{color:var(--accent)}
nav button[aria-current]:after{content:"";position:absolute;inset:auto 0 -1px;height:3px;border-radius:3px;background:var(--accent)}
.utilities{gap:3px;margin-left:auto}
.separator{height:21px;width:1px;background:var(--stroke);margin:0 7px}
.iconBtn{height:34px;width:34px;border-radius:8px;color:var(--muted);font-size:12px;flex:none}
.iconBtn svg{width:18px;height:18px}
.iconBtn:hover{background:var(--soft)}
.avatar{flex:none;border-radius:50%;width:34px;height:34px;display:inline-grid;place-items:center;background:color-mix(in srgb,var(--tone) 14%,var(--paper));color:color-mix(in srgb,var(--tone) 65%,var(--ink));font-size:12px;font-weight:800;letter-spacing:0}
.utilities .avatar{margin-left:10px}
.push{margin-left:auto}
.grow{flex:1}
.wrap,.actions,.titleBar,.toolbar{flex-wrap:wrap}
.stack{display:grid;gap:14px}
h1,h2,h3{line-height:1.26;letter-spacing:-.043em;font-weight:800}
h1{font-size:29px}h2{font-size:20px}h3{font-size:16px;letter-spacing:-.025em}
.titleBar{justify-content:space-between;margin-bottom:22px}
small,.meta{font-size:12px;color:var(--muted);font-weight:600}
.meta{font-size:13px;gap:7px}
.primary,.outlineBtn,.danger{padding:9px 14px;min-height:38px;font-size:13px;border-radius:8px;border:1px solid var(--stroke);background:var(--paper);box-shadow:var(--shadow)}
.primary,.primary:hover:not(:disabled){background:var(--brand);color:#fff;border-color:transparent}
.primary:hover:not(:disabled){filter:brightness(1.09)}
.danger,.danger:hover:not(:disabled){color:var(--bad)}
.outlineBtn:hover:not(:disabled){border-color:var(--accent)}
.stats,.panel{background:var(--paper);border:1px solid var(--stroke);border-radius:13px;box-shadow:var(--shadow)}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:24px;padding-block:18px}
.metric{padding-inline:clamp(14px,1.7vw,28px);display:flex;flex-direction:column;justify-content:center;gap:5px}
.metric+.metric{border-left:1px solid var(--stroke)}
.metric svg{color:var(--accent)}
.figures{gap:11px;flex-wrap:wrap}
.figures strong{font-size:27px;font-weight:800;letter-spacing:-.05em;line-height:1.3}
.toolbar{margin-bottom:17px;gap:10px}
.segment{background:var(--soft);border:1px solid var(--stroke);border-radius:9px;padding:3px;gap:2px;width:max-content;max-width:100%}
.segment button{flex:auto;font-size:13px;color:var(--muted);padding:6px 12px;min-height:30px;border-radius:6px;border:1px solid transparent}
.segment [aria-pressed=true]{background:var(--paper);color:var(--ink);box-shadow:var(--shadow);border-color:var(--stroke)}
input:not([type=checkbox],[type=file]),textarea,select,.searchBox{border:1px solid var(--stroke);background:var(--paper);border-radius:8px;padding:8px 11px;min-height:38px;font-size:13px;color:var(--ink);font-weight:600}
select{padding-right:8px}
.searchBox{display:flex;align-items:center;gap:9px;width:270px;max-width:100%;color:var(--muted);padding:0 11px}
.searchBox input[type=search]{border:0;min-height:36px;padding:0;width:100%;outline:none}
.searchBox:focus-within{box-shadow:0 0 0 2px var(--accent)}
input::placeholder,textarea::placeholder{color:var(--faint)}
label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:700}
input[type=checkbox]{accent-color:var(--accent);width:17px;height:17px}
textarea{resize:vertical;min-height:84px;width:100%}
dialog{background:var(--paper);color:var(--ink);padding:22px 24px 24px;border-radius:16px;box-shadow:0 20px 80px #0003;margin:auto;width:min(530px,94vw);max-height:92dvh;overflow-y:auto}
dialog.bigDialog{width:min(670px,94vw)}
dialog::backdrop{background:#0e172859;backdrop-filter:blur(3px)}
.modalTitle{justify-content:space-between;margin-bottom:18px}
.actions{margin-top:21px}
.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.full{grid-column:1/-1}
[role=alert]{color:var(--bad);background:color-mix(in srgb,var(--bad) 8%,var(--paper));padding:12px;margin-bottom:12px;border-radius:9px}
.demoHint{margin-bottom:12px;font-size:12px;color:var(--muted)}
.result{background:var(--soft);border-radius:9px;padding:14px}
pre{white-space:pre-wrap;font:inherit;margin:6px 0 12px}
.empty{text-align:center;color:var(--muted);padding:36px 12px}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:currentColor;flex:none}
.listRow{width:100%;justify-content:flex-start;text-align:left;gap:14px;display:flex;padding:16px 20px;align-items:center;font-size:14px}
.listRow+.listRow{border-top:1px solid var(--stroke)}
.listRow:hover{background:var(--wash)}
.listRow small{display:block;margin-top:4px}
@media(max-width:1020px){
 .mast{flex-wrap:wrap;gap:0;padding-top:11px}
 nav{order:3;width:100%;height:46px}
 .metric .figures{gap:4px}.figures small{width:100%}
}
@media(max-width:670px){
 .frame{padding-inline:16px}.mast{padding-inline:15px;padding-top:8px}
 .wordmark{font-size:17px;gap:7px;max-width:calc(100% - 183px)}
 .wordmark span{width:29px;height:29px;border-radius:8px}
 .utilities .avatar,.separator{display:none}
 .utilities{gap:0}.utilities .iconBtn{height:40px;width:36px}
 nav{justify-content:space-between;gap:5px;height:45px}
 nav button{font-size:12px;gap:5px}
 nav button svg{width:15px;height:15px}
 .content{padding-block:21px 44px}
 h1{font-size:23px}h2{font-size:18px}
 .titleBar{margin-bottom:17px;gap:8px}
 .primary,.outlineBtn,.danger{padding:9px 11px;min-height:40px;font-size:12px;gap:5px}
 .stats{grid-template-columns:1fr 1fr;padding:0;margin-bottom:18px}
 .metric{padding:12px 14px;gap:4px}.metric:nth-child(odd){border-left:0}
 .metric:nth-child(n+3){border-top:1px solid var(--stroke)}
 .metric .meta{font-size:12px}.figures strong{font-size:23px}.figures small{display:none}
 .toolbar{gap:8px;margin-bottom:14px}
 .toolbar .searchBox{flex:1 1 140px}
 .segment button{padding:7px 10px}
 dialog{padding:16px}
 .fields{gap:12px}
 .fields>*{grid-column:1/-1}
 .listRow{padding:14px;gap:10px;font-size:13px;flex-wrap:wrap}
}
@media(max-width:365px){nav button svg{display:none}.utilities .iconBtn{width:33px}.wordmark{max-width:calc(100% - 166px)}}
@media print{
 html,body,main{color-scheme:light!important;background:white!important;color:black!important}
 header,.content,.modalTitle,.noPrint{display:none!important}
 dialog[open]{position:static;display:block;overflow:visible;box-shadow:none;border:0;max-height:none;width:100%;color:black;background:white;--muted:#414757;--stroke:#bbb;--paper:#fff;--ink:black}
 dialog::backdrop{background:none;backdrop-filter:none}
}

.desk{display:grid;grid-template-columns:minmax(330px,33%) minmax(0,1fr);overflow:clip;align-items:start}
.queue{border-right:1px solid var(--stroke);max-height:max(640px,calc(100dvh - 310px));overflow:auto;overscroll-behavior:contain}
.tools{padding:16px;position:sticky;top:0;background:var(--paper);z-index:1}
.tools .searchBox{flex:1}
.filters{margin-top:12px;font-size:12px}
.filters select{font-size:12px;padding:6px;flex:1 1 95px}
.ticket{text-align:left;display:flex;align-items:start;width:100%;border-top:1px solid var(--stroke);padding:17px 20px;gap:13px;font-size:14px}
.ticket[aria-pressed=true]{box-shadow:inset 3px 0 var(--accent);background:var(--wash)}
.ticket:hover{background:var(--soft)}
.ticket .meta{font-size:12px;margin-top:10px}
.ticket .meta>svg{margin-right:3px}
.ticket .dot{width:6px;height:6px}
.subject{display:block;margin-top:5px;font-size:13px;font-weight:600;color:var(--muted)}
.due{display:flex;align-items:center;gap:4px;font-weight:800;font-size:12px;margin-left:auto}
.due svg,.ticket svg{width:14px;height:14px}
.thread{padding:22px 28px 26px}
.threadTitle .iconBtn{margin-left:auto}
.threadTitle h2{font-size:23px;margin:5px 0 10px}
.identity button{color:var(--accent)}
.slaBar{border-block:1px solid var(--stroke);padding:13px 0;margin:19px 0 20px;gap:16px}
.slaBar label{flex-direction:row}
.slaBar .avatar{height:29px;width:29px}
.slaBar select,.compose select{border:0;padding:4px;font-size:13px;min-height:30px}
.timerGroup .meta{font-size:12px;gap:16px}
.meter{margin-top:6px;background:var(--soft);border-radius:4px;overflow:hidden;height:4px}
.meter div{height:100%}
.messages{display:grid;gap:19px;max-height:50vh;overflow:auto}
.message{display:flex;gap:12px;font-size:14px}
.message p,.resolution p{margin-top:6px;white-space:pre-wrap;line-height:1.65;color:color-mix(in srgb,var(--ink) 86%,var(--muted))}
.message .line{font-size:13px;flex-wrap:wrap}
.reply,.note,.resolution{background:var(--wash);border-radius:10px;padding:15px}
.note{background:color-mix(in srgb,var(--amber) 8%,var(--paper))}
.compose{border:1px solid var(--stroke);border-radius:12px;padding:10px 14px 14px;margin-top:23px}
.compose textarea{border:0;padding:9px 0;font-weight:500;outline:none;min-height:70px}
.compose:focus-within{border-color:var(--accent)}
.compose select.push{color:var(--accent)}
.resolution{margin-top:18px}.resolution label{flex-direction:row;margin-top:10px}
.analytics h2{padding:20px}
.back{display:none}.blankThread{margin:auto}
@media(max-width:1020px){.thread{padding:17px}.ticket{padding:14px}.timerGroup{margin-left:0}.slaBar{gap:9px}}
@media(max-width:800px){
 .desk{display:block}.queue{border:0;max-height:none}
 .thread,.blankThread,.reading .queue,.reading .stats,.reading .titleBar{display:none}
 .reading .thread{display:block}.back{display:flex;color:var(--accent)}
 .ticket[aria-pressed=true]{background:var(--paper);box-shadow:none}
 .threadTitle h2{font-size:20px}.threadTitle .meta{flex-wrap:wrap}
 .identity button{margin-left:0}.timerGroup{order:3;width:100%}.slaBar{justify-content:space-between}
 .message{gap:8px}.message .avatar{width:27px;height:27px;font-size:11px}
 .message p{font-size:13px}.compose{padding:8px}.compose select{font-size:12px}
 .compose small{font-size:11px}.compose .primary{max-width:60%}
 .analytics .listRow{flex-direction:column;align-items:flex-start}
}
`;
