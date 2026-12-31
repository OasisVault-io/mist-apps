import {
  Moon,
  Sun,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Wallet,
  Landmark,
  ArrowUpRight,
  ArrowDownLeft,
  ChartNoAxesCombined,
  ClipboardCheck,
  Clock3,
  Mail,
  Check,
  ChevronDown,
  Database,
  CalendarDays,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  ComposedChart,
  Line,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

const mist = window.mist;
const member = mist.context.mode !== "public";
const locale = mist.context.locale || "en";
const timestamp = () =>
  new Date().toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

function ThemeButton({ label = "Switch theme" }) {
  const [theme, setTheme] = useState(mist.theme.get() || mist.context.theme || "light");
  useEffect(() => mist.theme.subscribe(setTheme), []);
  return (
    <button
      className="icon"
      title={label}
      aria-label={label}
      onClick={() => mist.theme.set(theme === "light" ? "dark" : "light")}
    >
      {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
    </button>
  );
}

const style = `
main{--bg:#f4f6f8;--surface:white;--soft:#f7f9fb;--border:#e1e6eb;--ink:#141d2b;--muted:#596779;--accent:#077e72;--line:#0b9e88;--second:#6175df;--tint:#eaf8f4;--warn:#ac4a22;--good:#0a8064;--shadow:0 1px 3px #14243708;--pad:24px;--gap:18px;
  min-height:100vh;background:var(--bg);color:var(--ink);font:550 14px/1.5 Manrope,system-ui,sans-serif;letter-spacing:-.012em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.dark main{--bg:#0f1115;--surface:#171a21;--soft:#1e232c;--border:#2d333e;--ink:#f2f5fb;--muted:#a2afbf;--accent:#5fe0c4;--line:#39d1b8;--second:#93a5ff;--tint:#162f30;--warn:#ffab82;--good:#5fe0bc}
.wrap{width:min(100%,1320px);margin:auto;padding:28px clamp(20px,4vw,48px) 48px}
header,.row,.between,h1,h2,button,.group,.meta{display:flex;align-items:center;gap:9px}
header,.between{justify-content:space-between;flex-wrap:wrap}
header{margin-bottom:20px;gap:16px}
h1,h2,strong,b{font-weight:800}
h1{font-size:clamp(22px,2.2vw,30px);line-height:1.22;letter-spacing:-.045em;gap:13px}
h2{font-size:17px;letter-spacing:-.035em;line-height:1.35}
h2>svg{color:var(--muted);width:18px;height:18px}
svg{flex-shrink:0}
.mark{color:white;background:var(--accent);border-radius:11px;width:40px;height:40px;display:grid;place-items:center;box-shadow:inset 0 1px 2px #ffffff50}
.dark .mark{color:var(--bg)}
small,.meta,.muted{color:var(--muted);font-weight:550}
small,.meta{font-size:12px}
.meta{flex-wrap:wrap;gap:6px}
button,select,input:not([type=range],[type=checkbox]),textarea{border:1px solid var(--border);background:var(--surface);border-radius:8px;min-height:38px;padding:8px 12px;font-size:13px;font-weight:650;min-width:0}
button,select{cursor:pointer}
button{justify-content:center;gap:7px;box-shadow:var(--shadow);transition:background .15s,border-color .15s}
button:hover:not(:disabled),select:hover{border-color:var(--muted);background:var(--soft)}
button:disabled{opacity:.6;cursor:default}
button.primary{background:var(--ink);color:var(--surface);border-color:transparent}
button.primary:hover:not(:disabled){background:var(--ink);opacity:.85}
button.icon{padding:0;width:38px;flex-shrink:0}
button.quiet{background:none;border:0;box-shadow:none;color:var(--muted);padding:5px 7px;min-height:32px}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.group{background:var(--bg);border-radius:8px;padding:3px;gap:2px}
.group button{font-size:12px;color:var(--muted);min-height:28px;padding:4px 11px;background:none;border-color:transparent;box-shadow:none;border-radius:6px}
.group button[aria-pressed=true]{background:var(--surface);color:var(--ink);box-shadow:0 1px 4px #0c17251c;border-color:var(--border)}
.panel{background:var(--surface);border:1px solid var(--border);border-radius:13px;box-shadow:var(--shadow);padding:var(--pad);min-width:0}
.stack{display:grid;gap:var(--gap);grid-template-columns:minmax(0,1fr);align-content:start}
.banner{font-size:13px;color:var(--muted);gap:12px;flex-wrap:wrap}
.warn{color:var(--warn)}
.good{color:var(--good)}
.dot{display:inline-block;background:currentColor;width:7px;height:7px;border-radius:50%;flex-shrink:0}
.item{border-top:1px solid var(--border);padding:14px 0;min-width:0}
.item:last-child{padding-bottom:0}
.item small{display:block;margin-top:3px}
input{accent-color:var(--accent)}
input[type=range]{width:100%;height:28px;cursor:pointer;appearance:none;background:transparent}
input[type=range]::-webkit-slider-runnable-track{background:linear-gradient(to right,var(--accent) 0 var(--fill),var(--border) var(--fill) 100%);height:5px;border-radius:4px}
input[type=range]::-webkit-slider-thumb{appearance:none;width:17px;height:17px;border-radius:50%;margin-top:-6px;background:var(--surface);border:4px solid var(--accent);box-shadow:0 1px 3px #1418242b}
input[type=range]::-moz-range-track{height:5px;border-radius:4px;background:var(--border)}
input[type=range]::-moz-range-progress{background:var(--accent);height:5px}
input[type=range]::-moz-range-thumb{border:3px solid var(--accent);background:var(--surface)}
input[type=checkbox]{width:18px;height:18px;flex-shrink:0;cursor:pointer}
input:not([type=checkbox]),textarea{width:100%}
@media(max-width:980px){main{--pad:18px;--gap:14px}.wrap{padding:22px 18px 32px}}
@media(max-width:850px){button,select,input:not([type=range],[type=checkbox]),.group button,button.quiet{min-height:42px}button.icon{width:42px}.group button{min-height:38px}.item{padding:13px 0}input[type=range]{height:32px}}
@media(max-width:660px){main{--pad:16px;--gap:12px}.wrap{padding:19px 13px 32px}header{gap:12px;margin-bottom:13px}h1{font-size:22px;gap:10px}.mark{width:34px;height:34px;border-radius:9px}h2{font-size:16px}.group button{padding:4px 9px}.meta{font-size:12px}}
`;
const analytics = `
.board{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(330px,1fr);gap:var(--gap)}
.summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:20px 0}
.summary>div{display:flex;flex-direction:column;justify-content:center;gap:5px;padding:0 var(--pad);border-left:1px solid var(--border)}
.summary>div:first-child{border:0}
.summary strong{font-size:clamp(22px,2.2vw,31px);letter-spacing:-.047em;line-height:1.3}
.summary .muted{font-size:13px;font-weight:650}
.chart{height:255px;font-size:12px;margin-top:20px}
.plot{display:flex;flex-direction:column}
.plot .chart{flex:1 0 245px;min-height:0}
.legend{gap:18px;margin-top:14px;flex-wrap:wrap;font-size:12px}
.legend i{width:9px;height:9px;border-radius:3px}
.sim{display:flex;flex-direction:column;justify-content:space-between;gap:14px}
.slider{display:block;font-size:13px}
.slider b{color:var(--accent);font-size:14px}
.outcome{display:flex;align-items:center;background:var(--tint);padding:13px 16px;border-radius:9px;gap:16px}
.outcome>div{flex:1;min-width:0}
.outcome strong{display:block;font-size:22px;letter-spacing:-.035em;color:var(--accent)}
.banner button.quiet{color:var(--accent)}
.banner{margin:-7px 0 12px}
.help{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:15px;margin:0 0 14px;display:grid;gap:8px;font-size:13px}
.head{margin-bottom:16px}
@media(max-width:980px){.board{grid-template-columns:minmax(0,1.45fr) minmax(280px,1fr)}.summary>div{padding:0 14px}.summary strong{font-size:21px}.outcome{padding:12px}.outcome strong{font-size:20px}}
@media(max-width:850px){.board{grid-template-columns:repeat(2,minmax(0,1fr))}.plot{grid-column:1/-1}.board>.sim{grid-column:2;grid-row:2}.plot .chart{flex-basis:205px}.summary{padding:0;grid-template-columns:repeat(2,minmax(0,1fr))}.summary>div{padding:14px 18px}.summary>div:nth-child(odd){border-left:0}.summary>div:nth-child(n+3){border-top:1px solid var(--border)}}
@media(max-width:660px){.board{grid-template-columns:minmax(0,1fr)}.board>.sim{grid-column:auto;grid-row:auto}.summary>div{padding:12px 13px;gap:4px}.summary strong{font-size:clamp(19px,5.6vw,24px)}.summary .muted{font-size:12px}.banner{margin:0 0 10px;gap:4px}.legend{gap:12px}.chart{font-size:11px;margin-top:15px}.plot .chart{flex-basis:190px}header .tools{width:100%;justify-content:space-between}.tools>button.primary{margin-left:auto}}
`;
const tip = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 9,
  fontSize: 13,
  boxShadow: "0 4px 14px #14243713",
};
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const day = 86400000;
const fmt = (n: number) => Math.round(n).toLocaleString(locale);
const dateLabel = (time: number) =>
  new Date(time).toLocaleDateString(locale, { month: "short", day: "numeric", timeZone: "UTC" });

type SliderProps = {
  label: string;
  value: number;
  display: string | number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
};
function Slider({ label, value, display, min, max, step = 1, onChange }: SliderProps) {
  return (
    <label className="slider">
      <span className="between">
        {label}
        <b>{display}</b>
      </span>
      <input
        aria-label={label}
        style={{ "--fill": (100 * (value - min)) / (max - min) + "%" } as React.CSSProperties}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
type Bill = {
  ledger?: string;
  id: string;
  party: string;
  type: "AR" | "AP";
  amount: number;
  due: number;
  currency: string;
};
const today = () => Math.floor(Date.now() / day) * day;
const sources = {
  stripe: "Stripe",
  odoo: "Odoo",
  google_sheets: "Google Sheets",
  microsoft_excel: "M365 Excel",
};
type Source = keyof typeof sources;
const defaults = {
  source: "stripe" as Source,
  file: "",
  sheet: "Invoices",
  cash: 0,
  rate: 17.5,
  pay: 6200,
};
const base = { delay: 7, staff: 18, ads: 35000 };
function demo(asOf: number): Bill[] {
  const clients = [
    "Viento Textiles",
    "Casa Romero",
    "Pacific Retail Co.",
    "Bruma Studio",
    "Oasis del Sur",
    "Costa Kitchens",
    "Sierra Hospitality",
  ];
  const vendors = [
    "Luz Logística",
    "Andén 42",
    "Cartón del Norte",
    "Cobalto Digital",
    "Northline Freight",
    "Taller Bravo",
    "Oficinas Centro",
  ];
  function bill(type: "AR" | "AP", i: number, amount: number, offset: number): Bill {
    const usd = i % 7 === 4;
    return {
      id: (type === "AR" ? "INV-" : "BIL-") + (4820 + i),
      party: (type === "AR" ? clients : vendors)[i % 7],
      type,
      amount: usd ? Math.round(amount / 17.5) : amount,
      currency: usd ? "USD" : "MXN",
      due: asOf + offset * day,
    };
  }
  return [
    ...[48200, 65750, 21800, 32400].map((v, i) => bill("AR", i, v, [-49, -23, -12, -5][i])),
    ...[24200, 38400, 13200].map((v, i) => bill("AP", i, v, [-35, -16, -2][i])),
    ...[
      124000, 209000, 154000, 262000, 114000, 191000, 302000, 96000, 166000, 250000, 128000, 244000,
      137000,
    ].map((v, i) => bill("AR", i + 4, v, 2 + 7 * i)),
    ...[
      15700, 72000, 28400, 56800, 72600, 35800, 54500, 63200, 74900, 28600, 58600, 72000, 45200,
    ].map((v, i) => bill("AP", i + 3, v, 4 + 7 * i)),
  ];
}

// Convert formatted dates and Excel serial days to a UTC calendar date.
// Slash dates follow the viewer's locale. ISO dates are unambiguous.
function dueDate(value: unknown) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0 && value < 100000)
    return Date.UTC(1899, 11, 30) + value * day;
  const str = String(value).trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/.exec(str);
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(str);
  if (!iso && !slash) throw new Error("Use YYYY-MM-DD due dates.");
  const dayFirst =
    new Intl.DateTimeFormat(locale)
      .formatToParts(new Date())
      .find((p) => p.type === "day" || p.type === "month")?.type === "day";
  const [y, m, d] = iso
    ? iso.slice(1).map(Number)
    : [+slash![3], +slash![dayFirst ? 2 : 1], +slash![dayFirst ? 1 : 2]];
  const t = Date.UTC(y, m - 1, d),
    date = new Date(t);
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d)
    throw new Error("Invalid due date: " + str);
  return t;
}

