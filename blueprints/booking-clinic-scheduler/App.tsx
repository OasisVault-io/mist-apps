/** Fork here. Choose the viewer's locale ('auto'), 'en' or 'es'.
 * Hours set the utilization denominator and default grid. Providers are
 * stored by name. Keep names, field keys and table stable after launch.
 * Connector bindings are read-only. Never put credentials in params.
 */
const COMPANY_CONFIG = {
  companyName: "Juniper",
  accent: "#087763",
  locale: "auto" as "auto" | Locale,
  currency: "USD",
  table: "clinic",
  features: { demo: true, connectors: true, week: true, print: true },
  providers: ["Elena Ortiz", "Aidan Brooks", "Maya Chen", "Julian Reed"],
  opens: 8,
  closes: 18,
  customFields: [{ key: "location", en: "Location", es: "Ubicación" }],
  connectorBindings: [
    { name: "Google Calendar", connector: "google_calendar", action: "list_events", param: "q" },
    { name: "Outlook Calendar", connector: "outlook", action: "list_events" },
    { name: "Stripe", connector: "stripe", action: "customers", param: "email" },
    { name: "Gmail", connector: "gmail", action: "search", param: "q" },
    { name: "Outlook", connector: "outlook", action: "search_messages", param: "search" },
  ],
};
import {
  CalendarDays,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Users,
  Printer,
  HeartPulse,
  Wallet,
  Percent,
  CircleCheck,
  CalendarClock,
  CalendarX,
  UserCheck,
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
type Client = { kind: "client"; name: string; contact: string; notes: string };
type Terms = { price: number; duration: number; deposit: number };
type Service = Terms & { kind: "service"; name: string };
type Appointment = Terms & {
  kind: "visit";
  clientId: string;
  clientName: string;
  serviceId: string;
  serviceName: string;
  date: string;
  start: number;
  provider: string;
  status: number;
  notes: string;
  paid: number;
};
type Payload = Client | Service | Appointment;
type Visit = Row & Appointment;
type Person = Row & Client;
type Offering = Row & Service;
const states = (t: Translate) => [
  t("Booked", "Reservada"),
  t("Checked in", "En consulta"),
  t("Completed", "Completada"),
  t("Canceled", "Cancelada"),
];
const hues = [163, 224, 267, 26, 338, 190];
function hue(provider: string) {
  return hues[Math.max(0, cfg.providers.indexOf(provider)) % hues.length];
}
function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function atNoon(date: string) {
  return new Date(date + "T12:00:00");
}
function shift(date: string, n: number) {
  const d = atNoon(date);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
function hhmm(minutes: number) {
  return (
    String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0")
  );
}
function formatDate(date: string, locale: Locale) {
  return atNoon(date).toLocaleDateString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
function validPayload(o: Record<string, unknown>) {
  if (o.kind === "client") return strings(o, ["name", "notes", "contact"]) && !!o.name;
  if (
    !Number.isInteger(o.duration) ||
    Number(o.duration) <= 0 ||
    typeof o.price !== "number" ||
    !Number.isFinite(o.price) ||
    o.price < 0 ||
    typeof o.deposit !== "number" ||
    o.deposit < 0 ||
    o.deposit > o.price
  )
    return false;
  if (o.kind === "service") return typeof o.name === "string" && !!o.name;
  return (
    o.kind === "visit" &&
    strings(o, ["clientId", "clientName", "serviceId", "serviceName", "notes", "provider"]) &&
    !!o.provider &&
    typeof o.date === "string" &&
    dateKey(atNoon(o.date)) === o.date &&
    Number.isInteger(o.start) &&
    Number(o.start) >= 0 &&
    Number(o.start) + Number(o.duration) <= 1440 &&
    [0, 1, 2, 3].some((n) => n === o.status) &&
    typeof o.paid === "number" &&
    Number.isFinite(o.paid) &&
    o.paid >= 0
  );
}
function samples(): Entry[] {
  const timestamp = new Date();
  const today = dateKey(timestamp);
  const now = timestamp.getHours() * 60 + timestamp.getMinutes();
  const clients = [
    "Nora Ellis",
    "Hugo Reyes",
    "Olivia Sun",
    "Alex Grant",
    "Isabel Cruz",
    "Emil Novak",
    "Camila Watts",
    "Henry Bell",
    "Lena Santos",
    "Iris Vega",
    "Sam Miller",
    "Ari Kim",
    "Quinn Park",
    "Adrian Yu",
    "Mila Jones",
    "Diego Torres",
  ].map((name, i) => ({
    ...base(),
    kind: "client" as const,
    name,
    contact: name.toLowerCase().replace(" ", ".") + "@example.com",
    notes: [
      "Prefers morning appointments.",
      "Confirm by email.",
      "First visit.",
      "Requests a printed receipt.",
    ][i % 4],
  }));
  const services = [
    "Initial consultation",
    "Follow-up visit",
    "Mobility session",
    "Wellness review",
    "Therapy session",
  ].map((name, i) => ({
    ...base(),
    kind: "service" as const,
    name,
    duration: [60, 45, 60, 45, 90][i],
    price: [160, 90, 120, 105, 185][i],
    deposit: [40, 0, 30, 20, 45][i],
  }));
  const visits: Entry[] = [];
  for (let day = -6; day <= 6; day++) {
    const times = [
      [480, 570, 660, 795, 930],
      [510, 600, 705, 840, 990],
      [480, 555, 675, 780, 915],
      [525, 630, 720, 855, 960],
    ];
    cfg.providers.forEach((provider, col) => {
      const slots = times[col % 4];
      slots.forEach((start, i) => {
        if (day !== 0 && (i + col + day) % 3 === 0) return;
        const client = clients[(i + col * 4 + day + clients.length) % clients.length];
        const service =
          services[
            [
              [0, 2, 4, 1, 0],
              [1, 0, 2, 3, 1],
              [2, 1, 0, 3, 4],
              [3, 2, 1, 0, 1],
            ][col % 4][i]
          ];
        const status =
          day < 0 || (day === 0 && start + service.duration <= now)
            ? 2
            : day === 0 && start <= now
              ? 1
              : 0;
        visits.push({
          ...base(),
          kind: "visit",
          clientId: client.uid,
          clientName: client.name,
          serviceId: service.uid,
          serviceName: service.name,
          date: shift(today, day),
          start,
          provider,
          status,
          notes: status === 2 ? "Session complete. Follow-up requested in four weeks." : "",
          paid: status === 2 ? service.price : service.deposit,
          price: service.price,
          duration: service.duration,
          deposit: service.deposit,
        });
      });
    });
  }
  return [...clients, ...services, ...visits];
}
function directory(rows: Row[]) {
  return {
    clients: rows
      .filter((r): r is Person => r.kind === "client")
      .sort((a, b) => a.name.localeCompare(b.name)),
    services: rows
      .filter((r): r is Offering => r.kind === "service")
      .sort((a, b) => a.name.localeCompare(b.name)),
    visits: rows
      .filter((r): r is Visit => r.kind === "visit")
      .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start),
  };
}
type Edit = Row | "visit" | "client" | "service";
type Slot = { date: string; provider: string; start: number };
function AppointmentForm({
  w,
  slot,
  visit,
  close,
  after,
}: {
  w: Workspace;
  slot: Slot;
  visit?: Visit;
  close: () => void;
  after: (date: string) => void;
}) {
  const { clients, services, visits } = directory(w.rows);
  const { t } = w;
  const [serviceId, setService] = useState(visit?.serviceId ?? services[0]?.uid);
  // Preserve the original terms when editing a historical booking.
  const service =
    visit && visit.serviceId === serviceId ? visit : services.find((r) => r.uid === serviceId);
  if (!service || (!clients.length && !visit))
    return (
      <Modal title={t("New appointment", "Nueva cita")} close={close}>
        <p>
          {t(
            "Add a client and service in their tabs before booking.",
            "Agrega un cliente y un servicio en sus pestañas antes de reservar.",
          )}
        </p>
      </Modal>
    );
  return (
    <Editor
      w={w}
      record={visit}
      title={visit ? t("Edit appointment", "Editar cita") : t("New appointment", "Nueva cita")}
      close={close}
      submit={async (fd, custom) => {
        const clientId = field(fd, "client");
        const clientName = clients.find((r) => r.uid === clientId)?.name ?? visit?.clientName;
        if (!clientName) return false;
        const provider = field(fd, "provider"),
          date = field(fd, "date");
        const [hours, minutes] = field(fd, "time").split(":").map(Number);
        const start = hours * 60 + minutes;
        const { duration, price, deposit } = service;
        const status = visit?.status === 3 ? 0 : (visit?.status ?? 0);
        if (start + duration > 1440)
          throw Error(
            t("The visit must end by midnight.", "La cita debe terminar antes de medianoche."),
          );
        if (
          visits.some(
            (v) =>
              v.id !== visit?.id &&
              v.status !== 3 &&
              v.date === date &&
              (v.provider === provider || v.clientId === clientId) &&
              start < v.start + v.duration &&
              v.start < start + duration,
          )
        )
          throw Error(
            t(
              "The provider or client is already booked at this time.",
              "El profesional o cliente ya tiene una cita a esta hora.",
            ),
          );
        const ok = await w.save(
          {
            ...(visit ?? base()),
            custom,
            kind: "visit",
            clientId,
            clientName,
            serviceId: service.kind === "visit" ? service.serviceId : service.uid,
            serviceName: service.kind === "visit" ? service.serviceName : service.name,
            date,
            start,
            provider,
            duration,
            price,
            deposit,
            status,
            notes: field(fd, "notes"),
            paid: Number(field(fd, "paid")),
          },
          visit,
        );
        if (ok) after(date);
        return ok;
      }}
    >
      <label className="full">
        {t("Client", "Cliente")}
        <select name="client" required defaultValue={visit?.clientId}>
          {visit && !clients.some((c) => c.uid === visit.clientId) && (
            <option value={visit.clientId}>{visit.clientName}</option>
          )}
          {clients.map((c) => (
            <option key={c.uid} value={c.uid}>
              {c.name} · {c.contact}
            </option>
          ))}
        </select>
      </label>
      <label className="full">
        {t("Service", "Servicio")}
        <select
          name="service"
          required
          value={serviceId}
          onChange={(e) => setService(e.target.value)}
        >
          {visit && !services.some((s) => s.uid === visit.serviceId) && (
            <option value={visit.serviceId}>{visit.serviceName}</option>
          )}
          {services.map((s) => (
            <option key={s.uid} value={s.uid}>
              {s.name}
            </option>
          ))}
        </select>
        <small>
          {service.duration} min · {w.money(service.price)} · {t("Deposit", "Anticipo")}{" "}
          {w.money(service.deposit)}
        </small>
      </label>
      <label>
        {t("Date", "Fecha")}
        <input type="date" name="date" required defaultValue={visit?.date ?? slot.date} />
      </label>
      <label>
        {t("Start", "Inicio")}
        <input type="time" name="time" required defaultValue={hhmm(visit?.start ?? slot.start)} />
      </label>
      <label>
        {t("Provider", "Profesional")}
        <select name="provider" defaultValue={visit?.provider ?? slot.provider}>
          {[...new Set([...cfg.providers, ...(visit ? [visit.provider] : [])])].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        {t("Paid to date", "Pagado a la fecha")} ({cfg.currency})
        <input name="paid" type="number" min="0" step="any" defaultValue={visit?.paid ?? 0} />
      </label>
      <label className="full">
        {t("Visit notes", "Notas de la visita")}
        <textarea name="notes" defaultValue={visit?.notes} />
      </label>
      {visit?.status === 3 && (
        <p className="full">
          {t(
            "Saving will rebook this canceled appointment.",
            "Guardar reactivará la cita cancelada.",
          )}
        </p>
      )}
    </Editor>
  );
}
function CatalogForm({ w, edit, close }: { w: Workspace; edit: Edit; close: () => void }) {
  const r = typeof edit === "string" ? undefined : edit;
  const client = edit === "client" || r?.kind === "client";
  const { t } = w;
  const person = r?.kind === "client" ? r : undefined;
  const service = r?.kind === "service" ? r : undefined;
  return (
    <Editor
      w={w}
      record={r}
      close={close}
      title={
        client
          ? t("Client profile", "Perfil del cliente")
          : t("Service details", "Detalles del servicio")
      }
      submit={async (fd, custom) => {
        const name = field(fd, "name");
        const common = { ...(r ?? base()), custom, name };
        if (client)
          return w.save(
            { ...common, kind: "client", contact: field(fd, "contact"), notes: field(fd, "notes") },
            r,
          );
        const price = Number(field(fd, "price")),
          deposit = Number(field(fd, "deposit"));
        if (deposit > price)
          throw Error(t("Deposit exceeds price.", "El anticipo supera el precio."));
        return w.save(
          { ...common, kind: "service", price, deposit, duration: Number(field(fd, "duration")) },
          r,
        );
      }}
    >
      <label className="full">
        {t("Name", "Nombre")}
        <input required name="name" defaultValue={person?.name ?? service?.name} />
      </label>
      {client ? (
        <>
          <label className="full">
            {t("Phone or email", "Teléfono o correo")}
            <input name="contact" defaultValue={person?.contact} />
          </label>
          <label className="full">
            {t("Notes", "Notas")}
            <textarea name="notes" defaultValue={person?.notes} />
          </label>
        </>
      ) : (
        <>
          <label>
            {t("Duration (min)", "Duración (min)")}
            <input
              type="number"
              name="duration"
              min="1"
              required
              defaultValue={service?.duration}
            />
          </label>
          <label>
            {t("Price", "Precio")} ({cfg.currency})
            <input
              type="number"
              name="price"
              min="0"
              step="any"
              required
              defaultValue={service?.price}
            />
          </label>
          <label>
            {t("Deposit", "Anticipo")} ({cfg.currency})
            <input
              type="number"
              name="deposit"
              min="0"
              step="any"
              defaultValue={service?.deposit}
            />
          </label>
        </>
      )}
    </Editor>
  );
}
function VisitDialog({
  w,
  v,
  close,
  edit,
}: {
  w: Workspace;
  v: Visit;
  close: () => void;
  edit: () => void;
}) {
  const { t, money, busy } = w;
  const change = (status: number) => w.save({ ...v, status }, v);
  const completed = v.status === 2;
  const title = completed ? t("Receipt", "Recibo") : t("Appointment", "Cita");
  return (
    <Modal title={title} close={close} error={w.error}>
      <article id="appointment-summary" className="slip">
        <div className="line">
          <h3>{cfg.companyName}</h3>
          <b className="push">{states(t)[v.status]}</b>
        </div>
        <h2>{v.clientName}</h2>
        <p>
          {v.serviceName} · {v.provider}
        </p>
        <p>
          {atNoon(v.date).toLocaleDateString(w.locale, { dateStyle: "long" })} · {hhmm(v.start)} –{" "}
          {hhmm(v.start + v.duration)}
        </p>
        <div className="charges">
          <div>
            {t("Service price", "Precio del servicio")}
            <b>{money(v.price)}</b>
          </div>
          <div>
            {t("Required deposit", "Anticipo requerido")}
            <b>{money(v.deposit)}</b>
          </div>
          <div>
            {t("Paid", "Pagado")}
            <b>{money(v.paid)}</b>
          </div>
          {v.status !== 3 && (
            <div>
              {t("Balance", "Saldo")}
              <b>{money(v.price - v.paid)}</b>
            </div>
          )}
        </div>
      </article>
      <div className="stack noPrint">
        {v.notes && (
          <div className="result">
            <b>{t("Visit notes", "Notas de la visita")}</b>
            <p>{v.notes}</p>
          </div>
        )}
        <div className="line wrap">
          {v.status === 0 && (
            <button disabled={busy} className="primary" onClick={() => change(1)}>
              <UserCheck />
              {t("Check in", "Registrar llegada")}
            </button>
          )}
          {v.status < 2 && (
            <button
              disabled={busy}
              className={v.status === 1 ? "primary" : "outlineBtn"}
              onClick={() => change(2)}
            >
              <CircleCheck />
              {t("Complete", "Completar")}
            </button>
          )}
          {v.status < 2 && (
            <button disabled={busy} className="danger" onClick={() => change(3)}>
              <CalendarX />
              {t("Cancel visit", "Cancelar cita")}
            </button>
          )}
          {completed && (
            <button disabled={busy} className="outlineBtn" onClick={() => change(0)}>
              {t("Reopen", "Reabrir")}
            </button>
          )}
        </div>
        <div className="line wrap">
          <button className="outlineBtn" onClick={edit}>
            <CalendarClock />
            {completed ? t("Edit", "Editar") : t("Edit / reschedule", "Editar / reprogramar")}
          </button>
          {cfg.features.print && (
            <button
              className="outlineBtn"
              onClick={() => {
                if (window.self === window.top) {
                  window.print();
                  return;
                }
                // The Mist viewer permits downloads, but omits allow-modals (including print).
                const article = document.getElementById("appointment-summary")!.outerHTML;
                download(
                  "visit-" + v.date + ".html",
                  '<!doctype html><html lang="' +
                    w.locale +
                    '"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' +
                    title +
                    "</title><style>body{font:16px/1.5 system-ui;color:#172234;max-width:36rem;margin:6% auto;padding:20px;overflow-wrap:anywhere}.line,.charges div{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ddd;padding:10px 0}</style><h1>" +
                    title +
                    "</h1>" +
                    article +
                    "</html>",
                  "text/html",
                );
              }}
            >
              <Printer />
              {window.self !== window.top
                ? t("Download printable copy", "Descargar para imprimir")
                : completed
                  ? t("Print receipt", "Imprimir recibo")
                  : t("Print", "Imprimir")}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
function Directory({
  w,
  people,
  edit,
  view,
}: {
  w: Workspace;
  people: boolean;
  edit: (e: Edit) => void;
  view: (id: string) => void;
}) {
  const { clients, services, visits } = directory(w.rows);
  const { t, money } = w;
  const [q, search] = useState("");
  const [person, setPerson] = useState<Person>();
  const entries = (people ? clients : services).filter((r) =>
    (r.name + " " + (r.kind === "client" ? r.contact : "")).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="titleBar">
        <h1>{people ? t("Clients", "Clientes") : t("Services", "Servicios")}</h1>
        <button className="primary" onClick={() => edit(people ? "client" : "service")}>
          <Plus />
          {people ? t("New client", "Nuevo cliente") : t("New service", "Nuevo servicio")}
        </button>
      </div>
      <div className="toolbar">
        <SearchBox value={q} onChange={search} label={t("Search", "Buscar")} />
      </div>
      <section className="panel">
        {entries.map((r) => (
          <button
            className="listRow"
            key={r.uid}
            onClick={() => (r.kind === "client" ? setPerson(r) : edit(r))}
          >
            {r.kind === "client" ? <Avatar name={r.name} hue={164} /> : <Clock3 />}
            <span className="grow">
              {r.name}
              <small>
                {r.kind === "client"
                  ? r.contact
                  : r.duration + " min · " + t("Deposit", "Anticipo") + " " + money(r.deposit)}
              </small>
            </span>
            {r.kind === "service" && money(r.price)}
            <ChevronRight />
          </button>
        ))}
        {!entries.length && <p className="empty">{t("No matches", "Sin resultados")}</p>}
      </section>
      {person && (
        <Modal title={person.name} close={() => setPerson(undefined)}>
          <div className="line wrap">
            {person.contact}
            <button
              className="outlineBtn push"
              onClick={() => {
                setPerson(undefined);
                edit(person);
              }}
            >
              <Pencil />
              {t("Edit", "Editar")}
            </button>
          </div>
          <p>{person.notes}</p>
          <h3 className="historyTitle">{t("Visits & notes", "Visitas y notas")}</h3>
          {visits
            .filter((v) => v.clientId === person.uid)
            .reverse()
            .map((v) => (
              <button
                className="listRow"
                key={v.id}
                onClick={() => {
                  setPerson(undefined);
                  view(v.id);
                }}
              >
                <span>
                  {v.date} · {v.serviceName}
                  <small>
                    {v.provider} · {states(t)[v.status]}
                  </small>
                  <small>{v.notes}</small>
                </span>
              </button>
            ))}
        </Modal>
      )}
    </>
  );
}

function EventCard({
  v,
  w,
  open,
  position,
}: {
  v: Visit;
  w: Workspace;
  open: () => void;
  position?: CSSProperties;
}) {
  const status = states(w.t)[v.status];
  return (
    <button
      className="eventCard"
      onClick={open}
      title={[v.clientName, v.serviceName, v.provider, status].join(" · ")}
      style={{ "--event": "hsl(" + hue(v.provider) + " 58% 46%)", ...position } as CSSProperties}
    >
      <span className="line">
        {hhmm(v.start)} – {hhmm(v.start + v.duration)}
        {v.status === 2 ? (
          <CircleCheck className="push" />
        ) : v.status === 1 ? (
          <UserCheck className="push" />
        ) : null}
      </span>
      <b>{v.clientName}</b>
      <span>{v.serviceName}</span>
      {!position && (
        <span>
          {v.provider} · {status}
        </span>
      )}
    </button>
  );
}
function DayGrid({
  w,
  visits,
  providers,
  book,
  view,
}: {
  w: Workspace;
  visits: Visit[];
  providers: string[];
  book: (provider: string, start: number) => void;
  view: (id: string) => void;
}) {
  const startHour = visits.reduce((h, v) => Math.min(h, Math.floor(v.start / 60)), cfg.opens);
  const endHour = visits.reduce(
    (h, v) => Math.max(h, Math.ceil((v.start + v.duration) / 60)),
    cfg.closes,
  );
  const hours = Array.from({ length: endHour - startHour }, (_, i) => (startHour + i) * 60);
  // Stretch short slots together across columns so every appointment remains readable.
  const points = [
    ...new Set([...hours, endHour * 60, ...visits.flatMap((v) => [v.start, v.start + v.duration])]),
  ].sort((a, b) => a - b);
  const positions = new Map<number, number>();
  const y = (point: number) => positions.get(point) ?? 0;
  for (const [i, point] of points.entries()) {
    const prev = points[i - 1];
    let pos = i === 0 ? 0 : y(prev) + (point - prev) * 1.7;
    for (const v of visits)
      if (v.start + v.duration === point) pos = Math.max(pos, y(v.start) + 84);
    positions.set(point, pos);
  }
  return (
    <section className="panel calendar" style={{ "--count": providers.length } as CSSProperties}>
      <div className="providerHeads">
        <Clock3 size={16} />
        {providers.map((name) => (
          <div className="line" key={name}>
            <Avatar name={name} hue={hue(name)} />
            <b>{name}</b>
          </div>
        ))}
      </div>
      <div className="gridBody" style={{ height: y(endHour * 60) }}>
        <div className="ruler">
          {hours.map((time) => (
            <small key={time} style={{ top: y(time) }}>
              {hhmm(time)}
            </small>
          ))}
        </div>
        {providers.map((name) => (
          <div className="column" key={name}>
            {hours.map((time) => (
              <button
                key={time}
                className="slot"
                style={{ top: y(time), height: y(time + 60) - y(time) }}
                onClick={() => book(name, time)}
                aria-label={w.t("Book", "Agendar") + " " + name + " " + hhmm(time)}
              >
                <Plus />
              </button>
            ))}
            {visits
              .filter((v) => v.provider === name)
              .map((v) => (
                <EventCard
                  key={v.id}
                  w={w}
                  v={v}
                  open={() => view(v.id)}
                  position={{
                    position: "absolute",
                    top: y(v.start) + 3,
                    height: y(v.start + v.duration) - y(v.start) - 6,
                  }}
                />
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}
export default function App() {
  const w = useWorkspace();
  const { t, locale } = w;
  const today = dateKey(new Date());
  const [date, setDate] = useState(today);
  const [provider, setProvider] = useState("");
  const [tab, go] = useState("schedule");
  const [edit, setEdit] = useState<Edit>();
  const [id, view] = useState("");
  const [slot, setSlot] = useState<Slot>();
  const week = cfg.features.week && w.prefs.view === "week";
  const { visits } = directory(w.rows);
  const current = visits.find((v) => v.id === id);
  const start = week ? shift(date, -((atNoon(date).getDay() + 6) % 7)) : date;
  const dates = Array.from({ length: week ? 7 : 1 }, (_, i) => shift(start, i));
  const scoped = visits.filter(
    (v) => dates.includes(v.date) && (!provider || v.provider === provider),
  );
  const active = scoped.filter((v) => v.status !== 3);
  const canceled = scoped.filter((v) => v.status === 3);
  const completed = active.filter((v) => v.status === 2);
  const providerList = [...new Set([...cfg.providers, ...visits.map((r) => r.provider)])];
  const providers = provider
    ? [provider]
    : [...new Set([...cfg.providers, ...active.map((r) => r.provider)])];
  const minutes = active.reduce(
    (sum, v) =>
      sum +
      Math.max(
        0,
        Math.min(v.start + v.duration, cfg.closes * 60) - Math.max(v.start, cfg.opens * 60),
      ),
    0,
  );
  const capacity = dates.length * (cfg.closes - cfg.opens) * 60 * providers.length;
  function book(day: string, who = provider || cfg.providers[0], time = cfg.opens * 60) {
    setSlot({ date: day, provider: who, start: time });
    setEdit("visit");
  }
  function move(n: number) {
    setDate(shift(date, n * dates.length));
  }
  function dayView(day: string) {
    setDate(day);
    w.prefer({ view: "day" });
  }
  const tabs: Tab[] = [
    ["schedule", t("Schedule", "Agenda"), CalendarDays],
    ["clients", t("Clients", "Clientes"), Users],
    ["services", t("Services", "Servicios"), HeartPulse],
  ];
  const heading = week
    ? formatDate(start, locale) + " – " + formatDate(dates[6], locale)
    : atNoon(date).toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });
  const grid = !week && providers.length <= 4;
  return (
    <Shell w={w} tabs={tabs} current={tab} go={go} mark={HeartPulse}>
      {tab === "schedule" ? (
        <>
          <div className="titleBar">
            <h1>{t("Schedule", "Agenda")}</h1>
            <button className="primary" onClick={() => book(date)}>
              <Plus />
              {t("New appointment", "Nueva cita")}
            </button>
          </div>
          <Stats
            data={[
              [
                CalendarCheck2,
                t("Appointments", "Citas"),
                active.length,
                completed.length + t(" completed", " completadas"),
              ],
              [
                UserCheck,
                t("Checked in", "En consulta"),
                active.filter((v) => v.status === 1).length,
                "",
              ],
              [
                Wallet,
                t("Revenue", "Ingresos"),
                w.money(completed.reduce((sum, v) => sum + v.price, 0)),
                t("Completed", "Completadas"),
              ],
              [
                Percent,
                t("Utilization", "Ocupación"),
                capacity ? Math.round((minutes / capacity) * 100) + "%" : "—",
                Number((minutes / 60).toFixed(1)) + " / " + capacity / 60 + " h",
              ],
            ]}
          />
          <div className="toolbar scheduleTools">
            <div className="dateTools line">
              <button className="outlineBtn" onClick={() => setDate(today)}>
                {t("Today", "Hoy")}
              </button>
              <IconButton
                icon={ChevronLeft}
                title={t("Previous", "Anterior")}
                onClick={() => move(-1)}
              />
              <IconButton
                icon={ChevronRight}
                title={t("Next", "Siguiente")}
                onClick={() => move(1)}
              />
              <label className="dateTitle">
                {heading}
                <input
                  aria-label={t("Go to date", "Ir a fecha")}
                  type="date"
                  value={date}
                  onChange={(e) => {
                    if (e.target.value) setDate(e.target.value);
                  }}
                />
              </label>
            </div>
            <select
              className="push"
              aria-label={t("Provider", "Profesional")}
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
            >
              <option value="">{t("All providers", "Profesionales")}</option>
              {providerList.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            {cfg.features.week && (
              <div className="segment">
                <button aria-pressed={!week} onClick={() => dayView(date)}>
                  {t("Day", "Día")}
                </button>
                <button aria-pressed={week} onClick={() => w.prefer({ view: "week" })}>
                  {t("Week", "Semana")}
                </button>
              </div>
            )}
          </div>
          {grid && (
            <DayGrid
              w={w}
              visits={active}
              providers={providers}
              view={view}
              book={(who, time) => book(date, who, time)}
            />
          )}
          <div className={"agenda " + (week ? "week" : grid ? "compact" : "")}>
            {dates.map((day) => {
              const appointments = active.filter((v) => v.date === day);
              return (
                <section key={day} className="agendaDay">
                  {week && (
                    <button
                      aria-pressed={day === today}
                      className="dayHead"
                      onClick={() => dayView(day)}
                    >
                      {formatDate(day, locale)}
                    </button>
                  )}
                  {appointments.map((v) => (
                    <EventCard key={v.id} w={w} v={v} open={() => view(v.id)} />
                  ))}
                  {!appointments.length && (
                    <p className="empty">{t("No appointments", "Sin citas")}</p>
                  )}
                  <button className="outlineBtn" onClick={() => book(day)}>
                    <Plus />
                    {t("Book", "Agendar")}
                  </button>
                </section>
              );
            })}
          </div>
          {canceled.length > 0 && (
            <section className="panel canceled">
              <h3>{t("Canceled", "Canceladas")}</h3>
              {canceled.map((v) => (
                <button className="listRow" key={v.id} onClick={() => view(v.id)}>
                  {v.date} · {hhmm(v.start)} · {v.clientName}
                  <ChevronRight />
                </button>
              ))}
            </section>
          )}
        </>
      ) : (
        <Directory key={tab} w={w} people={tab === "clients"} edit={setEdit} view={view} />
      )}
      {edit ? (
        edit === "visit" || (typeof edit === "object" && edit.kind === "visit") ? (
          <AppointmentForm
            w={w}
            slot={slot ?? { date, provider, start: 480 }}
            visit={edit === "visit" ? undefined : edit}
            close={() => setEdit(undefined)}
            after={(day) => {
              setDate(day);
              setProvider("");
              view("");
              go("schedule");
            }}
          />
        ) : (
          <CatalogForm w={w} edit={edit} close={() => setEdit(undefined)} />
        )
      ) : (
        current && (
          <VisitDialog w={w} v={current} close={() => view("")} edit={() => setEdit(current)} />
        )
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

.dateTools{gap:5px}.dateTools .outlineBtn{margin-right:7px}
.dateTitle{position:relative;font-size:18px;letter-spacing:-.035em;margin-left:5px;font-weight:800;cursor:pointer}
.dateTitle input{opacity:0;position:absolute;inset:0;width:100%;height:100%;cursor:pointer}
.dateTitle input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;cursor:pointer}
.dateTitle:focus-within{outline:2px solid var(--accent)}
.calendar{overflow:clip}
.providerHeads,.gridBody{display:grid;grid-template-columns:76px repeat(var(--count),minmax(0,1fr))}
.providerHeads{align-items:center;color:var(--muted);border-bottom:1px solid var(--stroke)}
.providerHeads>svg{justify-self:center}
.providerHeads .line{justify-content:center;padding:14px 8px;border-left:1px solid var(--stroke);color:var(--ink)}
.providerHeads .avatar{width:30px;height:30px;font-size:11px}
.ruler,.column{position:relative}
.ruler small{position:absolute;padding-top:7px;left:17px;font-size:12px}
.column{border-left:1px solid var(--stroke)}
.slot{width:100%;position:absolute;left:0;border-bottom:1px solid var(--stroke)}
.slot:after{content:'';position:absolute;top:50%;width:100%;border-top:1px dashed var(--stroke)}
.slot svg{display:none}
.slot:hover{background:var(--wash)}.slot:hover svg{display:block}
.eventCard{display:flex;flex-direction:column;justify-content:center;align-items:stretch;gap:2px;text-align:left;padding:8px 13px;border-radius:8px;background:color-mix(in srgb,var(--event) 11%,var(--paper));border-left:3px solid var(--event);font-size:12px;color:color-mix(in srgb,var(--event) 53%,var(--ink))}
.dark .eventCard{background:color-mix(in srgb,var(--event) 19%,var(--paper))}
.eventCard:hover:not(:disabled){box-shadow:0 0 0 1px var(--event);color:var(--ink)}
.eventCard b{font-size:14px;color:var(--ink);font-weight:800}
.eventCard .line{font-size:11px;min-height:16px}
.column .eventCard{left:6px;right:6px}
.column .eventCard>*{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.agenda,.agendaDay{display:grid;gap:10px;align-content:start}
.week{grid-template-columns:repeat(7,minmax(0,1fr));align-items:start}
.agendaDay .eventCard{padding:12px 10px;line-height:1.5}
.dayHead{padding-block:10px;background:var(--paper);border-radius:8px;border:1px solid var(--stroke);font-size:13px}
.dayHead[aria-pressed=true]{color:var(--accent);border-color:var(--accent)}
.compact{display:none}
.canceled,.historyTitle{margin-top:20px}.canceled h3{padding:15px 20px}
.slip h2{margin:18px 0 8px}.slip p{color:var(--muted);margin:3px 0}
.charges{border-block:1px solid var(--stroke);padding:10px 0;margin:18px 0}
.charges div{display:flex;justify-content:space-between;padding-block:5px}
@media(max-width:1060px){.week{grid-template-columns:repeat(3,minmax(0,1fr))}.column .eventCard{padding:7px}.dateTitle{font-size:16px}}
@media(max-width:850px){
 .calendar{display:none}.compact{display:grid}
 .week{grid-template-columns:1fr 1fr}.dateTools{width:100%;gap:2px}
 .dateTitle{font-size:16px}.scheduleTools select.push{margin:0 auto 0 0}
 .agenda:not(.week) .eventCard{gap:4px;padding:14px 16px;display:grid;grid-template-columns:1fr 1fr;align-items:center}
 .agenda:not(.week) .eventCard .line{grid-column:1/-1;font-size:12px}
 .agenda:not(.week) .eventCard span:last-child{grid-column:1/-1}
}
@media(max-width:560px){.week{grid-template-columns:1fr}.dateTools .outlineBtn{margin-right:0}.dateTools .iconBtn{width:32px}.dateTitle{font-size:15px}.agenda:not(.week) .eventCard span:nth-child(3){text-align:right}.scheduleTools select{max-width:54%}}
`;
