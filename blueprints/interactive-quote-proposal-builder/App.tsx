import {
  Moon,
  Sun,
  RefreshCw,
  RotateCcw,
  PenTool,
  Plus,
  Minus,
  Check,
  Eye,
  EyeOff,
  Save,
  Copy,
  Printer,
  Layers,
  ShieldCheck,
  ShieldAlert,
  ArrowUpRight,
} from "lucide-react";
import { useEffect, useState } from "react";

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
const quoteStyle = `
main{--accent:#5644c8;--tint:#f1efff;--bg:#f5f5f9}
.dark main{--accent:#b5a9ff;--tint:#2a2546;--bg:#101016}
.editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:start}
.top,.actions{flex-wrap:wrap}
.toolbar{margin-bottom:14px}.toolbar select{width:175px}.builder{gap:15px}.builder .section{padding-top:16px}
.fields{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.fields label, .buyer{display:grid;gap:6px;font-size:12px;color:var(--muted)}
.fields input,.buyer select{color:var(--ink)}
.section{border-top:1px solid var(--border);padding-top:20px}
.tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}
.tiers button{display:grid;text-align:left;justify-content:stretch;align-content:start;padding:14px;gap:6px}
.tiers button[aria-pressed=true]{background:var(--tint);border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.tiers b{font-size:16px;letter-spacing:-.04em}
.tiers small{font-weight:550;line-height:1.45}
.tiers svg{color:var(--accent)}
.quantity>div:first-child{flex:1}.stepper{border:1px solid var(--border);border-radius:8px;gap:2px}
.stepper button{border:0;box-shadow:none}
.stepper b{width:36px;text-align:center}
.extra{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;min-height:52px;cursor:pointer;font-size:13px}
.extra+.extra{border-top:1px solid var(--border)}
.extra input{accent-color:var(--accent)}
.guard{background:var(--soft);border:1px solid var(--border);border-radius:9px;padding:15px;font-size:13px}
.guard strong{font-size:17px}
.sheet{padding:0;box-shadow:0 8px 24px #12122a09}
.cover{border-radius:12px 12px 0 0;position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(115deg,#191738,#343070 60%,#6450bd);color:white;padding:23px 32px}
.cover h2{font:400 clamp(34px,3.5vw,50px)/1.1 'Instrument Serif',Georgia,serif;letter-spacing:-.025em;max-width:82%;margin:22px 0 7px}
.cover .brand{font:650 17px 'Space Grotesk',Manrope,sans-serif;letter-spacing:-.04em}
.cover .row{color:#e1dfff;font-size:13px}
.cover .ribbon{position:absolute;right:0;top:0;height:100%;width:52%;z-index:-1}
.paper{padding:21px 32px}
.paper small{font-size:12px}
.client{font-size:21px;font-weight:800;letter-spacing:-.035em}
.align{text-align:right}
.lineItem{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;padding:11px 0;border-bottom:1px solid var(--border);font-size:13px}
.lineItem small{display:block;margin-top:3px}
.invoice{margin:19px 0 14px;border-top:1px solid var(--border)}
.totals{display:grid;gap:9px;font-size:13px}
.total{border-top:1px solid var(--border);margin-top:7px;padding-top:14px;font-weight:750}
.total strong{font-size:30px;letter-spacing:-.045em;color:var(--accent)}
.printTools{border-top:1px solid var(--border);padding:16px var(--pad);background:var(--soft);border-radius:0 0 12px 12px;display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap}
.result{color:var(--accent);font-size:13px}
.share .sheet{box-shadow:0 10px 36px #12122a14}

@media(max-width:1060px){.editor{gap:16px}.tiers button{padding:11px}.cover,.paper{padding:23px}.tiers{gap:7px}}
@media(min-width:981px){.sheet{position:sticky;top:16px}}
@media(max-width:850px){.tiers{grid-template-columns:1fr}.tiers button{grid-template-columns:1fr auto;align-items:center;gap:4px 10px}.tiers small{grid-column:1/-1}.fields{grid-template-columns:1fr}.cover,.paper{padding:18px}.cover h2{max-width:95%}.total strong{font-size:25px}.toolbar{gap:10px}.cover .ribbon{opacity:.6}.actions button{font-size:12px}.top{gap:6px}}
@media(max-width:660px){.editor{grid-template-columns:minmax(0,1fr)}.top{width:100%}.top .group{margin-right:auto}.toolbar select{max-width:48%}.toolbar .actions{width:100%;justify-content:space-between;gap:6px}.toolbar .actions>button{padding:6px 8px}.cover h2{font-size:36px}.sheet{scroll-margin:12px}.actions select{max-width:42%}.previewLink{display:flex;justify-content:space-between;font-size:15px;background:linear-gradient(115deg,#191738,#343070 60%,#6450bd);color:white;padding:14px 18px;position:relative;isolation:isolate;overflow:hidden;border:none}.previewLink .ribbon{position:absolute;width:35%;height:100%;right:0;opacity:.42;z-index:-1}.previewLink strong{font-size:22px;letter-spacing:-.03em}.previewLink:hover:not(:disabled){background:#343070}.fields{grid-template-columns:1fr 1fr;gap:8px}.printTools button{flex:1}.editor.share .sheet{grid-row:1}}
@media(min-width:661px){.previewLink{display:none}}
@media print{
 html,body,#mist-app-root,main,.wrap,.editor,.sheet{display:block!important;overflow:visible!important;width:100%;padding:0;min-height:0;position:static}
 main,.dark main{--ink:#111827;--muted:#455166;--surface:white;--border:#dce1ec;--accent:#352583;--good:#146353;background:white;color:var(--ink);color-scheme:light}
 header,.toolbar,.builder,.printTools,.notice,.previewLink{display:none!important}
 .sheet{border:0;box-shadow:none!important}
 .cover{color:var(--ink);background:none;padding:0 0 22px;border-bottom:2px solid var(--accent)}
 .cover .row{color:var(--muted)}.cover .ribbon{display:none}.paper{padding:22px 0}
 .lineItem,.totals{break-inside:avoid}
}
`;
type Quote = {
  client: string;
  project: string;
  tier: number;
  extras: number[];
  qty: number;
  rebate: number;
  issued: number;
};
const initial = (): Quote => ({
  client: "Casa Origen",
  project: "Retail rollout",
  tier: 1,
  extras: [0, 2],
  qty: 6,
  rebate: 0,
  issued: Date.now(),
});
function validQuote(q: Quote) {
  return (
    q &&
    typeof q.client === "string" &&
    typeof q.project === "string" &&
    [0, 1, 2].includes(q.tier) &&
    Number.isInteger(q.qty) &&
    q.qty >= 1 &&
    q.qty <= 100 &&
    Number.isInteger(q.rebate) &&
    q.rebate >= 0 &&
    q.rebate <= 25 &&
    Number.isFinite(q.issued) &&
    Array.isArray(q.extras) &&
    q.extras.every((i) => [0, 1, 2, 3].includes(i))
  );
}
const samples = [
  initial(),
  {
    ...initial(),
    client: "Nopal Studio",
    project: "Flagship · Roma Norte",
    qty: 1,
    tier: 2,
    extras: [1, 3],
  },
  {
    ...initial(),
    client: "Pacific Market",
    project: "California",
    qty: 14,
    tier: 0,
    extras: [1, 2, 3],
  },
];