async function loadLedger(config: typeof defaults): Promise<Bill[]> {
  const { source, file, sheet } = config;
  let rows: Record<string, unknown>[], ledger: string | undefined;
  if (source === "stripe") {
    const { result } = await mist.connectors.query("stripe", "invoices", {
      status: "open",
      limit: 100,
      fields: [
        "number",
        "customer_name",
        "customer",
        "amount_remaining",
        "currency",
        "due_date",
        "created",
      ],
    });
    rows = result.data.map(
      (r: {
        id: string;
        number?: string;
        customer_name?: string;
        customer: string;
        amount_remaining: number;
        currency: string;
        due_date?: number;
        created: number;
      }) => ({
        id: r.number || r.id,
        party: r.customer_name || r.customer,
        type: "AR",
        amount: r.amount_remaining / 100,
        currency: r.currency,
        due: new Date((r.due_date ?? r.created) * 1000).toISOString(),
      }),
    );
  } else if (source === "odoo") {
    const { tools } = await mist.connectors.query("odoo", "tools", {});
    const tool = tools.find((t: { name: string }) => /^(odoo_)?search_read$/.test(t.name));
    if (!tool) throw new Error("Enable a read-only search_read tool for account.move in Odoo.");
    const { result } = await mist.connectors.query("odoo", "query", {
      tool: tool.name,
      arguments: {
        model: "account.move",
        domain: [
          ["state", "=", "posted"],
          ["amount_residual", ">", 0],
          ["move_type", "in", ["in_invoice", "out_invoice"]],
        ],
        fields: [
          "name",
          "partner_id",
          "move_type",
          "invoice_date_due",
          "amount_residual",
          "currency_id",
        ],
        limit: 100,
      },
    });
    if (result.isError) throw new Error(result.content?.[0]?.text || "Odoo read failed.");
    const response =
      result.structuredContent ??
      (result.content?.[0]?.text ? JSON.parse(result.content[0].text) : result);
    const records = response.records ?? response.result ?? response;
    if (!Array.isArray(records)) throw new Error("Expected account.move records from Odoo.");
    rows = records.map((r) => ({
      id: r.name,
      party: r.partner_id[1],
      type: r.move_type === "in_invoice" ? "AP" : "AR",
      amount: r.amount_residual,
      due: r.invoice_date_due,
      currency: r.currency_id[1],
    }));
  } else {
    if (!file.trim() || !sheet.trim())
      throw new Error("Enter a workbook URL or ID and a worksheet.");
    const params =
      source === "google_sheets"
        ? { spreadsheetId: file.trim(), range: "'" + sheet.replaceAll("'", "''") + "'!A1:F501" }
        : { shareUrl: file.trim(), worksheet: sheet, address: "A1:F501" };
    const data = await mist.connectors.query(source, "read_range", params);
    if (
      !["id", "party", "type", "amount", "currency", "due"].every((h) => data.headers?.includes(h))
    )
      throw new Error("Expected headers: id, party, type, amount, currency, due");
    ledger = JSON.stringify([data.spreadsheetId ?? data.itemId, sheet]);
    rows = data.rows;
  }
  const keys = new Set<string>();
  return rows.map((row, i) => {
    const id = String(row.id ?? "").trim(),
      party = String(row.party ?? "").trim();
    const amount = Number(row.amount),
      currency = String(row.currency).toUpperCase(),
      type = String(row.type).toUpperCase();
    if (
      !id ||
      !party ||
      (type !== "AR" && type !== "AP") ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !["MXN", "USD"].includes(currency) ||
      keys.has(type + id)
    ) {
      throw new Error(
        "Invalid or duplicate open invoice at row " +
          (i + 2) +
          ". Check amounts, type and currency.",
      );
    }
    keys.add(type + id);
    return { ledger, id, party, type, amount, currency, due: dueDate(row.due) };
  });
}

