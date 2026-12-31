/** Fork here. Use 'auto' for the viewer's locale or force 'en' / 'es'.
 * Accent is the button fill. Custom field keys persist across label changes.
 * Connector params are read-only defaults. Never put credentials here.
 * Keep table stable after launch. Demo controls seeding on first open only.
 */
const COMPANY_CONFIG = {
  companyName: "Vector Freight",
  accent: "#245ad9",
  locale: "auto" as "auto" | Locale,
  currency: "USD",
  table: "freight",
  features: { demo: true, connectors: true, warehouse: true, clientTracking: true },
  customFields: [{ key: "order", en: "Purchase order", es: "Orden de compra" }],
  connectorBindings: [
    {
      name: "Google Sheets",
      connector: "google_sheets",
      action: "read_range",
      param: "spreadsheetId",
      params: { range: "Shipments!A:K" },
    },
    {
      name: "M365 Excel",
      connector: "microsoft_excel",
      action: "read_range",
      param: "shareUrl",
      params: { worksheet: "Shipments" },
    },
    { name: "Gmail", connector: "gmail", action: "search", param: "q" },
    { name: "Outlook", connector: "outlook", action: "search_messages", param: "search" },
    { name: "Odoo", connector: "odoo", action: "tools" },
    { name: "Slack", connector: "slack", action: "search", param: "query" },
  ],
};
import {
  ChevronRight,
  Truck,
  Ship,
  Plane,
  Package,
  Box,
  Warehouse,
  Route,
  TriangleAlert,
  Clock3,
  CircleCheck,
  Columns3,
  List,
  Flag,
  FileCheck2,
  ArrowRight,
  Container,
  Navigation,
  Share2,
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
const labels = [
  ["In transit", "En tránsito"],
  ["Customs", "Aduana"],
  ["Out for delivery", "En reparto"],
  ["Delivered", "Entregado"],
  ["Delayed", "Con demora"],
] as const;
const colors = ["var(--blue)", "var(--violet)", "var(--amber)", "var(--good)", "var(--bad)"];
const modes = [Truck, Ship, Plane];
type EventLog = { status: number; at: number };
type Shipment = {
  kind: "shipment";
  code: string;
  client: string;
  from: string;
  to: string;
  carrier: string;
  unit: string;
  mode: number;
  status: number;
  eta: number;
  cost: number;
  documents: boolean[];
  events: EventLog[];
  issue: string;
  escalated: boolean;
};
type Receipt = {
  kind: "receipt";
  sku: string;
  bin: string;
  qty: number;
  at: number;
  reference: string;
};
type Payload = Shipment | Receipt;
type Load = Row & Shipment;
type Stock = Row & Receipt;
function validStatus(n: unknown) {
  return typeof n === "number" && Number.isInteger(n) && !!labels[n];
}
function validTime(v: unknown) {
  return typeof v === "number" && Number.isFinite(new Date(v).getTime());
}
function validPayload(o: Record<string, unknown>) {
  if (o.kind === "receipt")
    return (
      strings(o, ["sku", "bin", "reference"]) &&
      !!o.sku &&
      !!o.bin &&
      Number.isInteger(o.qty) &&
      validTime(o.at)
    );
  return (
    o.kind === "shipment" &&
    strings(o, ["code", "client", "from", "to", "carrier", "unit", "issue"]) &&
    !!o.code &&
    !!o.client &&
    !!o.carrier &&
    !!o.from &&
    !!o.to &&
    validTime(o.eta) &&
    validStatus(o.status) &&
    [0, 1, 2].includes(Number(o.mode)) &&
    typeof o.mode === "number" &&
    typeof o.cost === "number" &&
    Number.isFinite(o.cost) &&
    typeof o.escalated === "boolean" &&
    Array.isArray(o.documents) &&
    o.documents.length === 3 &&
    o.documents.every((v) => typeof v === "boolean") &&
    Array.isArray(o.events) &&
    o.events.length > 0 &&
    o.events.every((v) => isObject(v) && validTime(v.at) && validStatus(v.status)) &&
    o.events.at(-1).status === o.status
  );
}
function samples(): Entry[] {
  const now = Date.now(),
    hour = 3600000;
  const clients = [
    "Aster Supply",
    "Meridian Labs",
    "Forma Studio",
    "Norte Textiles",
    "Kinfield Home",
    "Orbit Tools",
    "Beacon Audio",
    "Atlas Coffee",
    "Luma Lighting",
    "Kindred Foods",
    "Haven Outdoor",
    "Westline Co.",
  ];
  const lanes = [
    ["Austin, TX", "Denver, CO"],
    ["Seattle, WA", "Oakland, CA"],
    ["New York, NY", "Miami, FL"],
    ["Monterrey, MX", "Laredo, TX"],
    ["Vancouver, BC", "Tacoma, WA"],
    ["Rotterdam, NL", "Newark, NJ"],
    ["Chicago, IL", "Milwaukee, WI"],
    ["Tampa, FL", "Orlando, FL"],
    ["Portland, OR", "Salem, OR"],
    ["Dallas, TX", "Houston, TX"],
    ["Phoenix, AZ", "Tucson, AZ"],
    ["Boston, MA", "Albany, NY"],
    ["Long Beach, CA", "Las Vegas, NV"],
    ["Memphis, TN", "Nashville, TN"],
    ["El Paso, TX", "Santa Fe, NM"],
    ["Reno, NV", "Boise, ID"],
    ["Atlanta, GA", "Raleigh, NC"],
    ["San Diego, CA", "Chandler, AZ"],
  ];
  const states = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 0, 3, 3, 3];
  const shipments = lanes.map(([from, to], i): Entry => {
    const status = states[i],
      mode = [1, 5].includes(i) ? 1 : i === 2 ? 2 : 0;
    const eta =
      now + [31, 54, 27, 9, 33, 74, 2, 4, 6, -1, -6, -10, 6, 24, 47, -24, -26, -30][i] * hour;
    const last = status === 3 ? eta + (i === 11 ? 0.5 : -0.5) * hour : now - ((i % 3) + 1) * hour;
    const events = (status === 0 ? [0] : status === 3 ? [0, 2, 3] : [0, status]).map(
      (step, j, steps) => ({ status: step, at: last - (steps.length - 1 - j) * 12 * hour }),
    );
    return {
      ...base(),
      kind: "shipment",
      code: "VF-" + (8492 - i),
      client: clients[i % clients.length],
      from,
      to,
      carrier:
        mode === 1
          ? "Maersk"
          : mode === 2
            ? "FedEx Air"
            : ["XPO", "DHL Freight", "Old Dominion"][(i + Math.floor(i / 3)) % 3],
      unit: (mode === 1 ? "MSKU " : "TR-") + (2008 + i),
      mode,
      status,
      eta,
      cost: 920 + i * 75,
      documents: [true, status !== 1 && i !== 12, status === 3],
      events,
      issue:
        i === 12
          ? "Road closure on I-15. Confirm alternate route."
          : i === 13
            ? "Late pickup at dock 6. Awaiting revised ETA."
            : "",
      escalated: i === 12,
    };
  });
  const inventory = ["CTN-882", "PAL-190", "AUX-62", "BAG-315", "LMP-370", "CTN-882"].map(
    (sku, i): Entry => ({
      ...base(),
      kind: "receipt",
      sku,
      bin: "A-0" + ((i % 5) + 1),
      qty: i === 5 ? -8 : 40 + 6 * i,
      at: now - (6 - i) * hour,
      reference: "VF-" + (8483 - i),
    }),
  );
  return [...shipments, ...inventory];
}
function localDate(ms: number) {
  const date = new Date(ms);
  return new Date(ms - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function stamp(ms: number, locale: Locale) {
  return new Date(ms).toLocaleString(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
function statusName(status: number, t: Translate) {
  const [en, es] = labels[status];
  return t(en, es);
}
function onTime(row: Load) {
  return row.events.at(-1)!.at <= row.eta;
}
function clientSummary(row: Load, w: Workspace) {
  const { t, locale } = w;
  return (
    <article className="summary" id="tracking">
      <h3>
        {cfg.companyName} · {row.code}
      </h3>
      <h2>
        {row.from} → {row.to}
      </h2>
      <p>
        {row.carrier} · {t("ETA", "Llegada prevista")} {stamp(row.eta, locale)}
      </p>
      <ol>
        {row.events.map((evt, i) => (
          <li key={i}>
            <b>{statusName(evt.status, t)}</b>
            <br />
            {stamp(evt.at, locale)}
          </li>
        ))}
      </ol>
    </article>
  );
}
function Forms({
  w,
  edit,
  close,
}: {
  w: Workspace;
  edit: Row | "shipment" | "receipt";
  close: () => void;
}) {
  const { t } = w;
  const old = typeof edit === "string" ? undefined : edit;
  if (edit === "receipt" || old?.kind === "receipt") {
    const r = old?.kind === "receipt" ? old : undefined;
    return (
      <Editor
        w={w}
        close={close}
        title={t("Inventory movement", "Movimiento de inventario")}
        record={r}
        submit={(fd, custom) =>
          w.save(
            {
              ...(r ?? base()),
              custom,
              kind: "receipt",
              sku: field(fd, "sku"),
              bin: field(fd, "bin"),
              qty: Number(field(fd, "qty")),
              reference: field(fd, "reference"),
              at: new Date(field(fd, "at")).getTime(),
            },
            r,
          )
        }
      >
        <label>
          SKU
          <input name="sku" required defaultValue={r?.sku} />
        </label>
        <label>
          {t("Bin", "Ubicación")}
          <input name="bin" required defaultValue={r?.bin} />
        </label>
        <label>
          {t("Units (+ in / − out)", "Unidades (+ entrada / − salida)")}
          <input name="qty" type="number" required defaultValue={r?.qty} />
        </label>
        <label>
          {t("Shipment reference", "Referencia del envío")}
          <input name="reference" defaultValue={r?.reference} />
        </label>
        <label className="full">
          {t("Logged at", "Fecha y hora")}
          <input
            name="at"
            type="datetime-local"
            required
            defaultValue={localDate(r?.at ?? Date.now())}
          />
        </label>
      </Editor>
    );
  }
  const r = old?.kind === "shipment" ? old : undefined;
  return (
    <Editor
      w={w}
      record={r}
      close={close}
      title={r ? t("Edit shipment", "Editar envío") : t("New shipment", "Nuevo envío")}
      submit={async (fd, custom) => {
        const code = field(fd, "code"),
          status = Number(field(fd, "status"));
        if (w.rows.some((k) => k.kind === "shipment" && k.id !== r?.id && k.code === code))
          throw Error(t("Reference already used.", "La referencia ya existe."));
        const events = r?.events.slice() ?? [];
        if (status !== r?.status) events.push({ status, at: Date.now() });
        return w.save(
          {
            ...(r ?? base()),
            custom,
            kind: "shipment",
            code,
            client: field(fd, "client"),
            from: field(fd, "from"),
            to: field(fd, "to"),
            carrier: field(fd, "carrier"),
            unit: field(fd, "unit"),
            mode: Number(field(fd, "mode")),
            status,
            eta: new Date(field(fd, "eta")).getTime(),
            cost: Number(field(fd, "cost")),
            documents: r?.documents ?? [false, false, false],
            issue: field(fd, "issue"),
            escalated: status === 4 && !!r?.escalated,
            events,
          },
          r,
        );
      }}
    >
      <label>
        {t("Reference", "Referencia")}
        <input name="code" required defaultValue={r?.code} />
      </label>
      <label>
        {t("Client", "Cliente")}
        <input name="client" required defaultValue={r?.client} />
      </label>
      <label>
        {t("Origin", "Origen")}
        <input name="from" required defaultValue={r?.from} />
      </label>
      <label>
        {t("Destination", "Destino")}
        <input name="to" required defaultValue={r?.to} />
      </label>
      <label>
        {t("Carrier", "Transportista")}
        <input name="carrier" required defaultValue={r?.carrier} />
      </label>
      <label>
        {t("Vehicle / container", "Vehículo / contenedor")}
        <input name="unit" defaultValue={r?.unit} />
      </label>
      <label>
        {t("Mode", "Medio")}
        <select name="mode" defaultValue={r?.mode}>
          {[t("Road", "Terrestre"), t("Ocean", "Marítimo"), t("Air", "Aéreo")].map((v, i) => (
            <option value={i} key={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Status", "Estado")}
        <select name="status" defaultValue={r?.status}>
          {labels.map((_, i) => (
            <option key={i} value={i}>
              {statusName(i, t)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("ETA", "Llegada prevista")}
        <input
          type="datetime-local"
          name="eta"
          required
          defaultValue={localDate(r?.eta ?? Date.now() + 86400000)}
        />
      </label>
      <label>
        {t("Cost", "Costo")} ({cfg.currency})
        <input type="number" name="cost" min="0" step="any" defaultValue={r?.cost} />
      </label>
      <label className="full">
        {t("Exception notes", "Notas de incidencia")}
        <textarea name="issue" defaultValue={r?.issue} />
      </label>
    </Editor>
  );
}
function ShipmentDetail({
  row,
  w,
  close,
  edit,
}: {
  row: Load;
  w: Workspace;
  close: () => void;
  edit: () => void;
}) {
  const { t, busy, save } = w;
  const [tracking, setTracking] = useState(false);
  if (tracking)
    return (
      <Modal title={t("Client tracking", "Seguimiento del cliente")} close={close}>
        {clientSummary(row, w)}
        <div className="actions noPrint">
          <button onClick={() => setTracking(false)}>{t("Back", "Volver")}</button>
          <button
            className="primary push"
            onClick={() => {
              const html = document.getElementById("tracking")!.outerHTML;
              download(
                "tracking-" + row.code + ".html",
                '<!doctype html><html lang="' +
                  w.locale +
                  '"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tracking</title><style>body{font:16px/1.6 system-ui;color:#172234;max-width:38rem;margin:5% auto;padding:20px;overflow-wrap:anywhere}h3{color:#245ad9}li{margin-bottom:18px}</style>' +
                  html +
                  "</html>",
                "text/html",
              );
            }}
          >
            <Download />
            {t("Download tracking page", "Descargar seguimiento")}
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal title={row.code + " · " + row.client} close={close} error={w.error}>
      <div className="stack">
        <div className="line wrap">
          <span className="meta">
            {row.carrier} · {row.unit} · {w.money(row.cost)}
          </span>
          <button className="outlineBtn push" onClick={edit}>
            <Pencil />
            {t("Edit", "Editar")}
          </button>
        </div>
        {clientSummary(row, w)}
        <label>
          {t("Update status", "Actualizar estado")}
          <select
            disabled={busy}
            value={row.status}
            onChange={(e) => {
              const status = Number(e.target.value);
              void save(
                {
                  ...row,
                  status,
                  events: [...row.events, { at: Date.now(), status }],
                  escalated: false,
                },
                row,
              );
            }}
          >
            {labels.map((_, i) => (
              <option key={i} value={i}>
                {statusName(i, t)}
              </option>
            ))}
          </select>
        </label>
        {row.status === 4 && (
          <div className="result">
            <p>{row.issue || t("Delay reported", "Demora reportada")}</p>
            <button
              disabled={busy}
              onClick={() => save({ ...row, escalated: !row.escalated }, row)}
            >
              <Flag />
              {row.escalated
                ? t("Remove escalation", "Retirar escalamiento")
                : t("Escalate", "Escalar")}
            </button>
          </div>
        )}
        <h3>{t("Documents", "Documentos")}</h3>
        {[
          t("Bill of lading", "Carta de porte"),
          t("Customs clearance", "Despacho aduanero"),
          t("Proof of delivery (POD)", "Comprobante de entrega"),
        ].map((doc, i) => (
          <label className="line doc" key={doc}>
            <input
              type="checkbox"
              disabled={busy}
              checked={row.documents[i]}
              onChange={() =>
                save({ ...row, documents: row.documents.map((v, j) => (i === j ? !v : v)) }, row)
              }
            />
            {doc}
          </label>
        ))}
        {cfg.features.clientTracking && (
          <button className="outlineBtn" onClick={() => setTracking(true)}>
            <Share2 />
            {t("Client tracking", "Seguimiento del cliente")}
          </button>
        )}
      </div>
    </Modal>
  );
}
function StockLog({ w, edit }: { w: Workspace; edit: (r: Row | "receipt") => void }) {
  const { t, locale } = w;
  const [query, setQuery] = useState("");
  const stock = w.rows.filter((r): r is Stock => r.kind === "receipt").sort((a, b) => b.at - a.at);
  const visible = stock.filter((r) =>
    [r.sku, r.bin, r.reference].join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  const balance = new Map<string, number>();
  for (const row of stock) {
    const key = row.sku + " · " + row.bin;
    balance.set(key, (balance.get(key) ?? 0) + row.qty);
  }
  return (
    <>
      <div className="titleBar">
        <h1>{t("Warehouse", "Almacén")}</h1>
        <button className="primary" onClick={() => edit("receipt")}>
          <Plus />
          {t("Log movement", "Registrar movimiento")}
        </button>
      </div>
      <div className="toolbar">
        <SearchBox
          value={query}
          onChange={setQuery}
          label={t("Search inventory", "Buscar inventario")}
        />
      </div>
      <div className="inventory">
        <section className="panel">
          <h3>{t("Bin balances", "Saldos por ubicación")}</h3>
          {[...new Set(visible.map((r) => r.sku + " · " + r.bin))].map((key) => (
            <div className="listRow" key={key}>
              {key}
              <b className="push">{balance.get(key)}</b>
            </div>
          ))}
        </section>
        <section className="panel">
          <h3>{t("Receiving & dispatch log", "Recepción y despacho")}</h3>
          {visible.map((row) => (
            <button key={row.id} className="listRow" onClick={() => edit(row)}>
              <Box />
              <span>
                {row.sku} · {row.bin}
                <small>
                  {stamp(row.at, locale)} · {row.reference}
                </small>
              </span>
              <b className="push">
                {row.qty > 0 ? "+" : ""}
                {row.qty}
              </b>
              <ChevronRight />
            </button>
          ))}
          {!visible.length && <div className="empty">{t("No movements", "Sin movimientos")}</div>}
        </section>
      </div>
    </>
  );
}
function FreightCard({ row, w, open }: { row: Load; w: Workspace; open: () => void }) {
  const Mode = modes[row.mode];
  return (
    <button className="freightCard" onClick={open}>
      <span className="line">
        <b>{row.code}</b>
        <span className="push meta">
          <FileCheck2 />
          {row.documents.filter(Boolean).length}/3
        </span>
      </span>
      <span className="meta customer">{row.client}</span>
      <span className="stops">
        <span>{row.from}</span>
        <span>{row.to}</span>
      </span>
      <span className="line cardFoot">
        <Mode />
        <span>{row.carrier}</span>
        <span className="push" style={{ color: row.status === 4 ? "var(--bad)" : undefined }}>
          {new Date(row.eta).toLocaleDateString(w.locale, { month: "short", day: "numeric" })}
        </span>
      </span>
    </button>
  );
}
export default function App() {
  const w = useWorkspace();
  const { t, rows } = w;
  const [tab, setTab] = useState("shipments");
  const [search, setSearch] = useState("");
  const [carrier, setCarrier] = useState("");
  const [scores, showScores] = useState(false);
  const [selected, setSelected] = useState("");
  const [edit, setEdit] = useState<Row | "shipment" | "receipt">();
  const board = w.prefs.view !== "table";
  const tabs: Tab[] = [
    ["shipments", t("Shipments", "Envíos"), Package],
    ["exceptions", t("Exceptions", "Incidencias"), TriangleAlert],
  ];
  if (cfg.features.warehouse)
    tabs.splice(1, 0, ["warehouse", t("Warehouse", "Almacén"), Warehouse]);
  const loads = rows
    .filter((r): r is Load => r.kind === "shipment")
    .sort((a, b) => b.code.localeCompare(a.code, undefined, { numeric: true }));
  const current = loads.find((r) => r.id === selected);
  const carriers = [...new Set(loads.map((r) => r.carrier))];
  const selectedCarrier = carriers.includes(carrier) ? carrier : "";
  const filtered = loads.filter((r) => !selectedCarrier || r.carrier === selectedCarrier);
  const delivered = filtered.filter((r) => r.status === 3);
  const timely = delivered.filter(onTime).length;
  const delays = filtered.filter((r) => r.status === 4);
  const exceptions = tab === "exceptions";
  const visible = (exceptions ? delays : filtered).filter((r) =>
    [r.code, r.from, r.to, r.client, r.unit, r.carrier]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const open = (r: Load) => setSelected(r.id);
  return (
    <Shell
      w={w}
      tabs={tabs}
      current={tab}
      go={(key) => {
        setTab(key);
        setSearch("");
        setCarrier("");
      }}
      mark={Navigation}
    >
      {tab === "warehouse" ? (
        <StockLog w={w} edit={setEdit} />
      ) : (
        <>
          <div className="titleBar">
            <h1>{exceptions ? t("Exceptions", "Incidencias") : t("Shipments", "Envíos")}</h1>
            <button
              className="outlineBtn push scores"
              title={t("Carrier performance", "Rendimiento de transportistas")}
              aria-label={t("Carrier performance", "Rendimiento de transportistas")}
              onClick={() => showScores(true)}
            >
              <Truck />
              <span>{t("Carrier performance", "Rendimiento de transportistas")}</span>
            </button>
            <button className="primary" onClick={() => setEdit("shipment")}>
              <Plus />
              {t("New shipment", "Nuevo envío")}
            </button>
          </div>
          <Stats
            data={[
              [
                Route,
                t("Active shipments", "Envíos activos"),
                filtered.length - delivered.length,
                t("of ", "de ") + filtered.length,
              ],
              [
                CircleCheck,
                t("On-time delivery", "Puntualidad"),
                delivered.length ? Math.round((100 * timely) / delivered.length) + "%" : "—",
                timely + "/" + delivered.length + " " + t("on time", "a tiempo"),
              ],
              [
                Clock3,
                t("Delayed", "Con demora"),
                <span style={{ color: "var(--bad)" }}>{delays.length}</span>,
                delays.filter((r) => r.escalated).length + t(" escalated", " escalados"),
              ],
              [
                Container,
                t("In customs", "En aduana"),
                filtered.filter((r) => r.status === 1).length,
                "",
              ],
            ]}
          />
          <div className="toolbar">
            <SearchBox
              label={t("Search shipments", "Buscar envíos")}
              value={search}
              onChange={setSearch}
            />
            <select
              aria-label={t("Carrier", "Transportista")}
              value={selectedCarrier}
              onChange={(e) => setCarrier(e.target.value)}
            >
              <option value="">{t("All carriers", "Transportistas")}</option>
              {carriers.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {!exceptions && (
              <div className="segment push">
                {(
                  [
                    ["board", t("Board", "Tablero"), Columns3],
                    ["table", t("Table", "Tabla"), List],
                  ] as Tab[]
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    aria-pressed={board === (key === "board")}
                    onClick={() => w.prefer({ view: key })}
                  >
                    <Icon />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          {!visible.length ? (
            <div className="empty panel">{t("No shipments found", "No se encontraron envíos")}</div>
          ) : board && !exceptions ? (
            <div className="lanes">
              {labels.map((_, i) => {
                const matches = visible.filter((r) => r.status === i);
                return (
                  <section key={i} className="lane">
                    <h3 className="line">
                      <span className="dot" style={{ color: colors[i] }} />
                      {statusName(i, t)}
                      <small>{matches.length}</small>
                    </h3>
                    {matches.map((row) => (
                      <FreightCard row={row} key={row.id} w={w} open={() => open(row)} />
                    ))}
                  </section>
                );
              })}
            </div>
          ) : (
            <section className="panel shipments">
              <div className="freightLine meta">
                <span>{t("Shipment", "Envío")}</span>
                <span>{t("Route", "Ruta")}</span>
                <span>{t("Carrier", "Transportista")}</span>
                <span>{exceptions ? t("Delay", "Demora") : t("Status", "Estado")}</span>
                <span>{t("ETA", "Llegada")}</span>
              </div>
              {visible.map((r) => (
                <button key={r.id} onClick={() => open(r)} className="freightLine">
                  <span>
                    {r.code}
                    <small>{r.client}</small>
                  </span>
                  <span>
                    {r.from} <ArrowRight /> {r.to}
                  </span>
                  <span>
                    {r.carrier}
                    <small>{r.unit}</small>
                  </span>
                  <span>
                    {exceptions ? (
                      <>
                        {r.issue}
                        {r.escalated && (
                          <small>
                            <Flag /> {t("Escalated", "Escalado")}
                          </small>
                        )}
                      </>
                    ) : (
                      <>
                        <i className="dot" style={{ color: colors[r.status] }} />{" "}
                        {statusName(r.status, t)}
                      </>
                    )}
                  </span>
                  <span>{stamp(r.eta, w.locale)}</span>
                </button>
              ))}
            </section>
          )}
        </>
      )}
      {scores && (
        <Modal
          title={t("Carrier performance", "Rendimiento de transportistas")}
          close={() => showScores(false)}
        >
          {carriers.map((name) => {
            const shipments = loads.filter((r) => r.carrier === name);
            const arrivals = shipments.filter((r) => r.status === 3);
            const count = arrivals.filter(onTime).length;
            return (
              <button
                key={name}
                className="listRow"
                onClick={() => {
                  setTab("shipments");
                  setCarrier(name);
                  setSearch("");
                  showScores(false);
                }}
              >
                <span className="grow">
                  {name}
                  <small>
                    {count}/{arrivals.length} {t("on time", "a tiempo")} ·{" "}
                    {shipments.filter((r) => r.status === 4).length} {t("delayed", "con demora")}
                  </small>
                </span>
                <b>{arrivals.length ? Math.round((count * 100) / arrivals.length) + "%" : "—"}</b>
                <ChevronRight />
              </button>
            );
          })}
          {!carriers.length && <p>{t("No shipments found", "No se encontraron envíos")}</p>}
        </Modal>
      )}
      {edit ? (
        <Forms w={w} edit={edit} close={() => setEdit(undefined)} />
      ) : (
        current && (
          <ShipmentDetail
            row={current}
            w={w}
            close={() => setSelected("")}
            edit={() => setEdit(current)}
          />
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

.lanes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:15px}
.lane{display:flex;flex-direction:column;gap:12px}
.lane h3{font-size:14px;height:35px;gap:8px;padding-left:3px}
.lane h3 small{background:color-mix(in srgb,var(--muted) 10%,transparent);border-radius:6px;min-width:22px;text-align:center;font-size:11px;padding:2px 6px}
.freightCard{display:block;background:var(--paper);border:1px solid var(--stroke);box-shadow:var(--shadow);border-radius:12px;padding:16px 17px 13px;text-align:left;width:100%}
.freightCard:hover{border-color:var(--accent)}
.freightCard b{font-size:15px;font-weight:800;letter-spacing:-.025em}
.freightCard .meta{font-size:12px;gap:4px}
.customer{display:block;margin:4px 0 16px}
.stops{display:grid;gap:13px;font-size:13px;position:relative;padding:0 0 16px}
.stops:before{content:'';position:absolute;height:calc(100% - 36px);top:10px;left:5px;border-left:1px dashed var(--faint)}
.stops span{position:relative;padding-left:23px}
.stops span:before{content:'';width:10px;height:10px;position:absolute;background:var(--paper);border:2px solid var(--faint);border-radius:50%;top:4px;left:0}
.stops span+span:before{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--paper);background:var(--accent)}
.cardFoot{border-top:1px solid var(--stroke);padding-top:12px;font-size:12px;color:var(--muted);gap:7px}
.cardFoot .push{white-space:nowrap;color:var(--ink)}
.inventory{display:grid;grid-template-columns:1fr 1.65fr;gap:20px;align-items:start}
.inventory h3{padding:18px 20px;border-bottom:1px solid var(--stroke)}
.freightLine{display:grid;grid-template-columns:1fr 1.7fr 1fr 1.2fr 1fr;width:100%;text-align:left;gap:16px;padding:15px 20px}
.freightLine+.freightLine{border-top:1px solid var(--stroke)}
.freightLine small{display:block;margin-top:3px}
.summary h3,.summary p{color:var(--muted);font-size:13px}
.summary h2{margin:6px 0}
.summary ol{padding-left:14px;border-left:2px solid var(--accent);margin-top:17px}
.summary li{margin:8px 0;font-size:13px}
.doc{flex-direction:row}
@media(max-width:1130px){.lanes{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:770px){.lanes{grid-template-columns:repeat(2,minmax(0,1fr))}.inventory{grid-template-columns:1fr}.freightLine.meta{display:none}.freightLine{grid-template-columns:1fr 1fr;font-size:13px}.freightLine span:last-child{grid-column:1/-1}}
@media(max-width:540px){.scores span{display:none}.scores{width:40px}.lanes{grid-template-columns:1fr}.lane{gap:10px}.toolbar .segment{width:100%}.toolbar select{max-width:48%}.stops{grid-template-columns:1fr 1fr;gap:10px}.stops:before{border:0}.stops span+span{justify-self:end}.freightCard .customer{margin-bottom:14px}.freightCard{padding:15px 16px}}
`;
