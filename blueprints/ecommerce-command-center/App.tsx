import {
  Moon,
  Sun,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  ArrowLeftRight,
  Package,
  SlidersHorizontal,
  Activity,
  Plug,
  ChevronDown,
  TrendingUp,
  CircleDollarSign,
  ReceiptText,
  ChartPie,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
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

const channels = ["Shopify", "Mercado Libre", "Stripe direct"];
const colors = ["var(--line)", "var(--second)", "#dc9334"];
const money = (value: number) => "$" + fmt(value);
const short = (value: number) =>
  value < 1e6 ? money(value) : "$" + (value / 1e6).toFixed(2) + "M";
type Sale = { day: number; channel: number; amount: number; count: number };
type Alert = { id: string; sku?: string; name: string; qty: number; pace: number; art?: number };
type Payment = { id: string; channel: string; kind: string; amount: number; time: number };
type Snapshot = {
  scope: string;
  sales: Sale[];
  stock: Alert[];
  payments: Payment[];
  sources: string[];
  errors: string[];
  updated: string;
  asOf: number;
};
const midnight = () => Math.floor(Date.now() / day) * day;
function demo(): Snapshot {
  const asOf = midnight();
  const orders = [
    [
      18, 21, 24, 19, 28, 34, 25, 23, 18, 31, 38, 33, 36, 27, 21, 29, 31, 41, 34, 37, 55, 47, 39,
      44, 59, 42, 40, 52, 64, 58,
    ],
    [
      9, 11, 14, 9, 16, 12, 15, 17, 13, 21, 18, 10, 20, 16, 17, 22, 19, 16, 25, 21, 28, 24, 18, 27,
      25, 24, 35, 30, 29, 36,
    ],
    [
      4, 2, 6, 5, 3, 9, 8, 7, 4, 6, 7, 9, 4, 5, 6, 4, 8, 7, 12, 9, 11, 14, 9, 8, 12, 9, 11, 7, 16,
      13,
    ],
  ];
  const sales = orders.flatMap((series, channel) =>
    series.map((count, i) => ({
      day: asOf - (29 - i) * day,
      channel,
      count,
      amount: count * ([879, 685, 64 * 17.5][channel] + ((i * 71 + channel * 53) % 235)),
    })),
  );
  const stock = [
    { id: "NS-BTL-750", name: "Sierra bottle · Sage", qty: 0, pace: 9, art: 0 },
    { id: "NS-TOT-02", name: "Cabo weekend tote", qty: 12, pace: 6, art: 1 },
    { id: "NS-MUG-350", name: "Baja travel mug", qty: 23, pace: 7, art: 2 },
    { id: "NS-BTL-500", name: "Sierra bottle · Dune", qty: 36, pace: 8, art: 3 },
    { id: "NS-TOT-04", name: "Cabo tote · Midnight", qty: 44, pace: 7, art: 4 },
  ];
  const payments = [
    {
      id: "DP-4821",
      channel: "Stripe",
      kind: "Dispute · needs response",
      amount: 1480,
      time: asOf,
    },
    { id: "#18420", channel: "Shopify", kind: "Refund", amount: 899, time: asOf - day },
    { id: "CH-2794", channel: "Stripe", kind: "Refund", amount: 64 * 17.5, time: asOf - 2 * day },
    {
      id: "DP-4798",
      channel: "Stripe",
      kind: "Dispute · under review",
      amount: 2490,
      time: asOf - 3 * day,
    },
    { id: "#18309", channel: "Shopify", kind: "Refund", amount: 715, time: asOf - 4 * day },
  ];
  return { scope: "demo", sales, stock, payments, sources: [], errors: [], updated: "", asOf };
}

// Use UTC buckets for all storefronts. Stripe processes storefront orders too.
// Only explicitly marked direct charges contribute additional sales.
async function readSales(rate: number): Promise<Snapshot> {
  const asOf = midnight();
  const sales: Sale[] = [],
    stock: Alert[] = [],
    payments: Payment[] = [],
    sources: string[] = [],
    errors: string[] = [];
  const since = asOf - 29 * day;
  const convert = (amount: unknown, currency: string) => {
    const code = currency?.toUpperCase();
    if (!["USD", "MXN"].includes(code) || amount == null || !Number.isFinite(Number(amount))) {
      throw new Error("Invalid amount or unsupported currency. Use MXN or USD.");
    }
    return Number(amount) * (code === "USD" ? rate : 1);
  };
  const requests = [
    ["shopify", "orders", { limit: 50, query: "created_at:>=" + new Date(since).toISOString() }],
    ["shopify", "inventory", { limit: 50 }],
    [
      "mercado_libre",
      "list_orders",
      {
        limit: 50,
        compact: true,
        from: new Date(since).toISOString(),
        to: new Date().toISOString(),
      },
    ],
    [
      "stripe",
      "charges",
      {
        limit: 50,
        fields: ["amount", "amount_refunded", "currency", "created", "paid", "metadata"],
      },
    ],
    ["stripe", "disputes", { limit: 50, fields: ["amount", "currency", "created", "status"] }],
  ] as const;
  const responses = await Promise.allSettled(
    requests.map(([name, action, params]) => mist.connectors.query(name, action, params)),
  );
  let scope = "live";
  const units = new Map<string, number>();
  responses.forEach((response, i) => {
    const [provider, action] = requests[i];
    const label = [
      "Shopify orders",
      "Shopify inventory",
      "Mercado Libre",
      "Stripe charges",
      "Stripe disputes",
    ][i];
    try {
      if (response.status === "rejected") throw response.reason;
      const payload = response.value;
      const rows =
        provider === "stripe"
          ? payload.result?.data
          : provider === "mercado_libre"
            ? payload.results
            : payload.records;
      if (!Array.isArray(rows)) throw new Error(payload.note || "Unexpected connector response");
      const nextSales: Sale[] = [],
        nextPayments: Payment[] = [],
        nextStock: Alert[] = [];
      for (const row of rows) {
        if (action === "inventory") {
          if (row.inventoryQuantity == null || row.inventoryItem?.tracked === false) continue;
          const pace = (units.get(row.sku) || 0) / 30;
          if (row.inventoryQuantity <= (pace ? pace * 7 : 5))
            nextStock.push({
              id: row.id,
              sku: row.sku,
              name: row.product.title,
              qty: row.inventoryQuantity,
              pace,
            });
          continue;
        }
        const time =
          provider === "stripe"
            ? Number(row.created) * 1000
            : Date.parse(row.createdAt || row.date_created);
        if (!Number.isFinite(time)) throw new Error("Missing order date");
        if (time < since || time >= asOf + day) continue;
        const date = Math.floor(time / day) * day;
        if (action === "orders") {
          if (
            row.cancelledAt ||
            !["PAID", "PARTIALLY_REFUNDED", "REFUNDED"].includes(row.displayFinancialStatus)
          )
            continue;
          const total = row.totalPriceSet.shopMoney,
            refund = row.totalRefundedSet.shopMoney;
          const refunded = convert(refund.amount, refund.currencyCode);
          if (refunded)
            nextPayments.push({
              id: row.name,
              kind: "Refund",
              amount: refunded,
              time,
              channel: "Shopify",
            });
          nextSales.push({
            day: date,
            channel: 0,
            count: 1,
            amount: convert(total.amount, total.currencyCode),
          });
        } else if (action === "list_orders" && row.status === "paid") {
          nextSales.push({
            day: date,
            channel: 1,
            count: 1,
            amount: convert(row.total_amount, row.currency_id),
          });
        } else if (action === "charges" && row.paid) {
          if (row.amount_refunded > 0)
            nextPayments.push({
              id: row.id,
              kind: "Refund",
              amount: convert(row.amount_refunded, row.currency) / 100,
              time,
              channel: "Stripe",
            });
          if (row.metadata?.channel === "direct")
            nextSales.push({
              day: date,
              channel: 2,
              count: 1,
              amount: convert(row.amount, row.currency) / 100,
            });
        } else if (action === "disputes") {
          nextPayments.push({
            id: row.id,
            kind: "Dispute · " + row.status.replaceAll("_", " "),
            amount: convert(row.amount, row.currency) / 100,
            time,
            channel: "Stripe",
          });
        }
      }
      if (action === "orders")
        for (const order of rows) {
          if (
            order.cancelledAt ||
            !["PAID", "PARTIALLY_REFUNDED"].includes(order.displayFinancialStatus)
          )
            continue;
          for (const line of order.lineItems.nodes)
            if (line.sku) units.set(line.sku, (units.get(line.sku) || 0) + line.quantity);
        }
      if (action === "inventory") scope = "shopify:" + payload.shop;
      stock.push(...nextStock);
      sources.push(label);
      sales.push(...nextSales);
      payments.push(...nextPayments);
    } catch (error) {
      errors.push(label + " · " + message(error));
    }
  });
  return {
    scope,
    asOf,
    sales,
    stock: stock.sort((a, b) => a.qty - b.qty),
    payments: payments.sort((a, b) => b.time - a.time),
    sources,
    errors,
    updated: sources.length ? timestamp() : "",
  };
}

function Product({ art }: { art?: number }) {
  if (art == null) return <Package size={22} />;
  const color = ["#54887d", "#c38b51", "#546381", "#d49b79", "#465061"][art];
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="8" fill={color} opacity=".15" />
      <ellipse cx="20" cy="34" rx="12" ry="2" fill={color} opacity=".25" />
      {art === 1 || art === 4 ? (
        <>
          <path d="M14 17V11a6 6 0 0 1 12 0v6" stroke={color} strokeWidth="2.5" fill="none" />
          <path d="M8 14H32L34 33H6Z" fill={color} />
          <path d="M13 14L12 33M27 14L28 33" stroke="#ffffff66" strokeWidth="2" />
        </>
      ) : (
        <>
          <rect
            x={art === 2 ? 10 : 15}
            y={art === 2 ? 10 : 5}
            width={art === 2 ? 20 : 10}
            height="5"
            fill="#333a46"
            rx="2"
          />
          <rect
            x={art === 2 ? 11 : 12}
            y={art === 2 ? 14 : 10}
            width={art === 2 ? 18 : 16}
            height={art === 2 ? 20 : 24}
            rx="4"
            fill={color}
          />
          <path d="M15 15V30" stroke="#ffffff50" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      <path d="M17 24l3-4 3 4" stroke="white" fill="none" />
    </svg>
  );
}

const commerce = `
.legend button{padding:5px 2px;min-height:34px;font-size:12px;color:var(--ink);box-shadow:none;background:transparent;border:0;border-radius:4px}
.legend button[aria-pressed=false]{color:var(--muted)}
.legend button[aria-pressed=false] i{opacity:.35}
.legend button[aria-pressed=true]{text-decoration:underline;text-underline-offset:5px}
.legend{margin-top:6px}.plot .chart{margin-top:10px}
@media(max-width:850px){.legend button{min-height:42px}.legend{gap:9px}}
.spark{width:70px;height:27px;margin-left:auto}
.metric{display:flex;align-items:center;gap:5px}
.metric .meta{font-size:12px}
.pace{display:grid;grid-template-columns:minmax(0,1fr) 110px 100px 100px;align-items:center;gap:12px;font-size:13px}
.pace label{cursor:pointer;min-height:44px}
.pace small{display:block}
.pace .status{font-size:12px}
.pace .ordered{text-decoration:line-through;color:var(--muted)}
.issue{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:14px;font-size:13px}
@media(max-width:1100px){.spark{display:none}.pace{grid-template-columns:minmax(0,1fr) 64px 74px 78px}}
@media(max-width:850px){.pace{grid-template-columns:minmax(0,1fr) auto}.pace .status,.pace .onhand{display:none}.pace .mini{display:block}.pace>div>svg{display:none}}
@media(min-width:851px){.pace .mini{display:none}}
@media(max-width:660px){.pace>div>svg{display:block}.banner .meta:not(.updated){display:none}.banner button.quiet{padding:0;text-align:left;font-size:12px}.metric .meta{font-size:11px}.summary strong{letter-spacing:-.04em}}
`;
type Task = { id: string; version: number; data: { variant: string; done: boolean } };
function readTask(row: { id: string; version: number; data: Record<string, unknown> }): Task {
  const { variant, done } = row.data;
  if (typeof variant !== "string" || typeof done !== "boolean")
    throw new Error("Unexpected restock record. Check the restocks table.");
  return { id: row.id, version: row.version, data: { variant, done } };
}
export default function Commerce() {
  const [data, setData] = useState(demo);
  const [busy, setBusy] = useState(false),
    [details, setDetails] = useState(false);
  const [period, setPeriod] = useState(14),
    [rate, setRate] = useState(17.5);
  const [tasks, setTasks] = useState<Task[]>([]),
    [pending, setPending] = useState("");
  const [error, setError] = useState(""),
    [ready, setReady] = useState(!member);
  const [cost, setCost] = useState(43),
    [spend, setSpend] = useState(16),
    [attribution, setAttribution] = useState(62);
  const [filter, setFilter] = useState("All");
  const [channel, setChannel] = useState<number | null>(null);
  const live = data.sources.length > 0;
  const available = ["Shopify orders", "Mercado Libre", "Stripe charges"].map(
    (feed) => !live || data.sources.includes(feed),
  );
  const salesLoaded = available.some(Boolean);
  async function refresh() {
    if (!member) {
      setDetails(true);
      return;
    }
    setBusy(true);
    setReady(false);
    setError("");
    try {
      const result = await readSales(rate);
      const snapshot = result.sources.length ? result : { ...demo(), errors: result.errors };
      setData(snapshot);
      setChannel(null);
      setTasks([]);
      const variants = snapshot.stock.map((s) => s.id);
      const { records } = await mist.db.list("restocks", {
        where: { scope: snapshot.scope, variant: { in: variants } },
        limit: 500,
        orderBy: "updated_at",
        desc: true,
      });
      setTasks(records.map(readTask));
      setReady(true);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (member) {
      void refresh();
      mist.storage
        .get("period")
        .then(({ value }) => {
          if ([7, 14, 30].includes(value)) setPeriod(value);
        })
        .catch((e) => setError(message(e)));
    }
  }, []);
  async function toggle({ id: variant, sku }: Alert) {
    const previous = tasks.find((t) => t.data.variant === variant);
    const task = { variant, sku: sku || variant, done: !previous?.data.done, scope: data.scope };
    setPending(variant);
    setError("");
    try {
      const result = !member
        ? { record: { id: variant, version: 1, data: task } }
        : previous
          ? await mist.db.update("restocks", previous.id, task, {
              expectedVersion: previous.version,
            })
          : await mist.db.insert("restocks", task);
      const saved = readTask(result.record);
      setTasks((current) => [saved, ...current.filter((t) => t.data.variant !== variant)]);
    } catch (e) {
      setError(message(e) + " · Refresh before retrying.");
    } finally {
      setPending("");
    }
  }
  const start = data.asOf - (period - 1) * day;
  const sales = data.sales.filter(
    (s) => s.day >= start && (channel === null || s.channel === channel),
  );
  const series = Array.from({ length: period }, (_, i) => {
    const date = start + i * day,
      records = sales.filter((s) => s.day === date);
    const counts = channels.map((_, j) =>
      sum(records.filter((r) => r.channel === j).map((r) => r.count)),
    );
    return {
      date: dateLabel(date),
      ...counts,
      orders: sum(counts),
      revenue: sum(records.map((r) => r.amount)),
    };
  });
  const revenue = sum(series.map((s) => s.revenue)),
    count = sum(series.map((s) => s.orders));
  const margin = 100 - cost - spend;
  const metrics = [
    {
      label: "Gross revenue",
      icon: CircleDollarSign,
      value: short(revenue),
      detail: "MXN · " + period + " days",
      values: series.map((s) => s.revenue),
    },
    {
      label: "Paid orders",
      icon: ShoppingBag,
      value: fmt(count),
      detail: (count / period).toFixed(1) + " per day",
      values: series.map((s) => s.orders),
    },
    {
      label: "Average order",
      icon: ReceiptText,
      value: count ? money(revenue / count) : "—",
      detail: "MXN per order",
      values: series.map((s) => (s.orders ? s.revenue / s.orders : 0)),
    },
    {
      label: "Est. margin",
      icon: ChartPie,
      value: revenue ? margin + "%" : "—",
      detail: short((revenue * margin) / 100) + " after ads",
      values: series.map((s) => (s.revenue * margin) / 100),
    },
  ];
  const issues = data.payments.filter(
    (p) => p.time >= start && (filter === "All" || p.kind.startsWith(filter)),
  );
  return (
    <main>
      <style>{style + analytics + commerce}</style>
      <div className="wrap">
        <header>
          <h1>
            <span className="mark">
              <ShoppingBag size={22} />
            </span>
            Commerce command center
          </h1>
          <div className="row tools">
            <div className="group">
              {[7, 14, 30].map((p) => (
                <button
                  key={p}
                  aria-pressed={period === p}
                  onClick={() => {
                    setPeriod(p);
                    if (member) mist.storage.set("period", p).catch((e) => setError(message(e)));
                  }}
                >
                  {p}D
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
          <button className="quiet" aria-expanded={details} onClick={() => setDetails(!details)}>
            <Plug size={16} />
            {live
              ? "Live sample · " + data.sources.length + "/5 feeds"
              : "Demo · Connect Shopify, Mercado Libre & Stripe"}
            <ChevronDown size={14} />
          </button>
          <span className={data.updated ? "meta updated" : "meta"}>
            {data.updated && "Updated " + data.updated + " · "}MXN · {dateLabel(start)} –{" "}
            {dateLabel(data.asOf)} UTC
          </span>
        </div>
        {details && (
          <div className="help">
            {!member && (
              <p>
                Mexico & US demo · Changes last until reload. Sign in to Mist to use live data and
                shared lists.
              </p>
            )}
            <p>
              Connect Shopify, Mercado Libre and Stripe in Mist Connectors or request access, then
              refresh. Latest 50 per feed. Only Stripe charges with metadata.channel = direct add
              sales. Payment events can overlap.
            </p>
            <p>
              Refunds use the original order or charge date. Low stock uses up to 30 days of sampled
              Shopify sales. Costs and ad performance are estimates.
            </p>
            <label>
              MXN per USD · applied on live refresh
              <input
                type="number"
                step=".01"
                min="1"
                max="100"
                disabled={!member || busy}
                value={rate}
                onChange={(e) => setRate(Math.max(1, Math.min(100, Number(e.target.value))))}
              />
            </label>
            {live && <span>{data.sources.join(" · ")}</span>}
          </div>
        )}
        {data.errors.length > 0 && (
          <details className="help warn">
            <summary>
              Connect missing accounts in Mist Connectors or request access · {data.errors.length}{" "}
              feeds unavailable
            </summary>
            {data.errors.map((e) => (
              <p key={e}>{e}</p>
            ))}
          </details>
        )}
        <div className="stack">
          <section className="panel summary">
            {metrics.map(({ label, value, detail, icon: Icon, values }, i) => {
              const low = Math.min(...values),
                span = Math.max(...values) - low || 1;
              return (
                <div key={label}>
                  <span className="row muted">
                    <Icon size={15} />
                    {label}
                  </span>
                  <strong>{salesLoaded ? value : "—"}</strong>
                  <div className="metric">
                    <span className="meta">{salesLoaded ? detail : "Feed unavailable"}</span>
                    <svg className="spark" viewBox="0 0 70 27" aria-hidden="true">
                      <polyline
                        stroke={colors[i % 2]}
                        fill="none"
                        strokeLinejoin="round"
                        strokeWidth="1.8"
                        points={values
                          .map(
                            (v, j) =>
                              (j * 70) / (period - 1) + "," + (24 - ((v - low) * 20) / span),
                          )
                          .join(" ")}
                      />
                    </svg>
                  </div>
                </div>
              );
            })}
          </section>
          <div className="board">
            <section className="panel plot">
              <div className="between">
                <h2>
                  <Activity />
                  Order velocity
                </h2>
                <span className="meta">{period} days · UTC</span>
              </div>
              <div className="row legend">
                {channels.map(
                  (c, i) =>
                    available[i] && (
                      <button
                        title={channel === i ? "Show all channels" : "Filter sales by " + c}
                        key={c}
                        aria-pressed={channel === null ? undefined : channel === i}
                        onClick={() => setChannel(channel === i ? null : i)}
                      >
                        <i style={{ background: colors[i] }} />
                        {c}
                      </button>
                    ),
                )}
              </div>
              <div className="chart">
                {!salesLoaded ? (
                  <p className="muted">Connect a sales feed to see orders.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={series} margin={{ right: 18, left: 0, top: 10 }}>
                      <defs>
                        {colors.map((color, i) => (
                          <linearGradient
                            id={"gradient" + i}
                            key={color}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor={color} stopOpacity=".23" />
                            <stop offset="100%" stopColor={color} stopOpacity=".01" />
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid
                        vertical={false}
                        stroke="var(--border)"
                        strokeDasharray="4 4"
                      />
                      <XAxis
                        dataKey="date"
                        minTickGap={25}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={10}
                        stroke="var(--muted)"
                      />
                      <YAxis
                        allowDecimals={false}
                        width={34}
                        axisLine={false}
                        tickLine={false}
                        stroke="var(--muted)"
                      />
                      <Tooltip
                        contentStyle={tip}
                        cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }}
                      />
                      {channels.map(
                        (c, i) =>
                          available[i] &&
                          (channel === null || channel === i) && (
                            <Area
                              key={c}
                              type="monotone"
                              name={c}
                              dataKey={String(i)}
                              strokeWidth={2.6}
                              stroke={colors[i]}
                              fill={"url(#gradient" + i + ")"}
                              isAnimationActive={false}
                            />
                          ),
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>
            <section className="panel sim">
              <div className="between">
                <h2>
                  <SlidersHorizontal />
                  Margin simulator
                </h2>
                <button
                  className="quiet"
                  onClick={() => {
                    setCost(43);
                    setSpend(16);
                    setAttribution(62);
                  }}
                >
                  <RotateCcw size={14} />
                  Reset
                </button>
              </div>
              <Slider
                label="Product & fulfillment costs"
                value={cost}
                display={cost + "%"}
                min={10}
                max={90}
                onChange={setCost}
              />
              <Slider
                label="Ad spend / revenue"
                value={spend}
                display={spend + "%"}
                min={1}
                max={50}
                onChange={setSpend}
              />
              <Slider
                label="Ad-attributed sales"
                value={attribution}
                display={attribution + "%"}
                min={0}
                max={100}
                onChange={setAttribution}
              />
              <div className="outcome">
                <div>
                  <small>After ads</small>
                  <strong style={{ color: margin < 0 ? "var(--warn)" : undefined }}>
                    {salesLoaded ? short((revenue * margin) / 100) : "—"}
                  </strong>
                </div>
                <div>
                  <small>ROAS</small>
                  <strong>{revenue ? (attribution / spend).toFixed(2) + "×" : "—"}</strong>
                </div>
                <TrendingUp size={23} color="var(--accent)" />
              </div>
            </section>
            <section className="panel">
              <div className="between head">
                <h2>
                  <Package />
                  Restock queue
                </h2>
                <small>
                  {
                    data.stock.filter((s) => !tasks.find((t) => t.data.variant === s.id)?.data.done)
                      .length
                  }{" "}
                  open · 14-day target
                </small>
              </div>
              {error && (
                <p role="alert" className="warn">
                  {error}
                </p>
              )}
              {!data.stock.length && (
                <p className="muted">
                  {data.sources.includes("Shopify inventory")
                    ? "No low stock in sample"
                    : "Inventory unavailable"}
                </p>
              )}
              {data.stock.map((s) => {
                const done = tasks.find((t) => t.data.variant === s.id)?.data.done || false;
                const status =
                  s.qty <= 0
                    ? "Stockout"
                    : s.pace
                      ? Math.floor(s.qty / s.pace) + "d left"
                      : "Low stock";
                return (
                  <div key={s.id} className="pace item">
                    <div className="row">
                      <Product art={s.art} />
                      <div>
                        <b className={done ? "ordered" : ""}>{s.name}</b>
                        <small>{s.sku || s.id}</small>
                        <small className="mini">
                          {s.qty} left · {status}
                        </small>
                      </div>
                    </div>
                    <div className="onhand">
                      {s.qty} units<small>On hand</small>
                    </div>
                    <div className="status">
                      <span className="row">
                        <i className={done ? "dot good" : "dot warn"} />
                        {done ? "Ordered" : status}
                      </span>
                    </div>
                    <label className="row">
                      <input
                        type="checkbox"
                        disabled={!ready || !!pending}
                        checked={done}
                        aria-label={"Ordered " + s.name}
                        onChange={() => toggle(s)}
                      />
                      {pending === s.id
                        ? "Saving…"
                        : done
                          ? "Ordered"
                          : s.pace
                            ? "Order " + Math.ceil(14 * s.pace - s.qty)
                            : "Order"}
                    </label>
                  </div>
                );
              })}
            </section>
            <section className="panel">
              <div className="between head">
                <h2>
                  <ArrowLeftRight />
                  Payment monitor
                </h2>
                <select
                  aria-label="Payment type"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["All", "Refund", "Dispute"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </div>
              {issues.length === 0 && <p className="muted">No matching events in loaded feeds.</p>}
              {issues.map((p) => (
                <div key={p.channel + p.id} className="item issue">
                  <div>
                    <span className="row">
                      <i className={p.kind.startsWith("Dispute") ? "dot warn" : "dot muted"} />
                      {p.kind}
                    </span>
                    <small>
                      {p.channel} · {p.id}
                    </small>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <b>{money(p.amount)}</b>
                    <small>{dateLabel(p.time)}</small>
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