function approvalKey(scope: string, b: Bill) {
  return JSON.stringify([
    scope,
    b.ledger,
    b.id,
    b.party,
    b.currency,
    b.amount,
    scope === "demo" ? 0 : b.due,
  ]);
}

const buckets = ["Current", "1–15 days", "16–30 days", "31+ days"];
const finance = `
main{--accent:#4753ce;--line:#545fe2;--tint:#eff1ff;--in:#35ad9a;--out:#ed997a}
.dark main{--accent:#aab5ff;--line:#98a6ff;--tint:#222942;--in:#37b9a3;--out:#ef9979}
.config{display:grid;gap:13px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
.config label{display:grid;gap:5px;font-size:12px}
.aging{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:16px}
.aging button{align-items:stretch;flex-direction:column;text-align:left;padding:12px;gap:5px;border-color:transparent;background:var(--soft);box-shadow:none}
.aging button[aria-pressed=true]{border-color:var(--accent);background:var(--tint)}
.aging b{font-size:16px;letter-spacing:-.03em}
.aging em{background:var(--border);height:4px;border-radius:3px;margin-top:4px}
.aging i{display:block;height:100%;border-radius:3px;background:var(--accent)}
.bill{font-size:13px;display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:16px}
.due{text-align:right}
.queue .bill{gap:10px}
.bill button{font-size:12px}
.queue .bill button{min-width:76px}
.list{max-height:345px;overflow:auto;padding-right:5px}
.ledger{font-size:12px;color:var(--muted)}
@media(max-width:1100px){.aging{grid-template-columns:repeat(2,minmax(0,1fr))}.queue .bill{grid-template-columns:minmax(0,1fr) auto}.queue .bill .due{text-align:left;grid-row:2}.queue .bill button{grid-column:2;grid-row:1/3}}
@media(max-width:850px){.board .agingPanel{grid-column:1/-1;grid-row:3}.aging{grid-template-columns:repeat(4,minmax(0,1fr))}.aging button{padding:10px}.tools{flex-wrap:wrap}.banner .meta{font-size:11px}}
@media(max-width:660px){.board .agingPanel{grid-row:auto}.aging{grid-template-columns:repeat(2,minmax(0,1fr))}.bill{gap:8px}.banner button.quiet{padding:0}.banner .meta:not(.updated){display:none}.legend{gap:10px}.summary .meta{font-size:11px}.summary strong{font-size:20px}}
`;