function CoverArt({ id = "thread" }) {
  return (
    <svg
      viewBox="0 0 290 215"
      preserveAspectRatio="xMaxYMid slice"
      className="ribbon"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2=".2">
          <stop stopColor="#c5b8ff" stopOpacity=".12" />
          <stop offset=".52" stopColor="#eee9ff" />
          <stop offset="1" stopColor="#b8a6ff" stopOpacity=".35" />
        </linearGradient>
      </defs>
      {Array.from({ length: 45 }, (_, i) => (
        <path
          key={i}
          d={`M ${-30 + i * 1.6} 245 C ${182 + i * 3} ${216 - i * 2.8}, ${16 + i * 2} ${-38 + i * 5}, 326 ${-20 + i * 3.8}`}
          stroke={"url(#" + id + ")"}
          strokeWidth="1.1"
        />
      ))}
    </svg>
  );
}

export default function Proposal() {
  const [es, setEs] = useState(locale.toLowerCase().startsWith("es"));
  const t = (en: string, spanish: string) => (es ? spanish : en);
  const [quote, setQuote] = useState(initial);
  const [share, setShare] = useState(false),
    [busy, setBusy] = useState(member);
  const [customers, setCustomers] = useState<string[]>([]),
    [updated, setUpdated] = useState("");
  const [proposals, setProposals] = useState<Quote[]>([]),
    [notice, setNotice] = useState(""),
    [problem, setProblem] = useState("");
  const [fallback, setFallback] = useState(false);
  const [feedError, setFeedError] = useState("");
  const update = (change: Partial<Quote>) => {
    setQuote((q) => ({ ...q, ...change }));
    setNotice("");
    setFallback(false);
  };
  const price = (amount: number) =>
    "$" +
    amount.toLocaleString(es ? "es-MX" : "en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const date = (time: number) =>
    new Date(time).toLocaleDateString(es ? "es-MX" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const plans = [
    {
      name: t("Essential", "Esencial"),
      price: 1250,
      cost: 855,
      scope: t("Floor plan & fixture list", "Plano y lista de mobiliario"),
    },
    {
      name: t("Studio", "Estudio"),
      price: 2150,
      cost: 1220,
      scope: t("Essential + 3D renders", "Esencial + renders 3D"),
    },
    {
      name: t("Signature", "Integral"),
      price: 3450,
      cost: 1770,
      scope: t("Studio + site direction", "Estudio + dirección en sitio"),
    },
  ];
  const options = [
    { name: t("Wayfinding system", "Sistema de señalización"), price: 950, cost: 480 },
    { name: t("Lighting design", "Diseño de iluminación"), price: 1250, cost: 810 },
    { name: t("Launch photography", "Fotografía de apertura"), price: 1650, cost: 995 },
    { name: t("Staff training", "Capacitación del equipo"), price: 800, cost: 420 },
  ];
  const plan = plans[quote.tier],
    extras = options.filter((_, i) => quote.extras.includes(i));
  const volume = quote.qty >= 10 ? 12 : quote.qty >= 5 ? 8 : quote.qty >= 3 ? 4 : 0;
  const lines = [
    {
      name: plan.name,
      detail: plan.scope + " · " + quote.qty + " × " + price(plan.price),
      amount: plan.price * quote.qty,
    },
    ...extras.map((x) => ({ name: x.name, detail: t("One-time", "Pago único"), amount: x.price })),
  ];
  const subtotal = lines.reduce((a, x) => a + x.amount, 0);
  const discount = (plan.price * quote.qty * volume) / 100;
  const concession = ((subtotal - discount) * quote.rebate) / 100;
  const total = subtotal - discount - concession;
  const costs = plan.cost * quote.qty + extras.reduce((a, x) => a + x.cost, 0);
  const margin = 100 * (1 - costs / total),
    safe = margin >= 30;
  const heading = t("Project proposal", "Propuesta de proyecto");
  const client = quote.client.trim() || t("Client", "Cliente");
  const summary = [
    [t("Subtotal", "Subtotal"), price(subtotal)],
    [
      t("Volume discount", "Descuento por volumen") + " · " + volume + "%",
      (discount ? "−" : "") + price(discount),
    ],
    ...(concession
      ? [
          [
            t("Additional discount", "Descuento adicional") + " · " + quote.rebate + "%",
            "−" + price(concession),
          ],
        ]
      : []),
  ];
  const terms = t(
    "Prices in USD, before tax. Valid for 30 days.",
    "Precios en USD antes de impuestos. Vigencia de 30 días.",
  );
  const text = [
    "Loma Studio · " + heading,
    client + " · " + quote.project,
    date(quote.issued),
    "",
    ...lines.map((l) => l.name + " · " + l.detail + "   " + price(l.amount)),
    "",
    ...summary.map((row) => row.join("   ")),
    "Total USD   " + price(total),
    terms,
  ].join("\n");
  async function sync() {
    setBusy(true);
    setProblem("");
    setFeedError("");
    await Promise.all([
      mist.db
        .list("proposals", { limit: 100, orderBy: "created_at", desc: true })
        .then(({ records }) => {
          const quotes = records.map((r) => r.data.quote).filter(validQuote);
          setProposals(quotes);
          if (quotes.length !== records.length)
            setProblem(
              t(
                "Some saved proposals have invalid fields.",
                "Hay propuestas guardadas con datos inválidos.",
              ),
            );
        })
        .catch((e) => setProblem(message(e))),
      mist.connectors
        .query("stripe", "customers", { limit: 100, fields: ["name"] })
        .then(({ result }) => {
          setCustomers(
            result.data
              .map((c: { name?: string }) => c.name)
              .filter((n: unknown) => typeof n === "string" && n.trim()),
          );
          setUpdated(timestamp());
        })
        .catch((e) => {
          setCustomers([]);
          setUpdated("");
          setFeedError(message(e));
        }),
    ]);
    setBusy(false);
  }
  useEffect(() => {
    if (member) {
      void sync();
      mist.storage
        .get("language")
        .then(({ value }) => {
          if (["es", "en"].includes(value)) setEs(value === "es");
        })
        .catch((e) => setProblem(message(e)));
    }
  }, []);
  async function save() {
    setBusy(true);
    setProblem("");
    setNotice("");
    try {
      if (member)
        await mist.db.insert("proposals", {
          client: quote.client,
          quote,
          total,
          currency: "USD",
          language: es ? "es" : "en",
        });
      setProposals((prev) => [quote, ...prev]);
      setNotice(
        member
          ? t("Saved to Mist", "Guardada en Mist")
          : t("Saved for this session", "Guardada en esta sesión"),
      );
    } catch (e) {
      setProblem(message(e));
    } finally {
      setBusy(false);
    }
  }
  // Mist's iframe permits downloads but not modal print dialogs. Export just
  // the client document, including its print CSS, without cloning the editor.
  function printProposal() {
    if (window.self === window.top) {
      window.print();
      return;
    }
    const paper = document.getElementById("proposal")!.cloneNode(true) as HTMLElement;
    paper.querySelector(".printTools")?.remove();
    const html =
      '<!doctype html><html lang="' +
      (es ? "es" : "en") +
      '"><meta charset="utf-8"><title>' +
      heading +
      "</title><style>*{box-sizing:border-box}body{margin:0}" +
      style +
      quoteStyle +
      '</style><main><div class="wrap" style="max-width:800px">' +
      paper.outerHTML +
      "</div></main></html>";
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = es ? "propuesta.html" : "proposal.html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    setNotice(
      t("Open the downloaded proposal to print.", "Abre la propuesta descargada para imprimir."),
    );
  }
  async function copy() {
    const manual = () => {
      setFallback(true);
      setNotice(t("Copy the selected text below.", "Copia el texto seleccionado."));
    };
    if (window.self !== window.top) return manual();
    try {
      await navigator.clipboard.writeText(text);
      setNotice(t("Summary copied", "Resumen copiado"));
      setFallback(false);
    } catch {
      manual();
    }
  }
  const available = [...proposals, ...samples];
  return (
    <main lang={es ? "es" : "en"}>
      <style>{style + quoteStyle}</style>
      <div className="wrap">
        <header>
          <h1>
            <span className="mark">
              <PenTool size={21} />
            </span>
            {share ? heading : t("Proposal builder", "Cotizador de proyectos")}
          </h1>
          <div className="row top">
            <div className="group">
              {["EN", "ES"].map((lang) => (
                <button
                  key={lang}
                  aria-pressed={es === (lang === "ES")}
                  onClick={() => {
                    setEs(lang === "ES");
                    setNotice("");
                    if (member)
                      mist.storage
                        .set("language", lang.toLowerCase())
                        .catch((e) => setProblem(message(e)));
                  }}
                >
                  {lang}
                </button>
              ))}
            </div>
            <ThemeButton label={t("Switch theme", "Cambiar tema")} />
            <button
              aria-pressed={share}
              onClick={() => {
                setShare(!share);
                setNotice("");
                setFallback(false);
              }}
            >
              {share ? <EyeOff size={16} /> : <Eye size={16} />}
              {share
                ? t("Exit client view", "Salir de vista cliente")
                : t("Client share view", "Vista del cliente")}
            </button>
          </div>
        </header>
        {!share && (
          <div className="between toolbar">
            <div className="row meta">
              {member ? (
                <>
                  <button className="quiet" disabled={busy} onClick={sync}>
                    <RefreshCw size={14} />
                    {t("Refresh", "Actualizar")}
                  </button>
                  {updated && t("Updated ", "Actualizado ") + updated}
                </>
              ) : (
                t("Demo · Session only", "Demo · Solo esta sesión")
              )}
            </div>
            <div className="row actions">
              <button className="quiet" onClick={() => update(initial())}>
                <RotateCcw size={14} />
                {t("Reset", "Reiniciar")}
              </button>
              <select
                aria-label={t("Load proposal", "Cargar propuesta")}
                value=""
                onChange={(e) => {
                  update(available[Number(e.target.value)]);
                }}
              >
                <option value="" disabled>
                  {t("Load proposal", "Cargar propuesta")}
                </option>
                {available.map((q, i) => (
                  <option key={i} value={i}>
                    {i >= proposals.length ? "Demo · " : ""}
                    {q.client} · {q.project} · {q.qty} · {date(q.issued)}
                  </option>
                ))}
              </select>
              <button
                disabled={busy || !quote.client.trim() || !quote.project.trim()}
                className="primary"
                onClick={save}
              >
                <Save size={15} />
                {t("Save", "Guardar")}
              </button>
            </div>
          </div>
        )}
        {!share && (problem || feedError) && (
          <div className="panel notice warn" role="alert">
            {problem}{" "}
            {feedError &&
              t(
                "Connect Stripe in Mist Connectors or request access. ",
                "Conecta Stripe en Mist Connectors o solicita acceso. ",
              ) + feedError}
          </div>
        )}
        {!share && notice && (
          <p className="result notice" role="status">
            {notice}
          </p>
        )}
        <div className={"editor" + (share ? " share" : "")}>
          {!share && (
            <button
              className="previewLink"
              onClick={() =>
                document.getElementById("proposal")?.scrollIntoView({ behavior: "smooth" })
              }
            >
              <CoverArt id="previewThread" />
              <span className="row">
                {t("Preview", "Ver propuesta")}
                <ArrowUpRight size={16} />
              </span>
              <strong>{price(total)}</strong>
            </button>
          )}
          <section className="panel stack builder">
            {!share && (
              <>
                <div className="fields">
                  <label>
                    {t("Client", "Cliente")}
                    <input
                      maxLength={70}
                      value={quote.client}
                      onChange={(e) => update({ client: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("Project", "Proyecto")}
                    <input
                      maxLength={70}
                      value={quote.project}
                      onChange={(e) => update({ project: e.target.value })}
                    />
                  </label>
                </div>
                {customers.length > 0 && (
                  <label className="buyer">
                    {t("Stripe customer", "Cliente de Stripe")}
                    <select value="" onChange={(e) => update({ client: e.target.value })}>
                      <option value="" disabled>
                        {t("Choose a customer", "Elige un cliente")}
                      </option>
                      {customers.map((c, i) => (
                        <option key={i}>{c}</option>
                      ))}
                    </select>
                  </label>
                )}
              </>
            )}
            <div className={share ? "" : "section"}>
              <div className="between">
                <h2>
                  <Layers />
                  {t("Select a package", "Elige un paquete")}
                </h2>
                <small>{t("USD per location", "USD por tienda")}</small>
              </div>
              <div className="tiers">
                {plans.map((p, i) => (
                  <button
                    key={i}
                    aria-pressed={quote.tier === i}
                    onClick={() => update({ tier: i })}
                  >
                    <span className="between">
                      {p.name}
                      {i === quote.tier && <Check size={15} />}
                    </span>
                    <b>{"$" + p.price.toLocaleString(es ? "es-MX" : "en-US")}</b>
                    <small>{p.scope}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="between quantity">
              <div>
                <b>{t("Locations", "Tiendas")}</b>
                <div className="meta">
                  {t("3+  4% off · 5+  8% · 10+  12%", "3+ ahorra 4% · 5+ 8% · 10+ 12%")}
                </div>
              </div>
              <div className="row stepper">
                <button
                  className="icon"
                  aria-label={t("Remove location", "Quitar tienda")}
                  disabled={quote.qty <= 1}
                  onClick={() => update({ qty: quote.qty - 1 })}
                >
                  <Minus size={16} />
                </button>
                <b>{quote.qty}</b>
                <button
                  className="icon"
                  aria-label={t("Add location", "Agregar tienda")}
                  disabled={quote.qty >= 100}
                  onClick={() => update({ qty: quote.qty + 1 })}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            <div className="section">
              <div className="between" style={{ marginBottom: 9 }}>
                <h2>
                  <Plus />
                  {t("Optional services", "Servicios adicionales")}
                </h2>
                <small>{t("One-time", "Pago único")}</small>
              </div>
              {options.map((x, i) => (
                <label key={i} className="extra">
                  <input
                    type="checkbox"
                    checked={quote.extras.includes(i)}
                    onChange={(e) =>
                      update({
                        extras: e.target.checked
                          ? [...quote.extras, i]
                          : quote.extras.filter((id) => id !== i),
                      })
                    }
                  />
                  <span>{x.name}</span>
                  <b>{price(x.price)}</b>
                </label>
              ))}
            </div>
            {!share && (
              <div className="guard">
                <div className="between">
                  <b className={"row " + (safe ? "good" : "warn")}>
                    {safe ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
                    {t("Gross margin", "Margen bruto")} · {margin.toFixed(1)}%
                  </b>
                  <span className={safe ? "muted" : "warn"}>
                    {safe
                      ? t("30% minimum", "Mínimo 30%")
                      : t("Below 30% · Review pricing", "Menos de 30% · Revisa el precio")}
                  </span>
                </div>
                <div className="between" style={{ marginTop: 12 }}>
                  <label htmlFor="rebate">{t("Additional discount", "Descuento adicional")}</label>
                  <b>{quote.rebate}%</b>
                </div>
                <input
                  id="rebate"
                  style={{ "--fill": quote.rebate * 4 + "%" } as React.CSSProperties}
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={quote.rebate}
                  onChange={(e) => update({ rebate: Number(e.target.value) })}
                />
                <div className="between">
                  <small>
                    {t("Internal cost", "Costo interno")} · {price(costs)}
                  </small>
                  <small>
                    {t("Profit", "Utilidad")} · {price(total - costs)}
                  </small>
                </div>
              </div>
            )}
          </section>
          <article className="panel sheet" id="proposal">
            <div className="cover">
              <CoverArt />
              <div className="brand row">
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M1 21 11 3h5L6 21Zm8 0 7-13 3 5-5 8Zm8 0 4-6 3 6Z" fill="currentColor" />
                </svg>
                Loma Studio
              </div>
              <h2>{heading}</h2>
              <span className="row">{quote.project}</span>
            </div>
            <div className="paper">
              <div className="between">
                <div>
                  <small>{t("Prepared for", "Preparada para")}</small>
                  <div className="client">{client}</div>
                </div>
                <div className="align">
                  <small>{t("Issued", "Emisión")}</small>
                  <div>{date(quote.issued)}</div>
                </div>
              </div>
              <div className="invoice">
                {lines.map((l) => (
                  <div key={l.name} className="lineItem">
                    <div>
                      <b>{l.name}</b>
                      <small>{l.detail}</small>
                    </div>
                    <b>{price(l.amount)}</b>
                  </div>
                ))}
              </div>
              <div className="totals">
                {summary.map(([label, v], i) => (
                  <div key={label} className={"between " + (i ? "good" : "muted")}>
                    <span>{label}</span>
                    <b>{v}</b>
                  </div>
                ))}
                <div className="between total">
                  <span>Total USD</span>
                  <strong>{price(total)}</strong>
                </div>
                <small>{terms}</small>
              </div>
            </div>
            <div className="printTools">
              {share && notice && (
                <p className="result" role="status">
                  {notice}
                </p>
              )}
              <button onClick={copy}>
                <Copy size={15} />
                {t("Copy summary", "Copiar resumen")}
              </button>
              <button className="primary" onClick={printProposal}>
                <Printer size={15} />
                {t("Print proposal", "Imprimir propuesta")}
              </button>
              {fallback && (
                <textarea
                  aria-label={t("Copy manually", "Copiar manualmente")}
                  rows={7}
                  readOnly
                  value={text}
                  autoFocus
                  onFocus={(e) => e.target.select()}
                />
              )}
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}