export default function Cashflow() {
  const [asOf, setAsOf] = useState(today);
  const [bills, setBills] = useState(() => demo(asOf));
  const [config, setConfig] = useState(defaults),
    [applied, setApplied] = useState({ ...defaults, cash: 1245000 });
  const [source, setSource] = useState(""),
    [updated, setUpdated] = useState("");
  const [busy, setBusy] = useState(member),
    [open, setOpen] = useState(false),
    [error, setError] = useState("");
  const [scenario, setScenario] = useState(base),
    [currency, setCurrency] = useState("MXN");
  const [side, setSide] = useState("AR"),
    [bucket, setBucket] = useState(1);
  const [approved, setApproved] = useState<string[]>([]),
    [pending, setPending] = useState("");
  const [dbError, setDbError] = useState(""),
    [mail, setMail] = useState("gmail"),
    [matches, setMatches] = useState<Record<string, string>>({});
  const live = !!source;
  const mxn = (b: Bill) => b.amount * (b.currency === "USD" ? applied.rate : 1);
  const convert = (amount: number) => (currency === "USD" ? amount / applied.rate : amount);
  const price = (amount: number) => "$" + fmt(convert(amount));
  const compact = (amount: number) => {
    const n = Math.abs(amount);
    return (
      (amount < 0 ? "−$" : "$") +
      (n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1000 ? fmt(n / 1000) + "k" : fmt(n))
    );
  };
  const scope = live ? source : "demo";
  const key = (b: Bill) => approvalKey(scope, b);
  async function refresh() {
    if (!member) {
      setConfig(applied);
      setOpen(true);
      return;
    }
    setBusy(true);
    setError("");
    setDbError("");
    setMatches({});
    let ledger = defaults,
      selected = "",
      loaded = bills;
    try {
      const saved = await mist.storage.get("forecast");
      ledger = saved?.value ?? defaults;
      if (!saved?.value) {
        const { connectors } = await mist.connectors.list();
        if (connectors.odoo?.connected) ledger = { ...defaults, source: "odoo" };
        else if (!connectors.stripe?.connected)
          throw new Error("Choose an invoice source and connect it in Mist Connectors.");
      }
      setConfig(ledger);
      loaded = await loadLedger(ledger);
      const now = today();
      setAsOf(now);
      setBills(loaded);
      setApplied(ledger);
      setUpdated(timestamp());
      selected = sources[ledger.source];
      setSource(selected);
      setSide("AR");
      setBucket(1);
    } catch (e) {
      setError(message(e) + " Connect in Mist Connectors or request file access.");
      if (live) {
        setBusy(false);
        return;
      }
    }
    try {
      const keys: string[] = [];
      const scope = selected || "demo";
      const pendingKeys = loaded.filter((b) => b.type === "AP").map((b) => approvalKey(scope, b));
      // Mist's 'in' filter accepts up to 200 values per call.
      for (let i = 0; i < pendingKeys.length; i += 200) {
        const { records } = await mist.db.list("approvals", {
          where: { scope, key: { in: pendingKeys.slice(i, i + 200) } },
          limit: 500,
        });
        keys.push(...records.map((r) => r.data.key));
      }
      setApproved(keys);
    } catch (e) {
      setDbError(message(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (member) void refresh();
  }, []);
  async function apply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!member) {
      setApplied({ ...applied, pay: config.pay, rate: config.rate, cash: config.cash });
      setOpen(false);
      return;
    }
    setBusy(true);
    try {
      await mist.storage.set("forecast", config);
      setOpen(false);
      await refresh();
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }
  async function approve(b: Bill) {
    const id = key(b);
    setPending(id);
    try {
      if (member)
        await mist.db.insert("approvals", {
          scope,
          key: id,
          invoice: b.id,
          approvedAt: new Date().toISOString(),
        });
      setApproved((prev) => [...prev, id]);
    } catch (e) {
      setDbError(message(e) + " Refresh to retry.");
    } finally {
      setPending("");
    }
  }
  async function checkMail(b: Bill) {
    const id = mail + key(b);
    const set = (s: string) => setMatches((m) => ({ ...m, [id]: s }));
    if (!live) {
      set("Demo · " + ((Math.floor(b.amount) % 3) + 1) + " messages");
      return;
    }
    set("Checking…");
    try {
      const term = b.id.replace(/[^a-zA-Z0-9_./-]/g, " ").trim();
      if (!term) throw new Error("No searchable invoice ID.");
      const data =
        mail === "gmail"
          ? await mist.connectors.query("gmail", "search", { q: '"' + term + '"', maxResults: 20 })
          : await mist.connectors.query("outlook", "search_messages", { search: term, top: 20 });
      const count = data.messages?.length || 0;
      set(mail + " · " + count + (count === 20 ? "+" : "") + " matches");
    } catch (e) {
      set(message(e) + " Connect email in Mist Connectors.");
    }
  }
  function forecast({ delay, staff, ads }: typeof base) {
    let balance = applied.cash;
    return Array.from({ length: 13 }, (_, i) => {
      const week = bills.filter(
        (b) =>
          Math.floor(Math.max(0, (b.due - asOf) / day + (b.type === "AR" ? delay : 0)) / 7) === i,
      );
      const incoming = sum(week.filter((b) => b.type === "AR").map(mxn));
      const outgoing =
        sum(week.filter((b) => b.type === "AP").map(mxn)) + staff * applied.pay + ads;
      balance += incoming - outgoing;
      return {
        week: dateLabel(asOf + (i * 7 + 6) * day),
        incoming: convert(incoming),
        outgoing: -convert(outgoing),
        balance: convert(balance),
      };
    });
  }
  const series = forecast(scenario);
  const deficit = series.findIndex((w) => w.balance < 0),
    end = series[12].balance;
  const outstanding = (type: string) =>
    bills.filter((b) => b.type === type).sort((a, b) => a.due - b.due);
  const total = (list: Bill[]) => sum(list.map(mxn));
  const due = (b: Bill) =>
    b.due < asOf ? (asOf - b.due) / day + "d overdue" : "Due " + dateLabel(b.due);
  const aging = buckets.map((_, i) =>
    outstanding(side).filter((b) => {
      const late = (asOf - b.due) / day;
      return (late <= 0 ? 0 : late <= 15 ? 1 : late <= 30 ? 2 : 3) === i;
    }),
  );
  const queue = outstanding("AP").filter((b) => !approved.includes(key(b)));
  const metrics = [
    {
      label: "Opening cash",
      value: price(applied.cash),
      detail: currency + " · " + dateLabel(asOf),
      icon: Wallet,
    },
    {
      label: "Receivables",
      value: price(total(outstanding("AR"))),
      detail: price(total(outstanding("AR").filter((b) => b.due < asOf))) + " overdue",
      icon: ArrowDownLeft,
    },
    {
      label: "Payables",
      value: price(total(outstanding("AP"))),
      detail: queue.length + " awaiting approval",
      icon: ArrowUpRight,
    },
    {
      label: "Cash runway",
      value: deficit < 0 ? "13+ weeks" : deficit + " full weeks",
      detail: deficit < 0 ? "Within forecast" : "Shortfall · " + series[deficit].week,
      icon: Clock3,
    },
  ];
  return (
    <main>
      <style>{style + analytics + finance}</style>
      <div className="wrap">
        <header>
          <h1>
            <span className="mark">
              <Landmark size={23} />
            </span>
            Cashflow & invoice radar
          </h1>
          <div className="row tools">
            <div className="group">
              {["MXN", "USD"].map((c) => (
                <button key={c} aria-pressed={currency === c} onClick={() => setCurrency(c)}>
                  {c}
                </button>
              ))}
            </div>
            <button className="primary" disabled={busy || !!pending} onClick={refresh}>
              <RefreshCw size={15} />
              {busy ? "Refreshing…" : "Refresh"}
            </button>
            <ThemeButton />
          </div>
        </header>
        <div className="between banner">
          <button
            className="quiet"
            disabled={busy}
            aria-expanded={open}
            onClick={() => {
              if (!member) setConfig(applied);
              setOpen(!open);
            }}
          >
            <Database size={15} />
            {live ? source + " · " + bills.length + " open invoices" : "Demo data"} · Sources &
            assumptions
            <ChevronDown size={14} />
          </button>
          <span className={updated ? "meta updated" : "meta"}>
            {updated && "Updated " + updated + " · "}1 USD = {applied.rate} MXN
          </span>
        </div>
        {error && (
          <div className="help warn" role="alert">
            {live ? "Previous snapshot · " : "Demo · "}
            {error}
          </div>
        )}
        {live && (
          <div className="help">
            {source === "Stripe"
              ? "Stripe · receivables only. Immediate invoices use creation date. "
              : ""}
            Up to {["Odoo", "Stripe"].includes(source) ? 100 : 500} rows.{" "}
            {applied.cash === 0 ? "Set opening cash in assumptions. " : ""}Payroll and ads are
            modeled separately from bills.
          </div>
        )}
        {open && (
          <form onSubmit={apply} className="help">
            {!member ? (
              <p>
                Public demo · Sign in to connect Google Sheets, M365 Excel, Odoo or Stripe. Changes
                last until reload.
              </p>
            ) : (
              <>
                <div className="config">
                  <label>
                    Invoice ledger
                    <select
                      value={config.source}
                      onChange={(e) =>
                        setConfig({ ...config, source: e.target.value as Source, file: "" })
                      }
                    >
                      {Object.entries(sources).map(([value, title]) => (
                        <option key={value} value={value}>
                          {title}
                        </option>
                      ))}
                    </select>
                  </label>
                  {["google_sheets", "microsoft_excel"].includes(config.source) && (
                    <>
                      <label>
                        Workbook URL
                        <input
                          value={config.file}
                          required
                          onChange={(e) => setConfig({ ...config, file: e.target.value })}
                        />
                      </label>
                      <label>
                        Worksheet
                        <input
                          value={config.sheet}
                          required
                          onChange={(e) => setConfig({ ...config, sheet: e.target.value })}
                        />
                      </label>
                    </>
                  )}
                </div>
                <p>
                  Open invoices only · A1:F501 headers: id, party, type (AR/AP), amount, currency
                  (USD/MXN), due (YYYY-MM-DD).
                </p>
              </>
            )}
            <div className="config">
              {(["cash", "pay", "rate"] as const).map((field, i) => (
                <label key={field}>
                  {["Opening cash · MXN", "Weekly cost per person · MXN", "MXN per USD"][i]}
                  <input
                    type="number"
                    required
                    min={field === "rate" ? 0.01 : 0}
                    step=".01"
                    value={config[field]}
                    onChange={(e) => setConfig({ ...config, [field]: Number(e.target.value) })}
                  />
                </label>
              ))}
            </div>
            <p className="muted">
              Exclude payroll and ads from imported payables. Collection time starts at the due
              date. Overdue cash movements roll into week one.
            </p>
            <button disabled={busy || !!pending} className="primary">
              {member ? "Save & refresh" : "Apply assumptions"}
            </button>
          </form>
        )}
        <div className="stack">
          <section className="panel summary">
            {metrics.map(({ icon: Icon, label, value, detail }) => (
              <div key={label}>
                <span className="row muted">
                  <Icon size={16} />
                  {label}
                </span>
                <strong>{value}</strong>
                <span className="meta">{detail}</span>
              </div>
            ))}
          </section>
          <div className="board">
            <section className="panel plot">
              <div className="between">
                <h2>
                  <ChartNoAxesCombined />
                  13-week cashflow
                </h2>
                <span className="meta">
                  <CalendarDays size={14} />
                  {dateLabel(asOf)} – {series[12].week}
                </span>
              </div>
              <div className="row legend">
                {["Closing cash", "Cash in", "Cash out"].map((c, i) => (
                  <span className="row" key={c}>
                    <i style={{ background: ["var(--line)", "var(--in)", "var(--out)"][i] }} />
                    {c}
                  </span>
                ))}
              </div>
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={series} margin={{ left: 0, right: 10, top: 10 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                    <XAxis
                      dataKey="week"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={17}
                      tickMargin={9}
                      stroke="var(--muted)"
                    />
                    <YAxis
                      tickFormatter={compact}
                      width={67}
                      axisLine={false}
                      tickLine={false}
                      stroke="var(--muted)"
                    />
                    <Tooltip
                      contentStyle={tip}
                      cursor={{ fill: "var(--soft)" }}
                      formatter={(value) => currency + " " + fmt(Number(value))}
                    />
                    <ReferenceLine y={0} stroke="var(--muted)" />
                    <Bar
                      dataKey="incoming"
                      name="Cash in"
                      fill="var(--in)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={16}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="outgoing"
                      name="Cash out"
                      fill="var(--out)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={16}
                      isAnimationActive={false}
                    />
                    <Line
                      dataKey="balance"
                      name="Closing cash"
                      type="linear"
                      stroke="var(--line)"
                      strokeWidth={3}
                      dot={{ r: 3.5, strokeWidth: 2, fill: "var(--surface)" }}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="panel sim">
              <div className="between">
                <h2>
                  <SlidersHorizontal />
                  Scenario
                </h2>
                <button className="quiet" onClick={() => setScenario(base)}>
                  <RotateCcw size={14} />
                  Reset
                </button>
              </div>
              <Slider
                label="Collection delay"
                value={scenario.delay}
                min={0}
                max={60}
                display={scenario.delay + " days"}
                onChange={(delay) => setScenario({ ...scenario, delay })}
              />
              <Slider
                label="Headcount"
                value={scenario.staff}
                min={0}
                max={60}
                display={scenario.staff}
                onChange={(staff) => setScenario({ ...scenario, staff })}
              />
              <Slider
                label="Weekly ad spend"
                value={scenario.ads}
                min={0}
                max={150000}
                step={2500}
                display={price(scenario.ads)}
                onChange={(ads) => setScenario({ ...scenario, ads })}
              />
              <div className="outcome">
                <div>
                  <small>Week 13 balance</small>
                  <strong style={{ color: end < 0 ? "var(--warn)" : undefined }}>
                    {"$" + fmt(end)}
                  </strong>
                </div>
                <div>
                  <small>Net change</small>
                  <strong
                    style={{ color: end < convert(applied.cash) ? "var(--warn)" : "var(--good)" }}
                  >
                    {compact(end - convert(applied.cash))}
                  </strong>
                </div>
              </div>
            </section>
            <section className="panel agingPanel">
              <div className="between head">
                <h2>
                  <Clock3 />
                  Invoice aging
                </h2>
                <div className="group">
                  {["AR", "AP"].map((s) => (
                    <button key={s} aria-pressed={side === s} onClick={() => setSide(s)}>
                      {s === "AR" ? "Receivables" : "Payables"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="aging">
                {aging.map((list, i) => (
                  <button key={i} aria-pressed={bucket === i} onClick={() => setBucket(i)}>
                    <small>{buckets[i]}</small>
                    <b>{price(total(list))}</b>
                    <em>
                      <i
                        style={{
                          width: (100 * total(list)) / (total(outstanding(side)) || 1) + "%",
                        }}
                      />
                    </em>
                  </button>
                ))}
              </div>
              <div className="between head">
                <small>
                  {aging[bucket].length} {side === "AR" ? "client" : "vendor"} invoices
                </small>
                <select
                  value={mail}
                  onChange={(e) => {
                    setMail(e.target.value);
                    setMatches({});
                  }}
                  aria-label="Email source"
                >
                  <option value="gmail">Gmail</option>
                  <option value="outlook">Outlook</option>
                </select>
              </div>
              <div className="list">
                {aging[bucket].map((b) => (
                  <div key={b.id} className="item bill">
                    <div>
                      <b>{b.party}</b>
                      <small>
                        {b.id} · {dateLabel(b.due)}
                      </small>
                      {matches[mail + key(b)] && (
                        <small role="status">{matches[mail + key(b)]}</small>
                      )}
                    </div>
                    <div className="due">
                      <b>{price(mxn(b))}</b>
                      <small className={b.due < asOf ? "warn" : ""}>{due(b)}</small>
                    </div>
                    <button
                      aria-label={"Check email for " + b.id}
                      title="Check email"
                      className="icon"
                      onClick={() => checkMail(b)}
                    >
                      <Mail size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel queue">
              <div className="between head">
                <h2>
                  <ClipboardCheck />
                  Approval queue
                </h2>
                <small>{queue.length} pending</small>
              </div>
              <p className="ledger head">
                {live
                  ? "Internal approval only · No payments sent"
                  : "Demo approvals · No payments sent"}
              </p>
              {dbError && (
                <p role="alert" className="warn">
                  {dbError}
                </p>
              )}
              {!queue.length && <p className="muted">No pending bills</p>}
              <div className="list">
                {queue.map((b) => (
                  <div className="item bill" key={b.id}>
                    <div>
                      <b>{b.party}</b>
                      <small>{b.id}</small>
                    </div>
                    <div className="due">
                      {price(mxn(b))}
                      <small className={b.due < asOf ? "warn" : ""}>{due(b)}</small>
                    </div>
                    <button
                      disabled={busy || !!pending || !!dbError || (live && !!error)}
                      onClick={() => approve(b)}
                    >
                      <Check size={14} />
                      {pending === key(b) ? "Saving…" : "Approve"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
