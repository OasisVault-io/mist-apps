import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ArrowLeftRight,
  Boxes,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDollarSign,
  Clock3,
  Download,
  FileText,
  Kanban,
  LayoutDashboard,
  List,
  Menu,
  Moon,
  Package,
  PanelLeft,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  RefreshCw,
  Search,
  Settings2,
  ShoppingCart,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

// FORK HERE. Rates are display units per USD. New books use currency as their
// immutable base. Settings can change display currency without rewriting history.
// Omit a connector to keep it offline. No credentials belong in this file.
const COMPANY_CONFIG = {
  name: "Forma Supply",
  tagline: "Furniture & lighting",
  accent: "#405be8",
  locale: "en" as Locale,
  currency: "USD" as Currency,
  fx: { USD: 1, MXN: 17.5, EUR: 0.92 },
  tax: 16,
  modules: {
    overview: true,
    sales: true,
    purchasing: true,
    inventory: true,
    accounting: true,
    crm: true,
    team: true,
    settings: true,
  },
  customFields: {
    customer: [{ key: "territory", en: "Territory", es: "Territorio", type: "text" }],
  } as Partial<Record<Kind, ExtraField[]>>,
  connectors: {
    // stripe:{action:"balance",params:{}},
    // google_sheets:{action:"read_range",params:{spreadsheetId:"YOUR_ID",range:"Orders!A1:F"}},
  } as Partial<Record<Connector, { action: string; params: Record<string, unknown> }>>,
  startWithDemo: true,
};

type Locale = "en" | "es";
type Currency = "MXN" | "USD" | "EUR";
type Theme = "light" | "dark";
type Module = keyof typeof tabs;
type Company = Pick<
  typeof COMPANY_CONFIG,
  "name" | "tagline" | "accent" | "currency" | "tax" | "fx"
> & { base: Currency };
type Prefs = { locale: Locale; theme: Theme; modules: Record<Module, boolean> };
const integrations = {
  stripe: "Stripe",
  shopify: "Shopify",
  mercado_libre: "Mercado Libre",
  odoo: "Odoo",
  google_sheets: "Google Sheets",
  microsoft_excel: "Microsoft Excel",
  gmail: "Gmail",
  outlook: "Outlook",
};
type Connector = keyof typeof integrations;
const modules: Record<Module, [string, string, LucideIcon]> = {
  overview: ["Overview", "Resumen", LayoutDashboard],
  sales: ["Sales & invoicing", "Ventas y facturas", FileText],
  purchasing: ["Purchasing", "Compras", ShoppingCart],
  inventory: ["Inventory", "Inventario", Boxes],
  accounting: ["Accounting", "Contabilidad", ChartNoAxesCombined],
  crm: ["CRM & projects", "CRM y proyectos", Kanban],
  team: ["Team & expenses", "Equipo y gastos", Users],
  settings: ["Settings", "Configuración", Settings2],
};
const moduleKeys = Object.keys(modules) as Module[];
const tabs = {
  overview: [],
  sales: ["invoice", "quote", "order", "customer"],
  purchasing: ["po", "bill", "vendor"],
  inventory: ["product", "warehouse", "movement"],
  accounting: ["ledger"],
  crm: ["deal", "task"],
  team: ["employee", "expense", "leave"],
  settings: [],
} as const;
type Kind = (typeof tabs)[Module][number];
const names: Record<Kind, [string, string, string, string]> = {
  invoice: ["Invoices", "Facturas", "New invoice", "Nueva factura"],
  quote: ["Quotes", "Cotizaciones", "New quote", "Nueva cotización"],
  order: ["Sales orders", "Pedidos", "New sales order", "Nuevo pedido"],
  customer: ["Customers", "Clientes", "Add customer", "Agregar cliente"],
  po: ["Purchase orders", "Órdenes de compra", "New PO", "Nueva OC"],
  bill: ["Vendor bills", "Cuentas por pagar", "New bill", "Nueva cuenta"],
  vendor: ["Vendors", "Proveedores", "Add vendor", "Agregar proveedor"],
  product: ["Products", "Productos", "Add SKU", "Agregar SKU"],
  warehouse: ["Warehouses", "Almacenes", "Add warehouse", "Agregar almacén"],
  movement: ["Movements", "Movimientos", "Adjust stock", "Ajustar stock"],
  ledger: ["Journal", "Diario", "New entry", "Nuevo asiento"],
  deal: ["Deals", "Oportunidades", "New deal", "Nueva oportunidad"],
  task: ["Project tasks", "Tareas", "New task", "Nueva tarea"],
  employee: ["Employees", "Personal", "Add employee", "Agregar empleado"],
  expense: ["Expense claims", "Gastos", "Log expense", "Registrar gasto"],
  leave: ["Time off", "Ausencias", "Request leave", "Solicitar permiso"],
};
const labels: Record<string, [string, string]> = {
  draft: ["Draft", "Borrador"],
  sent: ["Sent", "Enviada"],
  partial: ["Partial", "Parcial"],
  paid: ["Paid", "Pagada"],
  overdue: ["Overdue", "Vencida"],
  converted: ["Converted", "Convertida"],
  open: ["Open", "Abierta"],
  received: ["Received", "Recibida"],
  pending: ["Pending", "Pendiente"],
  approved: ["Approved", "Aprobada"],
  rejected: ["Rejected", "Rechazada"],
  active: ["Active", "Activo"],
  inactive: ["Inactive", "Inactivo"],
  lead: ["Lead", "Prospecto"],
  qualified: ["Qualified", "Calificado"],
  proposal: ["Proposal", "Propuesta"],
  won: ["Won", "Ganada"],
  lost: ["Lost", "Perdida"],
  todo: ["To do", "Por hacer"],
  doing: ["In progress", "En curso"],
  done: ["Done", "Hecha"],
  income: ["Income", "Ingreso"],
  expense: ["Expense", "Gasto"],
  purchase: ["Purchase", "Compra"],
  opening: ["Opening balance", "Saldo inicial"],
  adjustment: ["Adjustment", "Ajuste"],
  transfer: ["Transfer", "Traslado"],
  sale: ["Sale", "Venta"],
  receipt: ["Receipt", "Recepción"],
  low: ["Low stock", "Stock bajo"],
  available: ["In stock", "Disponible"],
};
const stages = ["lead", "qualified", "proposal", "won", "lost"];
type ExtraField = {
  key: string;
  en: string;
  es: string;
  type: "text" | "date" | "number" | "email";
  required?: boolean;
};
type Fields = Record<string, string>;
type Line = { product: string; description: string; qty: number; price: number; cost: number };
type Row = {
  kind: Kind;
  id: string;
  at: string;
  v: Fields;
  lines?: Line[];
  source?: string;
  // Posted amounts are signed integer minor units, exclusive of tax for net.
  net?: number;
  cogs?: number;
  removed?: boolean;
  by?: string;
};
type Revision = Row & { tx: string; prev: string; key: string; count: number };
type State = { generation: string; head: string; company: Company; demo: boolean };
type Saved<T> = { id: string; version: number; data: T };
type Workspace = { root: Saved<State>; history: Revision[] };
type Mist = {
  context: { locale: string; userDisplayName: string };
  theme: { get(): Theme; set(t: Theme): void; subscribe(fn: (t: Theme) => void): () => void };
  db: {
    list<T>(
      table: string,
      options: { orderBy: string; desc: boolean; limit: number; offset: number },
    ): Promise<{ records: Saved<T>[]; hasMore: boolean }>;
    insert(table: string, data: State): Promise<{ record: Saved<State> }>;
    bulkInsert(table: string, data: Revision[]): Promise<{ inserted: number }>;
    update(
      table: string,
      id: string,
      patch: State,
      options: { expectedVersion: number },
    ): Promise<{ record: Saved<State> }>;
    clear(table: string): Promise<unknown>;
  };
  storage: {
    get(key: string): Promise<{ value?: Prefs } | null>;
    set(key: string, value: Prefs): Promise<unknown>;
  };
  kb: {
    search(
      query: string,
    ): Promise<{ sources: { title: string; text: string; source_url?: string }[]; error?: string }>;
  };
  connectors: {
    query(
      connector: string,
      action: string,
      params: Record<string, unknown>,
    ): Promise<{ note?: string; connected?: boolean; [key: string]: unknown }>;
  };
};
declare global {
  interface Window {
    mist: Mist;
  }
}
const uid = () => crypto.randomUUID();
const day = (offset = 0, from = new Date()) => {
  const date = new Date(from);
  date.setDate(date.getDate() + offset);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
const time = (date: string) => new Date(date + "T12:00:00");
const cents = (value: string | number) => Math.round((Number(value) || 0) * 100);
const sum = <T,>(rows: T[], fn: (row: T) => number) => rows.reduce((n, row) => n + fn(row), 0);
const subtotal = (r: Row) => sum(r.lines ?? [], (line) => Math.round(line.qty * line.price));
const total = (r: Row) =>
  r.lines ? Math.round((subtotal(r) * (100 + Number(r.v.tax))) / 100) : cents(r.v.amount);
const paid = (r: Row) => cents(r.v.paid);
const outstanding = (r: Row) => total(r) - paid(r);
const flow = (r: Row) => (["income", "opening"].includes(r.v.type) ? total(r) : -total(r));
const revenue = (r: Row) => (r.v.type === "income" ? (r.net ?? total(r)) : 0);
const overhead = (r: Row) => (r.v.type === "expense" ? (r.net ?? total(r)) : 0);
const cogs = (r: Row) => r.cogs ?? 0;
const doc = (k: Kind) => ["quote", "order", "invoice", "po"].includes(k);
const make = (kind: Kind, v: Fields, source?: string): Row => ({
  kind,
  v,
  id: uid(),
  at: new Date().toISOString(),
  source,
});
const change = (r: Row, patch: Fields): Row => ({
  ...r,
  v: { ...r.v, ...patch },
  at: new Date().toISOString(),
});
const byKind = (rows: Row[], k: Kind) => rows.filter((r) => r.kind === k);
const dollars = (amount: number) => String(amount / 100);

function account(r: Row, amount: number, date = day()) {
  const invoice = r.kind === "invoice";
  const inventoryPurchase = r.kind === "bill" && r.v.type === "purchase";
  const entry = make(
    "ledger",
    {
      name: r.v.name,
      date,
      amount: dollars(amount),
      type: invoice ? "income" : inventoryPurchase ? "purchase" : "expense",
      party: r.v.party ?? r.v.employee ?? "",
      category: r.v.category ?? "",
    },
    r.id,
  );
  // Cumulative allocation gives the last payment the rounding remainder.
  const allocate = (basis: number) =>
    Math.round((basis * (paid(r) + amount)) / total(r)) - Math.round((basis * paid(r)) / total(r));
  entry.net = invoice
    ? allocate(subtotal(r))
    : r.kind === "bill"
      ? cents(r.v.subtotal || r.v.amount)
      : amount;
  entry.cogs = invoice
    ? allocate(sum(r.lines ?? [], (line) => Math.round(line.qty * line.cost)))
    : 0;
  return entry;
}
function movements(r: Row, date = day()) {
  return (r.lines ?? [])
    .filter((line) => line.product)
    .map((line) =>
      make(
        "movement",
        {
          name: r.v.name,
          date,
          product: line.product,
          warehouse: r.v.warehouse,
          qty: String((r.kind === "invoice" ? -1 : 1) * line.qty),
          type: r.kind === "invoice" ? "sale" : "receipt",
        },
        r.id,
      ),
    );
}
function settle(r: Row, amount: number, date = day()) {
  const full = amount === outstanding(r);
  return [
    change(r, { status: full ? "paid" : "partial", paid: dollars(paid(r) + amount) }),
    account(r, amount, date),
    ...(full && r.kind === "invoice" ? movements(r, date) : []),
  ];
}
function balances(rows: Row[]) {
  const stock = new Map<string, number>();
  const add = (product: string, warehouse: string, n: number) => {
    for (const key of [product, product + "/" + warehouse])
      stock.set(key, Math.round(((stock.get(key) ?? 0) + n) * 1e6) / 1e6);
  };
  for (const { v } of byKind(rows, "movement")) {
    add(v.product, v.warehouse, Number(v.qty));
    if (v.to) add(v.product, v.to, -Number(v.qty));
  }
  return stock;
}

// Each action stages immutable row revisions, then publishes them with one
// version-checked pointer swap. Uncommitted writes never enter any view.
const stores = ["directory", "documents", "ledger", "movements"];
function storeFor(k: Kind) {
  if (["customer", "vendor", "product", "employee", "warehouse"].includes(k)) return "directory";
  return k === "ledger" ? "ledger" : k === "movement" ? "movements" : "documents";
}
const table = (store: string, generation: string) => "erp_" + store + "_" + generation;
function batch(rows: Row[], prev: string) {
  const tx = uid();
  return rows.map((r) => ({ ...r, tx, prev, count: rows.length, key: uid() }));
}
function chain(all: Revision[], head: string) {
  const groups = new Map<string, Revision[]>();
  for (const row of all) {
    if (!groups.has(row.tx)) groups.set(row.tx, []);
    groups.get(row.tx)!.push(row);
  }
  const ordered: Revision[] = [];
  while (head) {
    const group = groups.get(head);
    if (
      !group ||
      group.length !== group[0].count ||
      group.some((r) => r.prev !== group[0].prev || r.count !== group.length)
    )
      throw Error("Incomplete revision / Revisión incompleta");
    groups.delete(head);
    for (const row of group) ordered.push(row);
    head = group[0].prev;
  }
  return ordered;
}
function current(history: Row[]) {
  const latest = new Map<string, Row>();
  for (const row of history) if (!latest.has(row.id)) latest.set(row.id, row);
  return [...latest.values()].filter((r) => !r.removed).sort((a, b) => b.at.localeCompare(a.at));
}
async function stage(generation: string, rows: Revision[]) {
  for (const store of stores) {
    const group = rows.filter((r) => storeFor(r.kind) === store);
    for (let i = 0; i < group.length; i += 500) {
      const part = group.slice(i, i + 500);
      const result = await window.mist.db.bulkInsert(table(store, generation), part);
      if (result.inserted !== part.length) throw Error("Incomplete write / Escritura incompleta");
    }
  }
}
async function readStore(name: string) {
  const all: Revision[] = [];
  for (;;) {
    const page = await window.mist.db.list<Revision>(name, {
      orderBy: "key",
      desc: false,
      limit: 500,
      offset: all.length,
    });
    all.push(...page.records.map((r) => r.data));
    if (!page.hasMore) return all;
    if (!page.records.length) throw Error("Incomplete read / Lectura incompleta");
  }
}
async function loadBook(): Promise<Workspace> {
  const { records } = await window.mist.db.list<State>("erp_workspace", {
    orderBy: "created_at",
    desc: false,
    limit: 1,
    offset: 0,
  });
  const root = records[0];
  if (!root) {
    const { name, tagline, accent, currency, fx, tax, startWithDemo } = COMPANY_CONFIG;
    const company = { name, tagline, accent, currency, base: currency, fx, tax };
    const history = startWithDemo ? batch(seed(company), "") : [];
    const generation = uid();
    await stage(generation, history);
    await window.mist.db.insert("erp_workspace", {
      generation,
      company,
      head: history[0]?.tx ?? "",
      demo: startWithDemo,
    });
    // Resolve concurrent first opens to the same earliest workspace.
    return loadBook();
  }
  const groups = await Promise.all(stores.map((s) => readStore(table(s, root.data.generation))));
  return { root, history: chain(groups.flat(), root.data.head) };
}
async function publish(book: Workspace, next: State, history: Revision[]) {
  const result = await window.mist.db.update("erp_workspace", book.root.id, next, {
    expectedVersion: book.root.version,
  });
  return { root: result.record, history };
}
function download(name: string, body: string, type = "application/json") {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([body], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// Fictional, relative-date records. Opening quantities and all subsequent
// changes use the same movement and journal functions as the live workspace.
function seed(company: Company) {
  const rows: Row[] = [];
  function add(kind: Kind, v: Fields, offset = -75, source?: string) {
    const r = make(kind, { date: day(offset), ...v }, source);
    r.at = time(day(offset)).toISOString();
    rows.push(r);
    return r;
  }
  const people = [
    "Lina Morales",
    "Mateo Vega",
    "Andrea Chen",
    "Tomás Rivera",
    "Sofía Cano",
    "Noah Park",
  ].map((name, i) =>
    add("employee", {
      name,
      role: ["Design lead", "Buyer", "Account lead", "Operations lead", "Architect", "Accountant"][
        i
      ],
      department: ["Studio", "Supply", "Sales", "Logistics", "Studio", "Finance"][i],
      email: name.split(" ")[0].toLowerCase() + "@forma.example",
      status: "active",
      salary: String([5200, 3840, 4600, 4200, 4850, 3900][i]),
    }),
  );
  const clients = [
    "Nord Haus",
    "Cima Studio",
    "Orbe Hotels",
    "Atrium Works",
    "Alto Living",
    "Lumen Office",
    "Punto Norte",
    "Forma Verde",
  ].map((name, i) =>
    add("customer", {
      name,
      email: "hello@" + name.toLowerCase().replace(" ", "") + ".example",
      territory: ["Mexico City", "Monterrey", "Austin", "Madrid"][i % 4],
    }),
  );
  const vendors = ["Estudio Roble", "Cobre Metal", "Maya Textiles", "Caliza Design"].map((name) =>
    add("vendor", { name, email: "sales@" + name.toLowerCase().replace(" ", "") + ".example" }),
  );
  const locations = ["Central", "Showroom"].map((name) => add("warehouse", { name }));
  const goods: [string, string, string, number, number, number, number, number][] = [
    ["CH-201", "Nido chair", "Seating", 180, 390, 34, 12, 0],
    ["LT-115", "Halo pendant", "Lighting", 125, 280, 4, 10, 1],
    ["TB-420", "Mesa dining table", "Tables", 640, 1320, 11, 5, 0],
    ["SF-106", "Sierra sofa", "Seating", 920, 1890, 9, 4, 2],
    ["ST-310", "Cubo stool", "Seating", 82, 185, 6, 12, 3],
    ["LT-208", "Luna floor lamp", "Lighting", 240, 545, 27, 8, 1],
    ["RG-012", "Duna wool rug", "Textiles", 290, 690, 18, 6, 2],
    ["SH-330", "Marco shelf", "Storage", 365, 785, 23, 7, 0],
  ];
  const products = goods.map(([sku, name, category, cost, price, qty, reorder, supplier], i) => {
    const r = add(
      "product",
      {
        name,
        sku,
        category,
        cost: String(cost),
        price: String(price),
        reorder: String(reorder),
        vendor: vendors[supplier].id,
      },
      -73 - i,
    );
    locations.forEach((w, j) =>
      add(
        "movement",
        {
          name: "Stock · " + sku,
          product: r.id,
          warehouse: w.id,
          type: "adjustment",
          qty: String(j === 0 ? qty - 2 : 2),
        },
        -72,
      ),
    );
    return r;
  });
  const line = (i: number, qty: number, buy = false) => {
    const p = products[i];
    return {
      product: p.id,
      description: p.v.name,
      qty,
      price: cents(buy ? p.v.cost : p.v.price),
      cost: cents(p.v.cost),
    };
  };
  function documentRow(
    kind: Kind,
    name: string,
    status: string,
    i: number,
    offset: number,
    due: number,
    lines: Line[],
  ) {
    const r = add(
      kind,
      {
        name,
        status,
        party: (kind === "po" ? vendors : clients)[i].id,
        warehouse: locations[0].id,
        tax: String(company.tax),
        due: day(due),
      },
      offset,
    );
    r.lines = lines;
    return r;
  }
  add("ledger", { name: "Bank · 1024", type: "opening", amount: "48250" }, -70);
  for (let i = 60; i > 0; i--) {
    const value = 1450 + ((i * 781) % 3000);
    const sale = add(
      "ledger",
      { name: "Showroom · POS " + (3800 - i), type: "income", amount: String(value) },
      -i,
    );
    sale.cogs = Math.round(value * (38 + (i % 16)));
    if (i % 3 === 1)
      add(
        "ledger",
        {
          name: ["Facilities", "Logistics", "Studio rental", "Payroll"][i % 4],
          type: "expense",
          amount: String(2600 + ((i * 437) % 5400)),
        },
        -i,
      );
  }
  const states = [
    "sent",
    "partial",
    "paid",
    "sent",
    "overdue",
    "paid",
    "draft",
    "sent",
    "paid",
    "overdue",
    "paid",
    "overdue",
  ];
  states.forEach((status, i) => {
    const r = documentRow(
      "invoice",
      "INV-" + (1058 - i),
      status === "overdue" ? "sent" : status,
      i % 8,
      [-1, -3, -4, -6, -18, -9, -10, -12, -14, -40, -16, -55][i],
      [14, 7, 10, 30, -6, 4, 6, 44, 8, -32, 4, -43][i],
      [line([0, 2, 5, 6, 4, 0, 3, 1, 6, 7, 7, 0][i], (i % 5) + 2)],
    );
    if (status === "paid" || status === "partial") {
      const [payment, ...posts] = settle(
        r,
        status === "paid" ? total(r) : Math.round(total(r) / 2),
        day(-i),
      );
      r.v = payment.v;
      r.at = time(day(-i)).toISOString();
      rows.push(...posts.map((p) => ({ ...p, at: r.at })));
    }
  });
  ["Q-204", "Q-203", "Q-202"].forEach((name, i) =>
    documentRow("quote", name, "draft", i, -i - 2, 12, [line(i, 2)]),
  );
  documentRow("order", "SO-318", "open", 3, -7, 10, [line(2, 3)]);
  [1, 4, 2, 6].forEach((idx, i) =>
    documentRow("po", "PO-" + (752 - i), "open", goods[idx][7], -2 - i, 8 + i * 5, [
      line(idx, 12 + i, true),
    ]),
  );
  [4800, 1640, 2300, 5200].forEach((amount, i) =>
    add(
      "bill",
      {
        name: "BILL-" + (386 - i),
        party: vendors[i].id,
        amount: String(amount),
        type: "purchase",
        status: i === 0 ? "pending" : "approved",
        due: day([7, -12, 24, 52][i]),
      },
      -4 - i * 6,
    ),
  );
  const deals = [
    "Terrace collection",
    "Office refit",
    "Suite lighting",
    "Lobby furniture",
    "Dining room",
    "Library chairs",
    "Retail displays",
    "Rooftop lounge",
    "Hotel extension",
    "Studio refresh",
    "Material samples",
  ];
  deals.forEach((name, i) =>
    add(
      "deal",
      {
        name,
        party: clients[i % 8].id,
        employee: people[i % 4].id,
        status: stages[[0, 1, 2, 3, 1, 2, 0, 3, 4, 2, 0][i]],
        amount: String(3500 + i * 1420),
        due: day(4 + i * 3),
      },
      -i - 1,
    ),
  );
  ["Approve finishes", "Confirm dimensions", "Site delivery", "Install fixtures"].forEach(
    (name, i) =>
      add(
        "task",
        {
          name,
          project: deals[i],
          party: clients[i].id,
          employee: people[i].id,
          status: ["todo", "doing", "todo", "done"][i],
          due: day(i * 3 + 1),
        },
        -i - 3,
      ),
  );
  ["Site visit", "Swatch kit", "Team lunch", "Couriers"].forEach((name, i) => {
    const r = add(
      "expense",
      {
        name,
        category: ["Travel", "Materials", "Meals", "Shipping"][i],
        employee: people[i].id,
        receipt: "R-" + (1251 - i),
        amount: String([280, 165, 86, 142][i]),
        status: ["pending", "approved", "rejected", "approved"][i],
      },
      -i - 1,
    );
    if (r.v.status === "approved") rows.push({ ...account(r, total(r), r.v.date), at: r.at });
  });
  add(
    "leave",
    { name: "Vacation", employee: people[2].id, status: "pending", date: day(5), due: day(9) },
    -2,
  );
  return rows;
}

type Translate = (en: string, es: string) => string;
type Field = {
  key: string;
  label: string;
  type: string;
  optional?: boolean;
  options?: string[];
  ref?: Kind;
};
function schema(k: Kind, t: Translate, inventory: boolean): Field[] {
  const field = (key: string, label: string, type = "text", optional = false): Field => ({
    key,
    label,
    type,
    optional,
  });
  const select = (key: string, label: string, options: string[]): Field => ({
    key,
    label,
    type: "select",
    options,
  });
  const ref = (key: string, label: string, kind: Kind, optional = false): Field => ({
    key,
    label,
    type: "ref",
    ref: kind,
    optional,
  });
  const name = field("name", t("Name", "Nombre"));
  const title = field("name", t("Description", "Descripción"));
  const email = field("email", "Email", "email", true);
  const vendor = ref("vendor", t("Vendor", "Proveedor"), "vendor", true);
  const employee = ref("employee", t("Employee", "Empleado"), "employee");
  const party = ref("party", t("Customer", "Cliente"), "customer");
  const supplier = ref("party", t("Vendor", "Proveedor"), "vendor");
  const assignee = ref("employee", t("Assignee", "Responsable"), "employee", true);
  const due = field("due", t("Due date", "Vencimiento"), "date");
  const date = field("date", t("Date", "Fecha"), "date");
  const number = field("name", t("Reference", "Referencia"));
  const warehouse = ref("warehouse", t("Warehouse", "Almacén"), "warehouse");
  const category = field("category", t("Category", "Categoría"));
  const amount = field("amount", t("Amount", "Importe"), "money");
  const note = field("notes", t("Notes", "Notas"), "text", true);
  const status = (options: string[]) => select("status", t("Status", "Estado"), options);
  const fields: Record<Kind, Field[]> = {
    customer: [
      name,
      email,
      field("phone", t("Phone", "Teléfono"), "tel", true),
      field("address", t("Billing address", "Dirección fiscal"), "text", true),
    ],
    vendor: [name, email, field("phone", t("Phone", "Teléfono"), "tel", true), note],
    warehouse: [name, field("address", t("Address", "Dirección"), "text", true)],
    product: [
      name,
      field("sku", "SKU"),
      category,
      vendor,
      field("cost", t("Unit cost", "Costo unitario"), "money"),
      field("price", t("Sale price", "Precio"), "money"),
      field("reorder", t("Reorder point", "Punto de reposición"), "number"),
    ],
    employee: [
      name,
      email,
      field("department", t("Department", "Departamento")),
      field("role", t("Role", "Puesto")),
      field("salary", t("Monthly payroll", "Nómina mensual"), "money"),
      status(["active", "inactive"]),
    ],
    deal: [name, party, amount, assignee, status(stages), due],
    task: [
      title,
      field("project", t("Project", "Proyecto")),
      party,
      assignee,
      status(["todo", "doing", "done"]),
      due,
    ],
    expense: [
      title,
      employee,
      amount,
      category,
      date,
      field("receipt", t("Receipt URL or reference", "URL o referencia del recibo")),
    ],
    leave: [
      field("name", t("Reason", "Motivo")),
      employee,
      field("date", t("From", "Desde"), "date"),
      field("due", t("Through", "Hasta"), "date"),
    ],
    ledger: [
      title,
      select("type", t("Type", "Tipo"), ["income", "expense", "purchase", "opening"]),
      amount,
      date,
      { ...category, optional: true },
    ],
    movement: [
      title,
      ref("product", t("Product", "Producto"), "product"),
      warehouse,
      field("qty", t("Quantity change (±)", "Cambio de cantidad (±)"), "number"),
      date,
    ],
    bill: [
      number,
      supplier,
      amount,
      date,
      due,
      select("type", t("Category", "Categoría"), ["expense", "purchase"]),
      note,
    ],
    invoice: [],
    quote: [],
    order: [],
    po: [],
  };
  const base = doc(k)
    ? [
        number,
        k === "po" ? supplier : party,
        date,
        due,
        field("tax", t("Tax %", "IVA %"), "number"),
        ...(inventory ? [{ ...warehouse, optional: true }] : []),
        ...(["invoice", "quote"].includes(k) ? [status(["draft", "sent"])] : []),
        note,
      ]
    : fields[k];
  return [
    ...base,
    ...(COMPANY_CONFIG.customFields[k] ?? []).map((f) =>
      field("custom_" + f.key, t(f.en, f.es), f.type, !f.required),
    ),
  ];
}
function initial(k: Kind, rows: Row[], company: Company): Row {
  const prefixes: Partial<Record<Kind, string>> = {
    quote: "Q",
    order: "SO",
    invoice: "INV",
    po: "PO",
    bill: "BILL",
  };
  const prefix = prefixes[k];
  const sequence = prefix
    ? byKind(rows, k).reduce((n, r) => {
        const suffix = Number(r.v.name.split("-").at(-1));
        return Number.isSafeInteger(suffix) ? Math.max(n, suffix) : n;
      }, 1000) + 1
    : 0;
  const v: Fields = { name: prefix ? prefix + "-" + sequence : "", date: day() };
  for (const f of schema(k, (en) => en, true)) {
    if (f.options) v[f.key] = f.options[0];
    if (f.ref && !f.optional) v[f.key] = byKind(rows, f.ref)[0]?.id ?? "";
    if (f.key === "due") v.due = day(k === "leave" ? 1 : 30);
  }
  if (["bill", "expense", "leave"].includes(k)) v.status = "pending";
  if (["po", "order"].includes(k)) v.status = "open";
  if (k === "movement") v.type = "adjustment";
  const r = make(k, v);
  if (doc(k)) {
    v.tax = String(company.tax);
    v.warehouse = byKind(rows, "warehouse")[0]?.id ?? "";
    r.lines = [{ product: "", description: "", qty: 1, price: 0, cost: 0 }];
  }
  return r;
}

const en: Translate = (s) => s;
function validate(rows: Row[], t: Translate) {
  const ids = new Map(rows.map((r) => [r.id, r.kind]));
  const unique = new Set<string>();
  const invalid = t(
    "Check the required fields, quantities and amounts.",
    "Revisa los campos obligatorios, cantidades e importes.",
  );
  const linked = t(
    "This record is linked. Check its references first.",
    "Registro vinculado. Revisa sus referencias primero.",
  );
  for (const r of rows) {
    const { kind: k, v } = r;
    if (
      typeof k !== "string" ||
      !Object.hasOwn(names, k) ||
      !v ||
      !v.name?.trim() ||
      !v.date ||
      typeof r.at !== "string" ||
      !r.id ||
      !Number.isFinite(Date.parse(r.at)) ||
      Object.values(v).some((x) => typeof x !== "string")
    )
      throw Error(invalid);
    if (k === "product" || doc(k) || k === "bill") {
      const key = k + ":" + (k === "product" ? v.sku : v.name).trim().toUpperCase();
      if (unique.has(key))
        throw Error(t("Duplicate SKU or reference.", "SKU o referencia duplicada."));
      unique.add(key);
    }
    for (const f of schema(k, en, true)) {
      const value = v[f.key];
      if (!value && f.optional) continue;
      if (!value && f.key.startsWith("custom_")) continue;
      if (!value) throw Error(invalid);
      if (f.ref && ids.get(value) !== f.ref) throw Error(linked);
      if (f.type === "date" && !Number.isFinite(time(value).valueOf())) throw Error(invalid);
      if (
        ["money", "number"].includes(f.type) &&
        (!Number.isFinite(Number(value)) ||
          (!f.key.startsWith("custom_") && f.key !== "qty" && Number(value) < 0))
      )
        throw Error(invalid);
      if (
        f.options &&
        !f.options.includes(value) &&
        !(f.key === "status" && ["converted", "paid", "partial"].includes(value))
      )
        throw Error(invalid);
    }
    if (r.source && !ids.has(r.source)) throw Error(linked);
    if (
      (r.by !== undefined && typeof r.by !== "string") ||
      (r.lines !== undefined && !doc(k)) ||
      [r.net, r.cogs].some((n) => n !== undefined && (!Number.isSafeInteger(n) || n < 0))
    )
      throw Error(invalid);
    const stateOptions: Partial<Record<Kind, string[]>> = {
      invoice: ["draft", "sent", "paid", "partial"],
      quote: ["draft", "sent", "converted"],
      order: ["open", "converted"],
      po: ["open", "received"],
      bill: ["pending", "approved", "paid", "rejected"],
      leave: ["pending", "approved", "rejected"],
      expense: ["pending", "approved", "rejected"],
    };
    if (stateOptions[k] && !stateOptions[k]?.includes(v.status)) throw Error(invalid);
    if (["bill", "invoice"].includes(k)) {
      if (
        paid(r) < 0 ||
        (v.status === "paid" && paid(r) !== total(r)) ||
        (v.status === "partial" && !(paid(r) > 0 && paid(r) < total(r))) ||
        (paid(r) && !["paid", "partial"].includes(v.status))
      )
        throw Error(invalid);
    }
    if (v.to && ids.get(v.to) !== "warehouse") throw Error(linked);
    if (k === "movement" && (!Number(v.qty) || v.to === v.warehouse || (v.to && Number(v.qty) > 0)))
      throw Error(invalid);
    if (k === "leave" && v.due < v.date) throw Error(invalid);
    if (doc(k)) {
      if (!Array.isArray(r.lines) || !r.lines.length) throw Error(invalid);
      for (const line of r.lines) {
        if (
          typeof line.product !== "string" ||
          !line.description.trim() ||
          !(line.qty > 0) ||
          !Number.isFinite(line.qty) ||
          ![line.price, line.cost].every((n) => Number.isSafeInteger(n) && n >= 0)
        )
          throw Error(invalid);
        if (line.product && (ids.get(line.product) !== "product" || !v.warehouse))
          throw Error(
            t("Select a warehouse for stock items.", "Selecciona un almacén para los productos."),
          );
      }
    }
    if (
      (doc(k) || v.amount !== undefined) &&
      (!Number.isSafeInteger(total(r)) || total(r) <= 0 || outstanding(r) < 0)
    )
      throw Error(invalid);
  }
  const postedItems = new Map<string, number>();
  for (const r of rows)
    if (r.kind === "movement") {
      if (
        !["sale", "receipt", "adjustment", "transfer"].includes(r.v.type) ||
        Boolean(r.v.to) !== (r.v.type === "transfer")
      )
        throw Error(invalid);
      if (["sale", "receipt"].includes(r.v.type)) {
        if (!r.source || ids.get(r.source) !== (r.v.type === "sale" ? "invoice" : "po"))
          throw Error(linked);
        const key = [r.source, r.v.product, r.v.warehouse, Number(r.v.qty)].join("/");
        postedItems.set(key, (postedItems.get(key) ?? 0) + 1);
      }
    }
  for (const r of rows) {
    if (
      !(
        (r.kind === "invoice" && r.v.status === "paid") ||
        (r.kind === "po" && r.v.status === "received")
      )
    )
      continue;
    for (const line of r.lines ?? [])
      if (line.product) {
        const key = [
          r.id,
          line.product,
          r.v.warehouse,
          r.kind === "invoice" ? -line.qty : line.qty,
        ].join("/");
        const n = postedItems.get(key);
        if (!n) throw Error(linked);
        if (n === 1) postedItems.delete(key);
        else postedItems.set(key, n - 1);
      }
  }
  if (postedItems.size) throw Error(linked);
  const linkedCash = new Map<string, number>();
  for (const r of rows)
    if (r.source && r.kind === "ledger") {
      linkedCash.set(r.source, (linkedCash.get(r.source) ?? 0) + flow(r));
    }
  for (const r of rows) {
    const expected =
      r.kind === "invoice"
        ? paid(r)
        : r.kind === "bill"
          ? -paid(r)
          : r.kind === "expense" && r.v.status === "approved"
            ? -total(r)
            : 0;
    if (expected !== (linkedCash.get(r.id) ?? 0))
      throw Error(
        t("Payment and journal totals do not match.", "No coinciden los pagos y el diario."),
      );
  }
  if ([...balances(rows).values()].some((n) => n < 0))
    throw Error(
      t(
        "Insufficient stock at this warehouse. Receive or transfer stock first.",
        "Stock insuficiente en este almacén. Recibe o transfiere existencias primero.",
      ),
    );
}
type Backup = { format: "mist-erp/1"; company: Company; demo: boolean; rows: Row[]; prefs: Prefs };
function parseBackup(raw: string, t: Translate) {
  const data: Backup = JSON.parse(raw);
  const { company: c, rows, prefs: p } = data;
  const bad = t("Invalid ERP backup", "Respaldo no válido");
  if (
    data.format !== "mist-erp/1" ||
    typeof data.demo !== "boolean" ||
    !Array.isArray(rows) ||
    !c.name.trim() ||
    typeof c.tagline !== "string" ||
    !/^#[\da-f]{6}$/i.test(c.accent) ||
    !Number.isFinite(c.tax) ||
    c.tax < 0 ||
    !["USD", "MXN", "EUR"].every(
      (k) => Number.isFinite(c.fx[k as Currency]) && c.fx[k as Currency] > 0,
    ) ||
    ![c.base, c.currency].every((k) => ["USD", "MXN", "EUR"].includes(k)) ||
    !["en", "es"].includes(p.locale) ||
    !["light", "dark"].includes(p.theme) ||
    moduleKeys.some((k) => typeof p.modules[k] !== "boolean") ||
    new Set(rows.map((r) => r.id)).size !== rows.length ||
    rows.some((r) => r.removed || typeof r.id !== "string")
  )
    throw Error(bad);
  validate(rows, t);
  return data;
}
function IconButton({
  label,
  click,
  icon: Icon,
}: {
  label: string;
  click: () => void;
  icon: LucideIcon;
}) {
  return (
    <button type="button" className="iconBtn" title={label} aria-label={label} onClick={click}>
      <Icon />
    </button>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet">
        <header className="between">
          <h2>{title}</h2>
          <IconButton icon={X} label="×" click={close} />
        </header>
        {children}
      </div>
    </dialog>
  );
}
function plot(values: number[], w: number, h: number, floor: number, ceil: number) {
  const y = (v: number) => h - ((v - floor) / (ceil - floor || 1)) * h;
  const step = w / (values.length - 1);
  return values
    .map((v, i) =>
      i === 0
        ? "M0," + y(v)
        : "C" +
          (i - 0.5) * step +
          "," +
          y(values[i - 1]) +
          " " +
          (i - 0.5) * step +
          "," +
          y(v) +
          " " +
          i * step +
          "," +
          y(v),
    )
    .join(" ");
}
function Chart({
  points,
  format,
  axis,
  caption,
}: {
  points: { label: string; value: number }[];
  format: (n: number) => string;
  axis: (n: number) => string;
  caption: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const values = points.map((p) => p.value);
  const max = Math.max(...values),
    min = Math.min(...values);
  const pad = (max - min) * 0.12 || 100;
  const high = max + pad,
    low = min - pad;
  const d = plot(values, 600, 180, low, high);
  const i = Math.min(index ?? values.length - 1, values.length - 1);
  const left = (100 * i) / (values.length - 1);
  return (
    <div className="chart" aria-label={caption}>
      {[0, 1, 2, 3, 4].map((j) => (
        <div className="tick" key={j} style={{ top: j * 25 + "%" }}>
          <span>{axis(high - ((high - low) * j) / 4)}</span>
        </div>
      ))}
      <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="area" x2="0" y2="1">
            <stop stopColor="var(--brand)" stopOpacity=".23" />
            <stop offset="1" stopColor="var(--brand)" stopOpacity=".015" />
          </linearGradient>
        </defs>
        <path d={d + " L600,180 H0 Z"} fill="url(#area)" />
        <path
          vectorEffect="non-scaling-stroke"
          d={d}
          stroke="var(--brand)"
          strokeWidth="2.7"
          fill="none"
        />
      </svg>
      {Array.from({ length: 5 }, (_, j) => (
        <small className="xlabel" key={j} style={{ left: j * 25 + "%" }}>
          {points[Math.round((j * (points.length - 1)) / 4)].label}
        </small>
      ))}
      <div className="plotArea" onMouseLeave={() => setIndex(null)}>
        {points.map((p, j) => (
          <button
            key={j}
            aria-label={p.label + " · " + format(p.value)}
            onMouseEnter={() => setIndex(j)}
            onClick={() => setIndex(j)}
            onFocus={() => setIndex(j)}
            onBlur={() => setIndex(null)}
          />
        ))}
      </div>
      <i
        className="cursorDot"
        style={{ left: left + "%", top: (100 * (high - values[i])) / (high - low) + "%" }}
      />
      {index !== null && (
        <div className="tip" style={{ left: Math.min(78, Math.max(22, left)) + "%" }}>
          {points[i].label}
          <br />
          <strong>{format(values[i])}</strong>
        </div>
      )}
    </div>
  );
}
function Metric({
  title,
  value,
  subtitle,
  series,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle?: ReactNode;
  series?: number[];
  icon: LucideIcon;
}) {
  return (
    <div className="metric">
      <div className="inline">
        <Icon />
        {title}
      </div>
      <strong>{value}</strong>
      <div className="between">
        {subtitle && <small>{subtitle}</small>}
        {series && (
          <svg className="spark" viewBox="0 0 90 26">
            <path
              d={plot(series, 90, 24, Math.min(...series), Math.max(...series))}
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
function Avatar({ name }: { name: string }) {
  const hue = [223, 165, 270, 25, 196, 335][name.charCodeAt(0) % 6];
  return (
    <span className="avatar" style={{ "--h": hue } as CSSProperties}>
      {name
        .split(" ")
        .map((s) => s[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()}
    </span>
  );
}
type Popup =
  | "form"
  | "detail"
  | "payment"
  | "delete"
  | "search"
  | "brain"
  | "clear"
  | "reload"
  | "import"
  | "approvals"
  | "actions"
  | "aging"
  | "low"
  | "undo";
type Sync = { result?: string; error?: string; updated?: string };
const prefsKey = "mist-erp-preferences";
export default function App() {
  const mist = window.mist;
  const [book, setBook] = useState<Workspace>();
  const [prefs, setPrefs] = useState<Prefs>({
    locale: mist.context.locale?.startsWith("es") ? "es" : COMPANY_CONFIG.locale,
    theme: mist.theme.get(),
    modules: COMPANY_CONFIG.modules,
  });
  const [module, setModule] = useState<Module>("overview");
  const [kind, setKind] = useState<Kind>("invoice");
  const [popup, setPopup] = useState<Popup>();
  const [draft, setDraft] = useState<Row>(() => make("invoice", {}));
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(100);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(100);
  const [menu, setMenu] = useState(false);
  const [compact, setCompact] = useState(false);
  const [board, setBoard] = useState(true);
  const [period, setPeriod] = useState(30);
  const [month, setMonth] = useState(day().slice(0, 7));
  const [delay, setDelay] = useState(0);
  const [weekly, setWeekly] = useState("");
  const [sync, setSync] = useState<Partial<Record<Connector, Sync>>>({});
  const [sources, setSources] = useState<Awaited<ReturnType<Mist["kb"]["search"]>>>();
  const [backup, setBackup] = useState<Backup>();
  const [profile, setProfile] = useState<Company>();
  const fileRef = useRef<HTMLInputElement>(null);
  const parents = useRef<{ row: Row; key: string }[]>([]);
  const lock = useRef(false);
  const t: Translate = (a, b) => (prefs.locale === "es" ? b : a);
  const modName = (m: Module) => t(modules[m][0], modules[m][1]);
  const label = (k: Kind) => t(names[k][0], names[k][1]);
  const createLabel = (k: Kind) => t(names[k][2], names[k][3]);
  const statusName = (s: string) => (Object.hasOwn(labels, s) ? t(...labels[s]) : s);
  const loc = t("en-US", "es-MX");
  const { modules: enabled } = prefs;
  const owner = (k: Kind) => moduleKeys.find((m) => (tabs[m] as readonly Kind[]).includes(k))!;
  function navigate(m: Module, k: Kind = tabs[m][0] ?? "invoice") {
    setModule(m);
    setKind(k);
    setPage(0);
    setFilter("");
    setSearch("");
    setMenu(false);
    setPopup(undefined);
    setError("");
    window.scrollTo(0, 0);
  }
  function close() {
    if (!lock.current) {
      const parent = parents.current.pop();
      if (parent) {
        open("form", parent.row);
        return;
      }
      setPopup(undefined);
      setError("");
    }
  }
  function open(p: Popup, row?: Row) {
    setError("");
    setMenu(false);
    setQuery("");
    setVisible(100);
    setSources(undefined);
    if (row) setDraft(row);
    setPopup(p);
  }
  function assign(b: Workspace) {
    setBook(b);
    setProfile(b.root.data.company);
  }
  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  async function refresh(first = false) {
    await run(async () => {
      const b = await loadBook();
      if (first) {
        const saved = (await mist.storage.get(prefsKey))?.value;
        if (saved) {
          setPrefs(saved);
          mist.theme.set(saved.theme);
          navigate(moduleKeys.find((k) => saved.modules[k]) ?? "settings");
        } else navigate(moduleKeys.find((k) => enabled[k]) ?? "settings");
      }
      assign(b);
    });
  }
  async function syncOne(key: Connector) {
    const spec = COMPANY_CONFIG.connectors[key];
    if (!spec) return;
    setSync((s) => ({ ...s, [key]: {} }));
    try {
      const result = await window.mist.connectors.query(key, spec.action, spec.params);
      if (result.note || result.connected === false || result.error)
        throw Error(String(result.note || result.error || t("Disconnected", "Sin conexión")));
      setSync((s) => ({
        ...s,
        [key]: {
          updated: new Date().toLocaleTimeString(),
          result: JSON.stringify(result, null, 2),
        },
      }));
    } catch (e) {
      setSync((s) => ({ ...s, [key]: { error: String(e) } }));
    }
  }
  useEffect(() => {
    void refresh(true);
    for (const key of Object.keys(COMPANY_CONFIG.connectors) as Connector[]) void syncOne(key);
    const off = mist.theme.subscribe((theme) => setPrefs((p) => ({ ...p, theme })));
    const shortcut = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        open("search");
      }
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", shortcut);
    return () => {
      off();
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(""), 2600);
      return () => clearTimeout(timer);
    }
  }, [message]);
  function preference(next: Prefs) {
    setPrefs(next);
    mist.theme.set(next.theme);
    void mist.storage.set(prefsKey, next).catch((e) => setError(String(e)));
  }
  const { rows, lookup, list, stock } = useMemo(() => {
    const rows = current(book?.history ?? []);
    const grouped = new Map<Kind, Row[]>();
    for (const r of rows) {
      if (!grouped.has(r.kind)) grouped.set(r.kind, []);
      grouped.get(r.kind)!.push(r);
    }
    return {
      rows,
      lookup: new Map(rows.map((r) => [r.id, r])),
      list: (k: Kind) => grouped.get(k) ?? [],
      stock: balances(rows),
    };
  }, [book]);
  const alert = error && (
    <div role="alert" className="notice bad">
      {error}{" "}
      <button
        onClick={() => {
          parents.current = [];
          setPopup(undefined);
          void refresh(!book);
        }}
      >
        {t("Refresh", "Actualizar")}
      </button>
    </div>
  );
  if (!book || !profile)
    return (
      <div style={{ padding: 32 }}>{alert || t("Opening workspace…", "Abriendo espacio…")}</div>
    );
  const workspace = book;
  const state = workspace.root.data;
  const company = state.company;
  const title = (id: string) => lookup.get(id)?.v.name ?? "—";
  const today = day();
  const qty = (id: string, w = "") => stock.get(id + (w ? "/" + w : "")) ?? 0;
  const rate = company.fx[company.currency] / company.fx[company.base];
  const formatMoney = (digits: number) =>
    new Intl.NumberFormat(loc, {
      style: "currency",
      currency: company.currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    });
  const units = formatMoney(0),
    decimals = formatMoney(2);
  const money = (n: number, precise = false) =>
    (precise || Math.round(n * rate) % 100 !== 0 ? decimals : units).format((n * rate) / 100);
  const full = (n: number) => money(n, true);
  const axis = (n: number) =>
    new Intl.NumberFormat(loc, { notation: "compact", maximumFractionDigits: 1 }).format(
      (n * rate) / 100,
    );
  const date = (s: string) => time(s).toLocaleDateString(loc, { day: "numeric", month: "short" });
  const invoices = list("invoice"),
    bills = list("bill"),
    journal = list("ledger");
  const receivables = invoices.filter((r) => !["draft", "paid"].includes(r.v.status));
  const payables = bills.filter((r) => !["rejected", "paid"].includes(r.v.status));
  const overdue = [...receivables, ...payables].filter((r) => r.v.due < today);
  const low = list("product").filter((r) => qty(r.id) <= Number(r.v.reorder));
  const lowIds = new Set(low.map((r) => r.id)),
    lateIds = new Set(overdue.map((r) => r.id));
  const approvals = rows.filter((r) => enabled[owner(r.kind)] && r.v.status === "pending");
  const cash = sum(journal, flow);
  function status(r: Row) {
    if (r.kind === "product") return lowIds.has(r.id) ? "low" : "available";
    if (r.kind === "invoice" && lateIds.has(r.id) && !paid(r)) return "overdue";
    return r.v.status || r.v.type;
  }
  function badge(s: string) {
    return <span className={"pill s-" + s}>{statusName(s)}</span>;
  }
  const saved = t("Changes saved", "Cambios guardados");
  function commit(changes: Row[], after?: () => void) {
    void run(async () => {
      const revisions = batch(
        changes.map((row) => ({ ...row, by: mist.context.userDisplayName || "" })),
        state.head,
      );
      const history = [...revisions, ...workspace.history];
      validate(current(history), t);
      await stage(state.generation, revisions);
      assign(await publish(workspace, { ...state, head: revisions[0].tx }, history));
      setPopup(undefined);
      setMessage(saved);
      after?.();
    });
  }
  function replace(action: "clear" | "reload" | "import") {
    void run(async () => {
      const restore = action === "import" ? backup : undefined;
      const next = restore?.company ?? company;
      const data = restore?.rows ?? (action === "reload" ? seed(next) : []);
      validate(data, t);
      const history = batch(data, "");
      const generation = uid();
      await stage(generation, history);
      assign(
        await publish(
          workspace,
          {
            generation,
            head: history[0]?.tx ?? "",
            company: next,
            demo: restore?.demo ?? action === "reload",
          },
          history,
        ),
      );
      if (restore) preference(restore.prefs);
      setPopup(undefined);
      setBackup(undefined);
      setMessage(saved);
      for (const store of stores) await mist.db.clear(table(store, state.generation));
    });
  }
  function create(k: Kind) {
    open("form", initial(k, rows, company));
  }
  function replenish(p: Row) {
    const r = initial("po", rows, company);
    r.v.party = p.v.vendor ?? "";
    r.lines = [lineFor(p, Math.max(1, Number(p.v.reorder) * 2 - qty(p.id)), true)];
    open("form", r);
  }
  function lineFor(p: Row, n: number, buy: boolean): Line {
    return {
      description: p.v.name,
      product: p.id,
      qty: n,
      cost: cents(p.v.cost),
      price: cents(buy ? p.v.cost : p.v.price),
    };
  }
  function convert(r: Row, target: Kind) {
    const result = initial(target, rows, company);
    result.source = r.id;
    result.v = { ...result.v, party: r.v.party };
    if (r.kind === "deal")
      result.lines = [{ description: r.v.name, qty: 1, price: total(r), product: "", cost: 0 }];
    else {
      result.lines = r.lines;
      Object.assign(result.v, { tax: r.v.tax, warehouse: r.v.warehouse, notes: r.v.notes ?? "" });
    }
    commit([change(r, { status: r.kind === "deal" ? "won" : "converted" }), result], () => {
      navigate(owner(target), target);
      open("detail", result);
    });
  }
  function receive(r: Row) {
    const bill = initial("bill", rows, company);
    bill.source = r.id;
    bill.v = {
      ...bill.v,
      party: r.v.party,
      amount: dollars(total(r)),
      subtotal: dollars(subtotal(r)),
      type: r.lines!.some((l) => l.product) ? "purchase" : "expense",
      due: r.v.due,
    };
    commit([change(r, { status: "received" }), bill, ...movements(r)]);
  }
  function approve(r: Row) {
    commit([
      change(r, { status: "approved" }),
      ...(r.kind === "expense" ? [account(r, total(r))] : []),
    ]);
  }

  const active = draft.kind;
  const existing = lookup.has(draft.id);
  // Corrections operate on a whole posting, never on one leg of it. Older
  // revisions remain in the chain, including the author of each correction.
  const undoLabel = t("Reverse posting", "Revertir operación");
  const tombstone = (r: Row) => ({ ...change(r, {}), removed: true });
  function reverse(r: Row) {
    const linked = rows.filter((child) => child.source === r.id);
    if (
      r.kind === "po" &&
      linked.some((child) => child.kind === "bill" && child.v.status === "paid")
    ) {
      setError(t("Reverse the bill payment first.", "Revierte primero el pago de la cuenta."));
      return;
    }
    const next: Fields = {
      status:
        r.kind === "invoice"
          ? "sent"
          : r.kind === "po"
            ? "open"
            : r.kind === "bill" && paid(r)
              ? "approved"
              : "pending",
    };
    if (paid(r)) next.paid = "0";
    commit([change(r, next), ...linked.map(tombstone)]);
  }
  function erase(r: Row) {
    const parent = r.source && lookup.get(r.source);
    const changes: Row[] = [tombstone(r)];
    if (parent && parent.v.status === "converted")
      changes.push({
        ...change(parent, { status: parent.kind === "quote" ? "draft" : "open" }),
        removed: false,
      });
    commit(changes);
  }
  const v = draft.v;
  const edit = t("Edit", "Editar"),
    remove = t("Delete", "Eliminar"),
    cancel = t("Cancel", "Cancelar");
  const actions = (r: Row, all = false) => {
    const buttons: ReactNode[] = [];
    function action(text: string, fn: () => void) {
      buttons.push(
        <button
          type="button"
          key={text}
          className={all && buttons.length === 0 ? "primary" : "minor"}
          onClick={fn}
        >
          {text}
        </button>,
      );
    }
    const { kind: k, v } = r;
    if ((k === "quote" || k === "order") && v.status !== "converted") {
      action(t("Convert to invoice", "Convertir a factura"), () => convert(r, "invoice"));
      if (k === "quote") action(t("Create sales order", "Crear pedido"), () => convert(r, "order"));
    }
    if (k === "invoice" && v.status !== "paid") {
      action(t("Record payment", "Registrar pago"), () => {
        setAmount(dollars(outstanding(r)));
        open("payment", r);
      });
      if (v.status === "draft")
        action(t("Mark sent", "Marcar enviada"), () => commit([change(r, { status: "sent" })]));
    }
    if (k === "po" && v.status === "open")
      action(t("Receive goods", "Recibir mercancía"), () => receive(r));
    if (k === "bill" && v.status === "approved")
      action(t("Mark paid", "Marcar pagada"), () => commit(settle(r, outstanding(r))));
    if (v.status === "pending") {
      action(t("Approve", "Aprobar"), () => approve(r));
      action(t("Reject", "Rechazar"), () => commit([change(r, { status: "rejected" })]));
    }
    if (k === "product" && enabled.purchasing)
      action(t("Create PO", "Crear OC"), () => replenish(r));
    if (k === "deal" && enabled.sales && !rows.some((item) => item.source === r.id))
      action(t("Create quote", "Crear cotización"), () => convert(r, "quote"));
    if (k === "task" && v.status !== "done")
      action(t("Complete", "Completar"), () => commit([change(r, { status: "done" })]));
    if (!all) return buttons[0];
    if (
      ["invoice", "bill", "expense", "leave", "po"].includes(k) &&
      ["received", "partial", "paid", "approved", "rejected"].includes(v.status)
    )
      action(undoLabel, () => open("undo", r));
    const posted =
      (k === "bill" && !!r.source) ||
      ["received", "converted", "partial", "paid", "approved"].includes(v.status) ||
      (["movement", "ledger"].includes(k) && !!r.source);
    if (!posted) {
      buttons.push(
        <IconButton key="edit" icon={Pencil} label={edit} click={() => open("form", r)} />,
      );
      buttons.push(
        <IconButton key="delete" icon={Trash2} label={remove} click={() => open("delete", r)} />,
      );
    }
    return buttons;
  };
  function fieldInput(f: Field) {
    const value = v[f.key] ?? "";
    const patch = (value: string) => setDraft({ ...draft, v: { ...v, [f.key]: value } });
    const numeric = f.type === "number" || f.type === "money";
    return (
      <label key={f.key}>
        {f.label}
        {f.type === "money" ? " · " + company.base : ""}
        {f.ref || f.options ? (
          <span className="inline">
            <select
              aria-label={f.label}
              required={!f.optional}
              value={value}
              onChange={(e) => patch(e.target.value)}
            >
              <option value="">—</option>
              {f.ref
                ? list(f.ref).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.v.sku ? r.v.sku + " · " : ""}
                      {r.v.name}
                    </option>
                  ))
                : f.options?.map((s) => (
                    <option key={s} value={s}>
                      {statusName(s)}
                    </option>
                  ))}
            </select>
            {f.ref && (
              <IconButton
                icon={Plus}
                label={createLabel(f.ref)}
                click={() => {
                  parents.current.push({ row: draft, key: f.key });
                  create(f.ref!);
                }}
              />
            )}
          </span>
        ) : (
          <input
            required={!f.optional}
            value={v.type === "transfer" && f.key === "qty" ? value.replace("-", "") : value}
            type={numeric ? "number" : f.type}
            step={f.type === "money" ? "0.01" : numeric ? "any" : undefined}
            min={numeric && f.key !== "qty" && !f.key.startsWith("custom_") ? 0 : undefined}
            onChange={(e) => patch(e.target.value)}
          />
        )}
      </label>
    );
  }
  const moneySummary = (r: Row) => (
    <div className="summary">
      <div className="between">
        <span>Subtotal</span>
        {full(subtotal(r))}
      </div>
      <div className="between">
        <span>
          {t("Tax", "IVA")} · {r.v.tax}%
        </span>
        {full(total(r) - subtotal(r))}
      </div>
      <div className="between">
        <strong>Total · {company.currency}</strong>
        <strong>{full(total(r))}</strong>
      </div>
      {paid(r) > 0 && (
        <div className="between">
          <span>{t("Balance due", "Saldo pendiente")}</span>
          {full(outstanding(r))}
        </div>
      )}
    </div>
  );
  function form() {
    const transfer = active === "movement" && v.type === "transfer";
    const fields = schema(active, t, enabled.inventory || !!draft.lines?.some((l) => l.product));
    if (transfer) {
      fields.splice(
        3,
        1,
        { key: "to", type: "ref", ref: "warehouse", label: t("Destination", "Destino") },
        { key: "qty", type: "number", label: t("Units to move", "Unidades a mover") },
      );
    }
    const lines = draft.lines ?? [];
    function update(i: number, line: Partial<Line>) {
      setDraft({ ...draft, lines: lines.map((l, j) => (i === j ? { ...l, ...line } : l)) });
    }
    function save() {
      const row = change(draft, { name: v.name.trim() });
      if (row.lines && !row.lines.some((l) => l.product)) row.v.warehouse = "";
      if (transfer) row.v.qty = String(-Math.abs(Number(v.qty)));
      if (row.kind === "ledger" && !row.source && row.v.type !== "income") row.cogs = 0;
      commit([row], () => {
        const parent = parents.current.pop();
        if (parent) open("form", change(parent.row, { [parent.key]: row.id }));
        else if (enabled[owner(active)]) {
          navigate(owner(active), active);
          if (active === "deal") setBoard(true);
        }
      });
    }
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="fields">{fields.map(fieldInput)}</div>
        {draft.lines && (
          <>
            <div className="between sectionTitle">
              <h3>{t("Line items", "Conceptos")}</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    lines: [...lines, { product: "", description: "", qty: 1, price: 0, cost: 0 }],
                  })
                }
              >
                <Plus />
                {t("Add line", "Agregar línea")}
              </button>
            </div>
            {lines.map((line, i) => (
              <div key={i + "-" + line.product} className="lineItem">
                <div className="fields">
                  {(enabled.inventory || line.product) && (
                    <label>
                      {t("Product", "Producto")}
                      <select
                        value={line.product}
                        onChange={(e) => {
                          const p = lookup.get(e.target.value);
                          update(
                            i,
                            p ? lineFor(p, line.qty, active === "po") : { product: "", cost: 0 },
                          );
                        }}
                      >
                        <option value="">
                          {t("Custom item / service", "Concepto libre / servicio")}
                        </option>
                        {list("product").map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.v.sku} · {p.v.name} ({qty(p.id, v.warehouse)})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label>
                    {t("Description", "Descripción")}
                    <input
                      required
                      value={line.description}
                      onChange={(e) => update(i, { description: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("Quantity", "Cantidad")}
                    <input
                      required
                      type="number"
                      step="any"
                      min="0"
                      value={line.qty || ""}
                      onChange={(e) => update(i, { qty: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    {t("Unit price", "Precio unitario")} · {company.base}
                    <input
                      required
                      type="number"
                      min="0"
                      step=".01"
                      key={line.product}
                      value={line.price / 100}
                      onChange={(e) => update(i, { price: cents(e.target.value) })}
                    />
                  </label>
                </div>
                <div className="between">
                  {lines.length > 1 ? (
                    <IconButton
                      label={remove}
                      icon={Trash2}
                      click={() => setDraft({ ...draft, lines: lines.filter((_, j) => j !== i) })}
                    />
                  ) : (
                    <span />
                  )}
                  {full(Math.round(line.qty * line.price))}
                </div>
              </div>
            ))}
            {moneySummary(draft)}
          </>
        )}
        <footer>
          <button type="button" onClick={close}>
            {cancel}
          </button>
          <button className="primary" type="submit">
            <Check />
            {existing ? t("Save changes", "Guardar cambios") : t("Save", "Guardar")}
          </button>
        </footer>
      </form>
    );
  }
  function detail() {
    const party = lookup.get(v.party);
    const links = rows.filter((r) => r.source === draft.id || r.id === draft.source);
    return (
      <>
        <article className="document">
          {draft.lines ? (
            <>
              <div className="between">
                <div>
                  <h2>{company.name}</h2>
                  <small>{company.tagline}</small>
                </div>
                <div>
                  <strong>
                    {active === "invoice" ? t("Invoice", "Factura") : label(active)} · {v.name}
                  </strong>
                  <div>{badge(status(draft))}</div>
                </div>
              </div>
              <div className="between sectionTitle">
                <div>
                  <small>
                    {active === "po" ? t("Vendor", "Proveedor") : t("Bill to", "Facturar a")}
                  </small>
                  <h3>{party?.v.name}</h3>
                  <div>{party?.v.address}</div>
                  {party?.v.email}
                </div>
                <div>
                  <small>
                    {t("Issued", "Emisión")} · {v.date}
                  </small>
                  <div>
                    {t("Due", "Vence")} · {v.due}
                  </div>
                  {v.warehouse && draft.lines.some((l) => l.product) && (
                    <small>{title(v.warehouse)}</small>
                  )}
                </div>
              </div>
              <div className="scrollTable">
                <table>
                  <thead>
                    <tr>
                      <th>{t("Item", "Concepto")}</th>
                      <th>{t("Qty", "Cant.")}</th>
                      <th>{t("Price", "Precio")}</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.lines.map((l, i) => (
                      <tr key={i}>
                        <td>{l.description}</td>
                        <td>{l.qty}</td>
                        <td>{full(l.price)}</td>
                        <td>{full(Math.round(l.price * l.qty))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {moneySummary(draft)}
              <p>{v.notes}</p>
            </>
          ) : (
            <div className="fields">
              {schema(active, t, true)
                .filter((f) => v[f.key])
                .map((f) => (
                  <div key={f.key}>
                    <small>{f.label}</small>
                    <div>
                      {f.ref
                        ? title(v[f.key])
                        : f.options
                          ? statusName(v[f.key])
                          : f.type === "money"
                            ? full(cents(v[f.key]))
                            : v[f.key]}
                    </div>
                  </div>
                ))}
              {status(draft) && badge(status(draft))}
              {v.to && (
                <div>
                  {t("Destination", "Destino")} · {title(v.to)}
                </div>
              )}
              {active === "product" &&
                list("warehouse").map((w) => (
                  <div key={w.id}>
                    {w.v.name} · {qty(draft.id, w.id)}
                  </div>
                ))}
            </div>
          )}
          {doc(active) &&
            (COMPANY_CONFIG.customFields[active] ?? []).map(
              (f) =>
                v["custom_" + f.key] && (
                  <p key={f.key}>
                    {t(f.en, f.es)} · {v["custom_" + f.key]}
                  </p>
                ),
            )}
        </article>
        {draft.by && (
          <small>
            {t("Updated by", "Actualizado por")} {draft.by} ·{" "}
            {new Date(draft.at).toLocaleString(loc)}
          </small>
        )}
        {links.length > 0 && (
          <div className="related">
            <h3>{t("Linked records", "Registros vinculados")}</h3>
            {links.map((r) => (
              <button key={r.id} onClick={() => open("detail", r)}>
                {label(r.kind)} · {r.v.name}
                <ChevronRight />
              </button>
            ))}
          </div>
        )}
        <footer>
          {active === "invoice" && (
            <>
              <IconButton
                label={t("Print", "Imprimir")}
                icon={Printer}
                click={() => window.print()}
              />
              <IconButton
                label={t("Download invoice", "Descargar factura")}
                icon={Download}
                click={() => {
                  const content = document.querySelector("dialog article")?.outerHTML;
                  download(
                    v.name + ".html",
                    '<!doctype html><meta charset="utf-8"><style>body{font:15px system-ui;margin:5%;color:#172236} .between{display:flex;justify-content:space-between;margin:18px 0}table{width:100%;text-align:left;border-collapse:collapse}td,th{padding:12px 4px;border-bottom:1px solid #ccc}.summary{margin-left:auto;width:55%}small{color:#586477}</style>' +
                      content,
                    "text/html",
                  );
                }}
              />
            </>
          )}
          {actions(draft, true)}
        </footer>
      </>
    );
  }
  const quick = (["invoice", "po", "expense", "product"] as Kind[]).filter(
    (k) => enabled[owner(k)],
  );
  const quickButtons = quick.map((k, i) => (
    <button key={k} className={i === 0 ? "primary" : ""} onClick={() => create(k)}>
      <Plus />
      {createLabel(k)}
    </button>
  ));
  function entry(r: Row) {
    const Icon = modules[owner(r.kind)][2];
    return (
      <button className="entry" key={r.id} onClick={() => open("detail", r)}>
        <span className={"tile " + owner(r.kind)}>
          <Icon />
        </span>
        <span className="grow">
          <b>{r.v.name}</b>
          <small>
            {label(r.kind)} ·{" "}
            {r.v.party || r.v.employee
              ? title(r.v.party || r.v.employee)
              : statusName(status(r)) || date(r.v.date)}
          </small>
        </span>
        <span className="right">
          {total(r) > 0 ? money(total(r)) : statusName(status(r))}
          <small>{date(day(0, new Date(r.at)))}</small>
        </span>
      </button>
    );
  }
  function aging() {
    return (
      <div className="aging">
        {[receivables, payables].map((data, i) => {
          const amount = sum(data, outstanding);
          const buckets = [0, 1, 31, 61].map((start, j) =>
            sum(
              data.filter((r) => {
                const late = Math.max(0, Math.round((+time(today) - +time(r.v.due)) / 86400000));
                return late >= start && late < [1, 31, 61, Infinity][j];
              }),
              outstanding,
            ),
          );
          return (
            <div key={i}>
              <div className="between">
                <b>{i ? t("Payables", "Por pagar") : t("Receivables", "Por cobrar")}</b>
                <strong>{money(amount)}</strong>
              </div>
              <div className="bar">
                {buckets.map((n, j) => (
                  <span
                    key={j}
                    title={full(n)}
                    style={{ width: (n / (amount || 1)) * 100 + "%" }}
                  />
                ))}
              </div>
              <div className="buckets">
                {buckets.map((n, j) => (
                  <div key={j}>
                    <small>{[t("Current", "Al día"), "1–30", "31–60", "61+"][j]}</small>
                    <b>{money(n)}</b>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  function modal() {
    if (!popup) return null;
    const titles: Record<Popup, string> = {
      undo: undoLabel,
      detail: v.name,
      form:
        v.to !== undefined
          ? t("Transfer stock", "Transferir stock")
          : existing
            ? edit + " · " + v.name
            : createLabel(active),
      delete: remove,
      payment: t("Record payment", "Registrar pago"),
      brain: t("Company Brain", "Cerebro de empresa"),
      search: t("Search workspace", "Buscar en el espacio"),
      actions: t("Quick actions", "Acciones rápidas"),
      approvals: t("Pending approvals", "Aprobaciones pendientes"),
      aging: t("Past due", "Vencimientos"),
      low: t("Low stock", "Stock bajo"),
      import: t("Import JSON", "Importar JSON"),
      reload: t("Reload demo data", "Recargar datos de prueba"),
      clear: t("Clear demo data · Start fresh", "Borrar datos · Empezar de cero"),
    };
    const results =
      popup === "search" ? rows.filter((r) => enabled[owner(r.kind)] && matches(r, query)) : [];
    const danger = popup === "import" || popup === "clear" || popup === "reload";
    return (
      <Modal key={popup + draft.id} title={titles[popup]} close={close}>
        {alert}
        {popup === "form" && form()}
        {popup === "detail" && detail()}
        {popup === "actions" && <div className="stack">{quickButtons}</div>}
        {popup === "payment" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = cents(amount);
              if (n > 0 && n <= outstanding(draft)) commit(settle(draft, n));
            }}
          >
            <p>
              {v.name} · {title(v.party)}
            </p>
            <h2>{full(outstanding(draft))}</h2>
            <label>
              {t("Payment amount", "Importe del pago")} · {company.base}
              <input
                required
                value={amount}
                type="number"
                step=".01"
                min=".01"
                max={outstanding(draft) / 100}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <footer>
              <button className="primary">{t("Confirm payment", "Confirmar pago")}</button>
            </footer>
          </form>
        )}
        {popup === "undo" && (
          <>
            <p>
              {v.name} ·{" "}
              {t(
                "Reopen this record and remove all its payments, journal entries, stock movements and any unpaid bill?",
                "¿Reabrir el registro y retirar sus pagos, asientos, movimientos de stock y cuenta pendiente?",
              )}
            </p>
            <footer>
              <button onClick={close}>{cancel}</button>
              <button className="danger" onClick={() => reverse(draft)}>
                {undoLabel}
              </button>
            </footer>
          </>
        )}
        {popup === "delete" && (
          <>
            <p>
              {t("Delete this record?", "¿Eliminar este registro?")} {v.name}
            </p>
            <footer>
              <button onClick={close}>{cancel}</button>
              <button className="danger" onClick={() => erase(draft)}>
                {remove}
              </button>
            </footer>
          </>
        )}
        {danger && (
          <>
            <p>
              {t(
                "This replaces all shared ERP records, including your own entries. Export a backup first.",
                "Esto reemplaza todos los datos compartidos, incluidos los tuyos. Exporta un respaldo primero.",
              )}
            </p>
            {popup === "import" && backup && (
              <strong>
                {backup.company.name} · {backup.rows.length}
              </strong>
            )}
            <footer>
              <button onClick={close}>{cancel}</button>
              <button className="danger" onClick={() => replace(popup)}>
                {t("Confirm replacement", "Confirmar reemplazo")}
              </button>
            </footer>
          </>
        )}
        {popup === "brain" && (
          <>
            <form
              className="inline"
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  const result = await window.mist.kb.search(query.trim());
                  if (result.error) throw Error(result.error);
                  setSources(result);
                });
              }}
            >
              <input
                type="search"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Search company policies", "Buscar políticas internas")}
              />
              <button className="primary">
                <Search />
                {t("Search", "Buscar")}
              </button>
            </form>
            {sources?.sources.length === 0 && <p>{t("No matches", "Sin resultados")}</p>}
            {sources?.sources.map((s, i) => (
              <div className="related" key={i}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                {s.source_url && /^https:\/\//i.test(s.source_url) && (
                  <a href={s.source_url} rel="noreferrer" target="_blank">
                    {s.source_url}
                  </a>
                )}
              </div>
            ))}
          </>
        )}
        {popup === "search" && (
          <>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(100);
              }}
              placeholder={titles.search}
            />
            {results.slice(0, visible).map(entry)}
            {!results.length && empty}
            {visible < results.length && (
              <button onClick={() => setVisible(visible + 100)}>
                {t("Show more", "Ver más")} · {visible} / {results.length}
              </button>
            )}
          </>
        )}
        {popup === "approvals" && approvals.map(entry)}
        {popup === "aging" && overdue.map(entry)}
        {popup === "low" &&
          low.map((r) => (
            <div className="between related" key={r.id}>
              <b>
                {r.v.name} · {qty(r.id)}
              </b>
              {actions(r)}
            </div>
          ))}
      </Modal>
    );
  }

  function overview() {
    const from = day(1 - period);
    const history = journal.filter((r) => r.v.date >= from && r.v.date <= today);
    const prior = journal.filter((r) => r.v.date >= day(1 - 2 * period) && r.v.date < from);
    const income = (items: Row[]) => sum(items, revenue);
    const gross = (items: Row[]) => income(items) - sum(items, cogs);
    const profit = (items: Row[]) => gross(items) - sum(items, overhead);
    const margin = (items: Row[]) => (income(items) ? (100 * gross(items)) / income(items) : 0);
    const delta = (a: number, b: number) => {
      if (!b) return <span>{company.currency}</span>;
      const diff = ((a - b) / Math.abs(b)) * 100;
      return (
        <span className={diff >= 0 ? "positive" : "negative"}>
          {diff >= 0 ? <ArrowUpRight /> : <ArrowDownLeft />}
          {Math.abs(diff).toFixed(1)}%
        </span>
      );
    };
    const points = Array.from({ length: period }, (_, i) => {
      const d = day(1 - period + i);
      return {
        label: date(d),
        value:
          cash -
          sum(
            history.filter((r) => r.v.date > d),
            flow,
          ),
      };
    });
    const series = (fn: (items: Row[]) => number) =>
      points.map((_, i) =>
        fn(
          history.filter(
            (r) => r.v.date <= day(1 - period + i) && r.v.date >= day(-period + i - 5),
          ),
        ),
      );
    const attention = (
      text: string,
      items: Row[],
      p: Popup,
      Icon: LucideIcon,
      tone: string,
      sub: string,
    ) => (
      <button className="entry" disabled={!items.length} onClick={() => open(p)}>
        <span className={"tile " + tone}>
          <Icon />
        </span>
        <span className="grow">
          <b>{text}</b>
          <small>{sub}</small>
        </span>
        <strong>{items.length}</strong>
        <ChevronRight />
      </button>
    );
    return (
      <>
        <div className="scores panel">
          <Metric
            title={t("Revenue", "Ingresos")}
            value={money(income(history))}
            subtitle={delta(income(history), income(prior))}
            series={series(income)}
            icon={TrendingUp}
          />
          <Metric
            title={t("Gross margin", "Margen bruto")}
            value={margin(history).toFixed(1) + "%"}
            subtitle={delta(margin(history), margin(prior))}
            series={series(margin)}
            icon={Activity}
          />
          <Metric
            title={t("Cash balance", "Saldo de caja")}
            value={money(cash)}
            subtitle={delta(cash, cash - sum(history, flow))}
            series={points.map((p) => p.value)}
            icon={Wallet}
          />
          <Metric
            title={t("Net income", "Utilidad neta")}
            value={money(profit(history))}
            subtitle={delta(profit(history), profit(prior))}
            series={series(profit)}
            icon={CircleDollarSign}
          />
        </div>
        <div className="split">
          <section className="panel pad">
            <div className="between">
              <h2>{t("Cash flow", "Flujo de caja")}</h2>
              <label className="inline picker">
                <CalendarDays />
                <select
                  aria-label={t("Period", "Periodo")}
                  value={period}
                  onChange={(e) => setPeriod(Number(e.target.value))}
                >
                  {[7, 30, 60, 90].map((n) => (
                    <option value={n} key={n}>
                      {t("Last " + n + " days", "Últimos " + n + " días")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="legend">
              <span>
                <i />
                {t("Balance", "Saldo")}
              </span>
              <span className="positive">
                <ArrowDownLeft />
                {money(
                  sum(
                    history.filter((r) => flow(r) > 0),
                    flow,
                  ),
                )}
              </span>
              <span className="negative">
                <ArrowUpRight />
                {money(
                  -sum(
                    history.filter((r) => flow(r) < 0),
                    flow,
                  ),
                )}
              </span>
            </div>
            <Chart
              caption={t("Daily cash balance", "Saldo diario")}
              points={points}
              format={full}
              axis={axis}
            />
          </section>
          <section className="panel pad focusPanel">
            <h2>{t("Needs attention", "Por atender")}</h2>
            {attention(
              t("Pending approvals", "Aprobaciones pendientes"),
              approvals,
              "approvals",
              Clock3,
              "purchasing",
              t("Bills, expenses & leave", "Cuentas, gastos y permisos"),
            )}
            {enabled.inventory &&
              attention(
                t("Low stock", "Stock bajo"),
                low,
                "low",
                Package,
                "inventory",
                t("At or below reorder point", "En punto de reposición"),
              )}
            {attention(
              t("Past due", "Vencimientos"),
              overdue,
              "aging",
              ReceiptText,
              "late",
              money(sum(overdue, outstanding)) +
                " · " +
                t("Invoices & bills", "Facturas y cuentas"),
            )}
          </section>
          <section className="panel pad feed">
            <div className="between">
              <h2>{t("Recent activity", "Actividad reciente")}</h2>
              <button className="link" onClick={() => open("search")}>
                {t("View all", "Ver todo")}
                <ArrowRight />
              </button>
            </div>
            {rows
              .filter((r) => enabled[owner(r.kind)])
              .slice(0, 6)
              .map(entry)}
            {!rows.length && empty}
          </section>
          <section className="panel pad">
            <h2>
              {t("Aging", "Antigüedad")} <small>· {t("Days", "Días")}</small>
            </h2>
            {aging()}
          </section>
        </div>
      </>
    );
  }
  const empty = (
    <div className="empty">
      <Package />
      <h3>{t("No records here", "Sin registros")}</h3>
    </div>
  );
  function accounting() {
    const entries = journal.filter((r) => r.v.date.startsWith(month));
    const rev = sum(entries, revenue),
      cost = sum(entries, cogs),
      opex = sum(entries, overhead);
    let balance = cash;
    const points = Array.from({ length: 13 }, (_, i) => {
      const due = (r: Row, lag: number) =>
        Math.max(
          0,
          Math.floor((Math.round((+time(r.v.due) - +time(today)) / 86400000) + lag) / 7),
        ) === i;
      balance +=
        sum(
          receivables.filter((r) => due(r, delay)),
          outstanding,
        ) -
        sum(
          payables.filter((r) => due(r, 0)),
          outstanding,
        ) -
        cents(weekly);
      return { label: date(day(7 * i + 6)), value: balance };
    });
    return (
      <div className="split">
        <section className="panel pad">
          <div className="between">
            <h2>{t("13-week cash flow", "Flujo a 13 semanas")}</h2>
            <b>{money(balance)}</b>
          </div>
          <div className="inline forecast">
            <label>
              {t("Collection delay · days", "Demora de cobro · días")}
              <input
                type="number"
                min="0"
                value={delay}
                onChange={(e) => setDelay(Number(e.target.value))}
              />
            </label>
            <label>
              {t("Extra spend / week", "Gasto extra / semana")} · {company.base}
              <input
                type="number"
                placeholder="0"
                value={weekly}
                onChange={(e) => setWeekly(e.target.value)}
              />
            </label>
          </div>
          <Chart
            caption={t("Projection", "Proyección")}
            points={points}
            format={full}
            axis={axis}
          />
        </section>
        <section className="panel pad pnl">
          <div className="between">
            <h2>{t("Profit & loss", "Resultados")}</h2>
            <input
              type="month"
              value={month}
              aria-label={t("Month", "Mes")}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
          {[
            t("Revenue", "Ingresos"),
            t("Cost of goods sold", "Costo de ventas"),
            t("Gross profit", "Utilidad bruta"),
            t("Operating expenses", "Gastos operativos"),
            t("Net income", "Utilidad neta"),
          ].map((s, i) => (
            <div className="between" key={s}>
              <span>{s}</span>
              <strong>{money([rev, -cost, rev - cost, -opex, rev - cost - opex][i])}</strong>
            </div>
          ))}
        </section>
      </div>
    );
  }
  function exportLedger(csv: boolean) {
    const data = journal.map((r) => ({
      date: r.v.date,
      reference: r.v.name,
      category: r.v.category ?? "",
      type: r.v.type,
      currency: company.base,
      cash: flow(r) / 100,
      revenue: revenue(r) / 100,
      cogs: cogs(r) / 100,
      expense: overhead(r) / 100,
      source: r.source ?? "",
    }));
    if (!csv) return download("journal.json", JSON.stringify(data, null, 2));
    const quote = (raw: string | number) => {
      const s = typeof raw === "string" && /^\s*[=+@-]/.test(raw) ? "'" + raw : String(raw);
      return '"' + s.replaceAll('"', '""') + '"';
    };
    download(
      "journal.csv",
      [
        "date,reference,category,type,currency,cash,revenue,cogs,expense,source",
        ...data.map((r) => Object.values(r).map(quote).join(",")),
      ].join("\r\n"),
      "text/csv",
    );
  }
  function matches(r: Row, q: string) {
    if (!q.trim()) return true;
    return [
      label(r.kind),
      ...Object.values(r.v),
      title(r.v.party),
      title(r.v.employee),
      title(r.v.product),
      statusName(status(r)),
      ...(r.lines?.map((l) => l.description) ?? []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());
  }
  function kanban(data: Row[]) {
    return (
      <div className="board">
        {stages.map((stage) => {
          const cards = data.filter((r) => r.v.status === stage);
          return (
            <section
              key={stage}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const r = lookup.get(e.dataTransfer.getData("text/plain"));
                if (r?.kind === "deal") commit([change(r, { status: stage })]);
              }}
            >
              <div className="between">
                <h3>{badge(stage)}</h3>
                <small>{cards.length}</small>
              </div>
              <strong>{money(sum(cards, total))}</strong>
              {cards.map((r) => (
                <article
                  className="panel"
                  key={r.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", r.id)}
                >
                  <button onClick={() => open("detail", r)}>{r.v.name}</button>
                  <small>{title(r.v.party)}</small>
                  <h3>{money(total(r))}</h3>
                  <div className="between">
                    <small>
                      <CalendarDays />
                      {date(r.v.due)}
                    </small>
                    <span title={title(r.v.employee)}>
                      <Avatar name={title(r.v.employee)} />
                    </span>
                  </div>
                  <select
                    aria-label={t("Move", "Mover") + " " + r.v.name}
                    value={stage}
                    onChange={(e) => commit([change(r, { status: e.target.value })])}
                  >
                    {stages.map((s) => (
                      <option key={s} value={s}>
                        {statusName(s)}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    );
  }
  function directory() {
    const data = list(kind);
    const filtered = data.filter((r) => (!filter || status(r) === filter) && matches(r, search));
    const statuses = [...new Set(data.map(status).filter(Boolean))];
    const index = Math.min(page, Math.max(0, Math.ceil(filtered.length / size) - 1));
    const displayed = filtered.slice(index * size, (index + 1) * size);
    const fields = schema(kind, t, enabled.inventory);
    const cols: Record<Kind, string[]> = {
      invoice: ["name", "party", "due", "status", "amount"],
      quote: ["name", "party", "due", "status", "amount"],
      order: ["name", "party", "due", "status", "amount"],
      po: ["name", "party", "due", "status", "amount"],
      bill: ["name", "party", "due", "status", "amount"],
      vendor: ["name", "email", "phone"],
      customer: ["name", "email", "phone", "balance"],
      product: ["name", "cost", "price", "margin", "stock", "reorder", "status"],
      warehouse: ["name", "address", "stock"],
      movement: ["name", "product", "warehouse", "qty", "date"],
      ledger: ["name", "date", "category", "type", "amount"],
      deal: ["name", "party", "employee", "status", "amount"],
      task: ["name", "project", "party", "employee", "due", "status"],
      employee: ["name", "department", "role", "status", "salary"],
      expense: ["name", "employee", "category", "status", "amount"],
      leave: ["name", "employee", "date", "due", "status"],
    };
    const headers: Fields = {
      amount: t("Amount", "Importe"),
      status: t("Status", "Estado"),
      stock: t("On hand", "Existencias"),
      margin: t("Margin", "Margen"),
      balance: t("Open AR", "Por cobrar"),
      qty: t("Change", "Cambio"),
    };
    const field = (key: string) => fields.find((f) => f.key === key);
    function cell(r: Row, key: string) {
      const { v } = r;
      if (key === "name")
        return (
          <button className="rowName" onClick={() => open("detail", r)}>
            {["customer", "vendor", "employee"].includes(kind) ? (
              <Avatar name={v.name} />
            ) : kind === "product" ? (
              <span className="tile sales">
                <Package />
              </span>
            ) : null}
            <span>
              {v.name}
              {kind === "product" && (
                <small>
                  {v.sku} · {v.category}
                </small>
              )}
              {kind === "movement" && <small>{statusName(v.type)}</small>}
            </span>
          </button>
        );
      if (key === "status" || key === "type")
        return (
          <>
            {badge(status(r))}
            {kind === "invoice" && paid(r) > 0 && outstanding(r) > 0 && (
              <small>
                {money(outstanding(r))} {t("due", "pendiente")}
              </small>
            )}
          </>
        );
      if (key === "amount")
        return kind === "ledger" ? (
          <b className={flow(r) > 0 ? "positive" : "negative"}>{full(flow(r))}</b>
        ) : (
          <b>{full(total(r))}</b>
        );
      if (key === "party" || key === "employee")
        return (
          <span className="inline">
            <Avatar name={title(v[key])} />
            {title(v[key])}
          </span>
        );
      if (key === "balance")
        return money(
          sum(
            receivables.filter((i) => i.v.party === r.id),
            outstanding,
          ),
        );
      if (key === "margin")
        return Number(v.price)
          ? ((1 - Number(v.cost) / Number(v.price)) * 100).toFixed(1) + "%"
          : "—";
      if (key === "stock")
        return kind === "product" ? (
          <>
            <b>{qty(r.id)}</b>
            <small>
              {list("warehouse")
                .map((w) => w.v.name + " " + qty(r.id, w.id))
                .join(" · ")}
            </small>
          </>
        ) : (
          sum(list("product"), (p) => qty(p.id, r.id))
        );
      if (key === "warehouse") return title(v.warehouse) + (v.to ? " → " + title(v.to) : "");
      if (field(key)?.ref) return title(v[key]);
      if (field(key)?.type === "money") return money(cents(v[key]));
      if (field(key)?.type === "date")
        return (
          <span title={v[key]} className={key === "due" && lateIds.has(r.id) ? "negative" : ""}>
            {date(v[key])}
          </span>
        );
      return v[key] || "—";
    }
    return (
      <>
        {module === "accounting" && accounting()}
        {module === "inventory" && low.length > 0 && (
          <button className="notice" onClick={() => open("low")}>
            <Package />
            {t("Low stock", "Stock bajo")} · {low.length}
            <span>{low.map((p) => p.v.sku).join(", ")}</span>
            <ChevronRight />
          </button>
        )}
        <div className="tabbar">
          {tabs[module].map((k) => (
            <button
              className={kind === k ? "chosen" : ""}
              key={k}
              onClick={() => navigate(module, k)}
            >
              {label(k)}
              <small>{list(k).length}</small>
            </button>
          ))}
        </div>
        <div className="between tools">
          <div className="inline">
            <label className="searchBox">
              <Search />
              <input
                type="search"
                value={search}
                placeholder={t("Search", "Buscar") + "…"}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </label>
            {statuses.length > 0 && (
              <select
                value={filter}
                aria-label={t("Filter", "Filtrar")}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">{t("All statuses", "Todos")}</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {statusName(s)}
                  </option>
                ))}
              </select>
            )}
          </div>
          {kind === "deal" && (
            <button onClick={() => setBoard(!board)}>
              {board ? <List /> : <Kanban />}
              {board ? t("Table", "Tabla") : t("Board", "Tablero")}
            </button>
          )}
          {kind === "ledger" && (
            <div className="inline">
              <button onClick={() => exportLedger(true)}>
                <Download />
                CSV
              </button>
              <button onClick={() => exportLedger(false)}>
                <Download />
                JSON
              </button>
            </div>
          )}
          {kind === "employee" && (
            <b>
              {t("Monthly payroll", "Nómina mensual")} ·{" "}
              {money(
                sum(
                  data.filter((r) => r.v.status === "active"),
                  (r) => cents(r.v.salary),
                ),
              )}
            </b>
          )}
          {kind === "invoice" && (
            <b>
              {t("Outstanding", "Por cobrar")} · {money(sum(receivables, outstanding))}
            </b>
          )}
          {kind === "bill" && (
            <b>
              {t("Outstanding", "Por pagar")} · {money(sum(payables, outstanding))}
            </b>
          )}
        </div>
        {kind === "deal" && board ? (
          kanban(filtered)
        ) : (
          <div className="panel listing">
            <div className="scrollTable">
              <table>
                <thead>
                  <tr>
                    {cols[kind].map((key) => (
                      <th key={key}>{headers[key] || field(key)?.label}</th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {displayed.map((r) => (
                    <tr key={r.id} onClick={() => open("detail", r)}>
                      {cols[kind].map((key) => (
                        <td key={key}>{cell(r, key)}</td>
                      ))}
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="rowActions">
                          {actions(r)}
                          <IconButton
                            label={t("Open", "Abrir") + " " + r.v.name}
                            icon={ChevronRight}
                            click={() => open("detail", r)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filtered.length && empty}
            <div className="pager between">
              <span>
                {filtered.length ? index * size + 1 : 0}–{index * size + displayed.length} /{" "}
                {filtered.length}
              </span>
              <div className="inline">
                <select
                  aria-label={t("Page size", "Filas")}
                  value={size}
                  onChange={(e) => {
                    setPage(0);
                    setSize(+e.target.value);
                  }}
                >
                  {[50, 100, 250, 500].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <button disabled={index === 0} onClick={() => setPage(index - 1)}>
                  <ChevronLeft />
                </button>
                <button
                  disabled={(index + 1) * size >= filtered.length}
                  onClick={() => setPage(index + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  function settings(c: Company) {
    const exportAll = () => {
      const snapshot: Backup = {
        format: "mist-erp/1",
        demo: state.demo,
        company,
        prefs,
        rows: rows.map(({ id, kind, v, source, lines, at, net, cogs, by }) => ({
          id,
          kind,
          v,
          source,
          lines,
          at,
          net,
          cogs,
          by,
        })),
      };
      download("mist-erp-" + today + ".json", JSON.stringify(snapshot, null, 2));
    };
    return (
      <div className="split settingsArea">
        <form
          className="panel pad stack"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              if (!c.name.trim())
                throw Error(t("Enter a company name", "Escribe el nombre de la empresa"));
              assign(await publish(workspace, { ...state, company: c }, workspace.history));
              setMessage(saved);
            });
          }}
        >
          <h2>{t("Company profile", "Perfil de empresa")}</h2>
          <div className="fields">
            <label>
              {t("Company name", "Empresa")}
              <input
                required
                value={c.name}
                onChange={(e) => setProfile({ ...c, name: e.target.value })}
              />
            </label>
            <label>
              {t("Tagline", "Lema")}
              <input
                value={c.tagline}
                onChange={(e) => setProfile({ ...c, tagline: e.target.value })}
              />
            </label>
            <label>
              {t("Display currency", "Moneda de visualización")}
              <select
                value={c.currency}
                onChange={(e) => setProfile({ ...c, currency: e.target.value as Currency })}
              >
                {["USD", "MXN", "EUR"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              {t("Tax %", "IVA %")}
              <input
                required
                min="0"
                step="any"
                type="number"
                value={c.tax}
                onChange={(e) => setProfile({ ...c, tax: Number(e.target.value) })}
              />
            </label>
            {(["MXN", "EUR"] as const).map((k) => (
              <label key={k}>
                {k} / USD
                <input
                  required
                  type="number"
                  min="0.000001"
                  step="any"
                  value={c.fx[k]}
                  onChange={(e) =>
                    setProfile({ ...c, fx: { ...c.fx, [k]: Number(e.target.value) } })
                  }
                />
              </label>
            ))}
            <label>
              {t("Brand", "Marca")}
              <input
                type="color"
                value={c.accent}
                onChange={(e) => setProfile({ ...c, accent: e.target.value })}
              />
            </label>
          </div>
          <small>
            {t("Enter amounts in", "Ingresa importes en")} {c.base}.{" "}
            {t(
              "Display rates apply to all reports. Tax changes apply to new documents.",
              "Las tasas se aplican a todos los reportes. El IVA solo cambia en documentos nuevos.",
            )}
          </small>
          <button className="primary">
            <Check />
            {t("Save changes", "Guardar cambios")}
          </button>
        </form>
        <section className="panel pad">
          <h2>{t("My modules", "Mis módulos")}</h2>
          {moduleKeys.map((m) => (
            <div className="switchRow between" key={m}>
              <b>{modName(m)}</b>
              <button
                role="switch"
                aria-label={modName(m)}
                aria-checked={enabled[m]}
                onClick={() => preference({ ...prefs, modules: { ...enabled, [m]: !enabled[m] } })}
              >
                <i />
              </button>
            </div>
          ))}
        </section>
        <section className="panel pad">
          <h2>{t("Connector sync", "Conectores")}</h2>
          {(Object.keys(integrations) as Connector[]).map((key) => {
            const info = sync[key];
            return (
              <div className="connector" key={key}>
                <div className="between">
                  <b>{integrations[key]}</b>
                  {COMPANY_CONFIG.connectors[key] ? (
                    <div className="inline">
                      <small>
                        {info?.updated ?? (info?.error ? t("Offline", "Sin conexión") : "…")}
                      </small>
                      <IconButton
                        icon={RefreshCw}
                        label={t("Refresh", "Actualizar")}
                        click={() => void syncOne(key)}
                      />
                    </div>
                  ) : (
                    <small>{state.demo ? "Demo" : t("Not configured", "Sin configurar")}</small>
                  )}
                </div>
                {info?.error && (
                  <p className="negative">
                    {info.error} ·{" "}
                    {t(
                      "Connect your account in Mist or request access.",
                      "Conecta tu cuenta en Mist o solicita acceso.",
                    )}
                  </p>
                )}
                {info?.result && (
                  <details>
                    <summary>{t("Live data · Read only", "Datos en vivo · Solo lectura")}</summary>
                    <pre>{info.result}</pre>
                  </details>
                )}
              </div>
            );
          })}
        </section>
        <section className="panel pad stack">
          <h2>{t("Workspace data", "Datos compartidos")}</h2>
          <small>
            {rows.length} {t("records", "registros")} ·{" "}
            {state.demo ? t("Demo enabled", "Demo activa") : t("Company data", "Datos de empresa")}
          </small>
          <button onClick={exportAll}>
            <Download />
            {t("Export full ERP backup (JSON)", "Exportar respaldo completo (JSON)")}
          </button>
          <button onClick={() => fileRef.current?.click()}>
            <Upload />
            {t("Import JSON", "Importar JSON")}
          </button>
          <input
            hidden
            type="file"
            ref={fileRef}
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file)
                void run(async () => {
                  setBackup(parseBackup(await file.text(), t));
                  open("import");
                });
            }}
          />
          <button className="negative" onClick={() => open("clear")}>
            <Trash2 />
            {t("Clear demo data · Start fresh", "Borrar datos · Empezar de cero")}
          </button>
          <button onClick={() => open("reload")}>
            <RefreshCw />
            {t("Reload demo data", "Recargar datos de prueba")}
          </button>
        </section>
      </div>
    );
  }
  const user = mist.context.userDisplayName || t("Team member", "Miembro");
  const transfer = () => {
    const r = initial("movement", rows, company);
    open(
      "form",
      change(r, { type: "transfer", name: t("Warehouse transfer", "Traslado"), to: "" }),
    );
  };
  function nav(m: Module) {
    const Icon = modules[m][2];
    return (
      enabled[m] && (
        <button
          key={m}
          aria-current={module === m ? "page" : undefined}
          onClick={() => navigate(m)}
        >
          <Icon />
          {modName(m)}
          {m === "inventory" && low.length > 0 && <span>{low.length}</span>}
        </button>
      )
    );
  }
  const brain = t("Company Brain", "Cerebro de empresa");
  const navToggle = () => (window.innerWidth <= 1000 ? setMenu(!menu) : setCompact(!compact));
  return (
    <div
      className={"erp " + (menu ? "menuOpen " : "") + (compact ? "collapsed" : "")}
      lang={prefs.locale}
      data-theme={prefs.theme}
      style={{ "--brand": company.accent } as CSSProperties}
      aria-busy={busy}
    >
      <style>{styles}</style>
      {menu && <button className="scrim" aria-label={cancel} onClick={() => setMenu(false)} />}
      <aside>
        <div className="brand">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="11" fill="var(--brand)" />
            <path d="M9 13 L20 7 32 13 20 19Z" fill="white" />
            <path d="M9 17 20 23 31 17 31 23 20 29 9 23Z" fill="white" opacity=".72" />
            <path d="M9 27 20 33 20 37 9 31Z" fill="white" opacity=".42" />
          </svg>
          <span>
            <strong>{company.name}</strong>
            <small>{company.tagline}</small>
          </span>
        </div>
        <nav>
          <h4>{t("Workspace", "Espacio")}</h4>
          {moduleKeys.slice(0, 5).map(nav)}
          <h4>{t("People", "Personas")}</h4>
          {moduleKeys.slice(5, 7).map(nav)}
        </nav>
        <nav className="bottom">
          <button onClick={() => open("brain")}>
            <BookOpen />
            {brain}
          </button>
          {nav("settings")}
        </nav>
        <div className="identity">
          <Avatar name={user} />
          <span>
            <b>{user}</b>
            <small>{state.demo ? t("Demo workspace", "Espacio de prueba") : company.name}</small>
          </span>
        </div>
      </aside>
      <div className="mainArea">
        <div className="topbar between">
          <div className="inline">
            <IconButton
              label={t("Menu", "Menú")}
              icon={window.innerWidth <= 1000 ? Menu : PanelLeft}
              click={navToggle}
            />
            <span className="crumb">
              {t("Workspace", "Espacio")}
              <ChevronRight />
            </span>
            <b>{modName(module)}</b>
          </div>
          <div className="inline rightTools">
            <button
              className="searchLaunch"
              aria-label={t("Search workspace", "Buscar en el espacio")}
              onClick={() => open("search")}
            >
              <Search />
              <span>{t("Search", "Buscar")}…</span>
              <kbd>⌘ K</kbd>
            </button>
            <IconButton
              icon={RefreshCw}
              label={t("Refresh", "Actualizar")}
              click={() => void refresh()}
            />
            <button
              className="iconBtn"
              onClick={() => preference({ ...prefs, locale: t("es", "en") as Locale })}
            >
              {t("ES", "EN")}
            </button>
            <IconButton
              label={t("Toggle theme", "Cambiar tema")}
              icon={prefs.theme === "dark" ? Sun : Moon}
              click={() =>
                preference({ ...prefs, theme: prefs.theme === "dark" ? "light" : "dark" })
              }
            />
            {!enabled.settings && (
              <IconButton
                icon={Settings2}
                label={modName("settings")}
                click={() => navigate("settings")}
              />
            )}
          </div>
        </div>
        <main>
          <header className="between headline">
            <div>
              <h1>{modName(module)}</h1>
              <small>
                {time(today).toLocaleDateString(loc, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}{" "}
                · {company.currency}
              </small>
            </div>
            {module === "overview" ? (
              <>
                <div className="quick">{quickButtons}</div>
                {quick.length > 0 && (
                  <button className="primary mobileAction" onClick={() => open("actions")}>
                    <Plus />
                    {t("New", "Nuevo")}
                    <ChevronDown />
                  </button>
                )}
              </>
            ) : (
              module !== "settings" && (
                <div className="inline headerButtons">
                  {module === "inventory" && (
                    <>
                      <button onClick={transfer}>
                        <ArrowLeftRight />
                        {t("Transfer", "Transferir")}
                      </button>
                      {kind !== "movement" && (
                        <button onClick={() => create("movement")}>
                          {createLabel("movement")}
                        </button>
                      )}
                    </>
                  )}
                  <button className="primary" onClick={() => create(kind)}>
                    <Plus />
                    {createLabel(kind)}
                  </button>
                </div>
              )
            )}
          </header>
          {!popup && alert}
          {module === "overview"
            ? overview()
            : module === "settings"
              ? settings(profile)
              : directory()}
        </main>
      </div>
      {modal()}
      {message && !popup && (
        <div role="status" className="toast">
          <CircleCheck />
          {message}
        </div>
      )}
      {busy && <div className="progressLine" />}
    </div>
  );
}

const styles = `
.erp {
 --bg:#f6f7fa; --panel:#fff; --side:#fcfcfd; --ink:#191e30; --muted:#687286; --line:#e3e6ee;
 --soft:#f3f5f9; --good:#0a8467; --bad:#cd4453; --amber:#ad650a;
 --shadow:0 1px 2px #17244506,0 2px 6px #17244503;
 --tint:color-mix(in srgb,var(--brand) 9%,var(--panel)); --link:var(--brand);
 display:grid;grid-template-columns:226px minmax(0,1fr);min-height:100dvh; color:var(--ink);
 background:var(--bg);font:500 13px/1.5 Manrope,-apple-system,sans-serif;letter-spacing:-.012em;
 font-variant-numeric:tabular-nums;overflow-wrap:anywhere;
}
.erp[data-theme=dark] {
 --bg:#101217;--panel:#191c24;--side:#15181f;--ink:#f3f5fa;--muted:#a3acbf;--line:#2b303b;
 --soft:#222733;--good:#53d6aa;--bad:#ff8393;--amber:#fbc068;--shadow:none;
 --link:color-mix(in srgb,var(--brand) 58%,white);--tint:color-mix(in srgb,var(--brand) 20%,var(--panel));
}
.erp :is(button,select,input){transition:box-shadow .15s;min-width:0}
.erp button,.erp input,.erp select,.picker,.searchBox{border:1px solid var(--line);border-radius:8px;background:var(--panel);min-height:36px;padding:7px 12px}
.erp button,.erp .inline,.between,.quick,.tabbar,.legend,.legend span,.erp small,.rowActions,.searchBox,.identity,.brand,.crumb,.erp footer,.erp .notice{display:flex;align-items:center;gap:8px}
.erp button{justify-content:center;font-weight:650;box-shadow:var(--shadow);line-height:1.35;text-align:left}
.erp button:hover:not(:disabled),.erp select:hover,.erp input:hover{background:var(--soft);border-color:color-mix(in srgb,var(--line),var(--muted) 20%)}
.erp button:active:not(:disabled){transform:translateY(1px)}
.erp :focus-visible{outline:2px solid var(--link);outline-offset:2px}
.erp :disabled{opacity:.55;cursor:default}
.erp button.primary,.erp button.danger{background:var(--brand);color:white;border-color:#0001;box-shadow:inset 0 1px #ffffff25,0 1px 3px #131d331c}
.erp button.primary:hover:not(:disabled){background:color-mix(in srgb,var(--brand),black 12%)}
.erp button.danger,.erp button.danger:hover:not(:disabled){background:#bd354a}
.erp svg.lucide{height:16px;width:16px;stroke-width:1.85;flex:none}
.erp h1,.erp h2,.erp h3,.erp h4,.erp p{margin:0}
.erp h1{font-size:28px;font-weight:800;letter-spacing:-.045em;line-height:1.25}
.erp h2{font-size:17px;font-weight:760;letter-spacing:-.03em}
.erp h3{font-size:14px;font-weight:720;letter-spacing:-.015em}
.erp h2 small{display:inline}.erp small,.crumb{font-size:12px;color:var(--muted);font-weight:550}
.erp strong,.erp b{font-weight:720}
.erp a,.erp .link{color:var(--link)}
.erp button:where(.iconBtn,.entry,.link,.rowName,nav button,.tabbar button,.board article button){border-color:transparent;background:transparent;box-shadow:none;padding:0}
.erp .iconBtn{height:34px;width:34px;min-height:34px;color:var(--muted);flex:none}
.erp .iconBtn svg{width:18px;height:18px}
.erp .iconBtn:hover:not(:disabled),.erp .rowName:hover:not(:disabled),.erp .link:hover:not(:disabled),.erp .entry:hover:not(:disabled),.erp nav button:hover:not(:disabled){border-color:transparent;color:var(--link)}
.erp .entry:hover:not(:disabled),.erp .link:hover:not(:disabled),.erp .rowName:hover:not(:disabled){background:transparent}
.between{justify-content:space-between;flex-wrap:wrap}
.grow{flex:1;min-width:0}
.right{text-align:right}
.right small,.rowActions{justify-content:flex-end}
.erp aside{position:sticky;top:0;background:var(--side);border-right:1px solid var(--line);height:100dvh;display:flex;flex-direction:column;padding:0 14px;overflow:auto}
.brand,.identity{gap:11px;padding:24px 8px}
.brand{padding-bottom:26px}
.brand>svg{width:36px;flex:none}
.brand strong{display:block;font-size:16px;letter-spacing:-.04em}
.brand small,.identity small{font-size:11px}
.identity{border-top:1px solid var(--line);margin-top:15px;padding-block:18px}
.erp nav{display:grid;gap:4px}
.erp nav.bottom{margin-top:auto;padding-top:24px}
.erp nav h4{text-transform:uppercase;letter-spacing:.09em;color:var(--muted);font-size:10px;font-weight:750;padding:12px 12px 6px}
.erp nav button+h4{margin-top:16px}
.erp aside nav button{padding:0 12px;gap:12px;min-height:40px;justify-content:flex-start;color:color-mix(in srgb,var(--ink) 74%,var(--muted));font-size:13.5px;font-weight:600}
.erp nav button svg{width:18px;height:18px;color:var(--muted)}
.erp nav button[aria-current],.erp nav button[aria-current] svg{background:var(--tint);color:var(--link);font-weight:750}
.erp nav button span,.tabbar small{margin-left:auto;font-size:11px;background:var(--soft);padding:2px 7px;border-radius:5px;color:var(--muted)}
.topbar{height:62px;padding:0 32px;border-bottom:1px solid var(--line);background:var(--panel);flex-wrap:nowrap}
.topbar .crumb{font-size:13px}
.erp .topbar .crumb svg{height:13px}
.erp .searchLaunch{width:215px;gap:10px;background:var(--bg);color:var(--muted);min-height:34px;padding:4px 9px;font-size:12px;font-weight:550;margin-right:10px}
.erp kbd{margin-left:auto;padding:2px 5px;background:var(--panel);border:1px solid var(--line);border-radius:4px;font:11px Manrope}
.erp main{max-width:1640px;margin:auto;padding:28px 36px 48px;display:grid;gap:20px;grid-template-columns:minmax(0,1fr)}
.headline{margin-bottom:3px;gap:16px}
.headline small{margin-top:4px;font-size:12.5px}
.quick{flex-direction:row-reverse;gap:9px}
.erp .mobileAction,.erp .scrim{display:none}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow)}
.pad{padding:21px 23px}
.split{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(340px,1fr);gap:20px}
.scores{display:grid;grid-template-columns:repeat(4,1fr);padding:21px 0}
.metric{padding:0 23px;display:grid;gap:6px;align-content:center}
.metric+.metric{border-left:1px solid var(--line)}
.metric>.inline{color:var(--muted);font-weight:630}
.metric strong{font-size:clamp(21px,1.85vw,32px);letter-spacing:-.047em;line-height:1.3}
.metric .between{flex-wrap:nowrap}
.metric small span,.legend span,.board small{display:flex;align-items:center;gap:3px;font-weight:700}
.metric small span{border-radius:5px;padding:2px 5px;background:color-mix(in srgb,currentColor 8%,transparent)}
.positive{color:var(--good)}
.negative,.erp button.negative{color:var(--bad)}
.spark{width:39%;height:25px;color:var(--link);overflow:visible}
.metric:nth-child(even) .spark{color:var(--good)}
.legend{margin-top:18px;gap:21px;font-size:12px}
.legend i,.pill:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.legend i{background:var(--brand);margin-right:4px}
.chart{position:relative;height:174px;margin:28px 14px 30px 52px;font-size:11px;color:var(--muted)}
.chart svg,.plotArea{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.tick{position:absolute;inset-inline:0;border-top:1px dashed var(--line)}
.tick span{white-space:nowrap;position:absolute;right:calc(100% + 12px);transform:translateY(-50%)}
.chart .xlabel{position:absolute;bottom:-28px;white-space:nowrap;transform:translateX(-50%);font-size:11px}
.plotArea{display:flex}
.erp .plotArea button,.erp .plotArea button:hover:not(:disabled){flex:1;padding:0;background:none;border:none;box-shadow:none;cursor:crosshair}
.cursorDot,.tip{position:absolute;pointer-events:none;transform:translate(-50%,-50%)}
.cursorDot{width:11px;height:11px;border:2px solid var(--panel);background:var(--brand);border-radius:50%;box-shadow:0 0 0 4px var(--tint)}
.tip{top:5%;border-radius:8px;background:var(--ink);color:var(--panel);padding:8px 14px;box-shadow:var(--shadow);white-space:nowrap}
.erp .picker{padding:0 9px;min-height:32px;gap:5px}
.erp .picker select,.erp .searchBox input{border:none;padding:0;min-height:30px;background:none;font-size:12px}
.focusPanel{display:flex;flex-direction:column;gap:3px}
.focusPanel h2,.feed>.between{margin-bottom:9px}
.erp button.entry{width:100%;justify-content:flex-start;gap:13px;border-radius:0;min-height:62px;padding:11px 0;font-weight:680}
.erp .entry+.entry{border-top:1px solid var(--line)}
.focusPanel .entry{flex:1}
.focusPanel .entry strong{font-size:18px}
.focusPanel .entry>svg{color:var(--muted)}
.entry small{margin-top:4px}
.entry .right{flex:none}
.tile,.avatar{display:inline-grid;place-items:center;flex:none;background:color-mix(in srgb,currentColor 9%,transparent);color:var(--link);width:35px;height:35px;border-radius:10px}
.erp .tile svg{width:18px;height:18px}
.tile.accounting,.tile.team{color:var(--good)}
.tile.inventory,.s-qualified,.s-proposal{color:light-dark(#8247ce,#c7a2ff)}
.tile.late,.s-overdue,.s-rejected,.s-lost,.s-low,.s-expense{color:var(--bad)}
.tile.purchasing,.s-partial,.s-pending,.s-doing{color:var(--amber)}
.avatar{width:29px;height:29px;font-size:11px;letter-spacing:0;font-weight:800;border-radius:50%;color:light-dark(hsl(var(--h) 49% 37%),hsl(var(--h) 70% 76%));background:color-mix(in srgb,currentColor 12%,var(--panel))}
.identity .avatar{height:35px;width:35px;font-size:13px}
.aging>div{padding:22px 0}
.aging>div+div{border-top:1px solid var(--line)}
.aging strong{font-size:16px}
.bar{display:flex;height:9px;border-radius:4px;overflow:hidden;background:var(--soft);margin:14px 0}
.bar span{background:var(--brand)}
.bar span:nth-child(2){background:#88acff}
.bar span:nth-child(3){background:#eda94b}
.bar span:nth-child(4){background:var(--bad)}
.buckets{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;font-size:12px}
.buckets small{margin-bottom:4px;font-size:11px}
.tabbar{border-bottom:1px solid var(--line);gap:23px;overflow:auto}
.erp .tabbar button{color:var(--muted);border:0;border-radius:0;padding:6px 0 12px;white-space:nowrap;border-bottom:2px solid transparent;flex:none}
.erp .tabbar button.chosen,.erp .tabbar button:hover:not(:disabled){color:var(--link);border-bottom-color:currentColor;background:none}
.tabbar small{background:var(--panel)}
.tabbar .chosen small{color:var(--link);background:var(--tint)}
.erp .notice{width:100%;padding:12px 16px;border-radius:10px;background:color-mix(in srgb,var(--amber) 7%,var(--panel));border:1px solid color-mix(in srgb,var(--amber) 22%,var(--panel));color:var(--amber);justify-content:flex-start}
.notice span{font-weight:550;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.notice svg:last-child{margin-left:auto}
.erp .bad{color:var(--bad);margin-bottom:16px}
.erp .searchBox{padding:0 10px;color:var(--muted);min-height:36px;max-width:100%}
.erp .searchBox input{color:var(--ink);width:194px;font-size:13px}
.listing{overflow:hidden}
.scrollTable{overflow-x:auto;max-width:100%}
.erp table{width:100%;white-space:nowrap;text-align:left;font:inherit}
.erp th,.erp td{border-bottom:1px solid var(--line);padding:12px 16px}
.erp th{background:color-mix(in srgb,var(--bg) 70%,var(--panel));font-weight:640;font-size:12px;color:var(--muted)}
.erp td small{display:block;font-size:11px;margin-top:3px}
.listing tr:hover td{background:var(--bg);cursor:pointer}
.erp .rowName{font-weight:700;min-height:32px}
.erp .rowActions{gap:4px}
.erp .minor{font-size:12px;min-height:31px;white-space:nowrap}
.pager{padding:10px 18px;color:var(--muted);font-size:12px}
.pager :is(button,select){padding:4px 8px;min-height:31px}
.pill{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:11.5px;color:var(--muted);border-radius:6px;background:color-mix(in srgb,currentColor 8%,transparent);padding:4px 8px}
.pill:before{height:6px;width:6px}
.pill:is(.s-active,.s-approved,.s-received,.s-won,.s-done,.s-paid,.s-available,.s-income){color:var(--good)}
.pill:is(.s-overdue,.s-rejected,.s-low,.s-lost,.s-expense){color:var(--bad)}
.pill:is(.s-sent,.s-open,.s-lead){color:var(--link)}
.pill:is(.s-qualified,.s-proposal){color:light-dark(#8247ce,#c7a2ff)}
.pill:is(.s-partial,.s-pending,.s-doing){color:var(--amber)}
.empty{text-align:center;color:var(--muted);padding:50px 12px}
.erp .empty svg{width:29px;height:29px;margin-bottom:10px}
.erp .pnl input{width:155px}
.pnl>div+div{padding:16px 0;border-bottom:1px solid var(--line)}
.pnl>div:last-child{font-size:16px;border:0;color:var(--good)}
.forecast{margin-top:12px}
.forecast label{max-width:46%}
.board{display:grid;grid-template-columns:repeat(5,minmax(175px,1fr));gap:14px;overflow:auto;padding-bottom:16px}
.board>section{background:color-mix(in srgb,var(--line),transparent 45%);border-radius:12px;padding:12px}
.board>section>strong{display:block;margin:12px 0 16px;font-size:17px;letter-spacing:-.03em}
.board .panel{margin-top:10px;padding:15px;border-radius:11px;cursor:grab}
.erp .board article button{font-size:14px;min-height:24px;justify-content:flex-start}
.board h3{margin:14px 0}
.board .between h3{margin:0}
.board select{margin-top:12px;min-height:28px;padding:4px 6px;font-size:11px}
.erp .stack,.erp label:not(.inline,.searchBox){display:flex;flex-direction:column;gap:16px}
.erp .stack{align-items:stretch}
.erp .stack .primary{align-self:flex-start}
.erp label:not(.inline,.searchBox){font-size:12px;color:var(--muted);gap:6px;font-weight:640}
.erp label :is(input,select),.erp form>input,.erp .sheet>input{width:100%;font-size:13px;font-weight:540;color:var(--ink)}
.erp .sheet>input,.erp input[type=color]{margin-bottom:8px}
.switchRow,.connector,.related{padding:12px 0;border-bottom:1px solid var(--line)}
.erp [role=switch]{width:37px;min-height:22px;padding:3px;background:var(--muted);border:0;border-radius:20px;justify-content:flex-start}
.erp [role=switch] i{border-radius:50%;background:white;width:16px;height:16px}
.erp [role=switch][aria-checked=true]{background:var(--brand);justify-content:flex-end}
.erp pre{display:block;max-height:320px;overflow:auto;white-space:pre-wrap;font-size:12px}
.erp dialog{padding:0;border:1px solid var(--line);border-radius:16px;width:min(620px,94vw);margin:auto;background:var(--panel);color:var(--ink);box-shadow:0 18px 90px #10172a30;max-height:91dvh}
.erp dialog::backdrop,.erp .scrim{background:#0b12285c;backdrop-filter:blur(3px)}
body:has(.erp dialog[open]){overflow:hidden}
.sheet{padding:24px}
.sheet header{margin-bottom:22px}
.sheet h2{font-size:19px}
.sheet form>h2{margin:12px 0}
.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.sectionTitle{margin:24px 0 14px}
.lineItem{background:var(--bg);padding:14px;border:1px solid var(--line);border-radius:10px;margin-bottom:10px}
.lineItem .between{margin-top:9px;font-weight:700}
.summary{margin:18px 0 12px auto;width:min(100%,290px)}
.summary>div{padding:5px 0}
.summary>div:nth-child(3){border-top:1px solid var(--line);font-size:15px;margin-top:6px;padding-top:12px}
.erp footer{margin-top:22px;border-top:1px solid var(--line);padding-top:18px;justify-content:flex-end;flex-wrap:wrap}
.related button{margin-top:10px}
.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);padding:10px 16px;border-radius:10px;background:var(--ink);color:var(--panel);display:flex;align-items:center;gap:8px;box-shadow:var(--shadow);pointer-events:none}
.progressLine{position:fixed;top:0;left:0;right:0;height:3px;background:var(--brand);z-index:20}
.erp[aria-busy=true] button{pointer-events:none}
@media(min-width:1001px){.erp.collapsed{grid-template-columns:minmax(0,1fr)}.erp.collapsed aside{display:none}}
@media(max-width:1200px){
 .erp main{padding:22px;gap:16px}.split{gap:16px;grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr)}.metric,.pad{padding-inline:16px}
 .erp .quick button{font-size:12px;padding-inline:8px}
 .erp .topbar{padding:0 20px}
}
@media(max-width:1000px){
 .erp{grid-template-columns:minmax(0,1fr)}
 .erp aside{display:none;position:fixed;inset:0 auto 0 0;width:min(84vw,265px);z-index:10}
 .erp.menuOpen aside{display:flex}.erp .scrim{display:block;position:fixed;inset:0;z-index:9;border:none;border-radius:0}
 .erp nav button{min-height:44px}.erp .searchLaunch{width:142px}.erp .crumb{display:none}
 .erp .quick{display:none}.erp .mobileAction{display:flex}
 .scores{grid-template-columns:repeat(2,1fr);padding:0}.metric{padding:18px}.metric:nth-child(3){border-left:0}.metric:nth-child(n+3){border-top:1px solid var(--line)}
 .erp .entry{gap:9px}.legend{gap:10px}
}
@media(max-width:760px){
 .split{grid-template-columns:minmax(0,1fr);gap:14px}.erp main{padding:18px 14px 32px;gap:14px}
 .erp .topbar{padding:0 10px;height:56px;gap:2px}.erp .topbar .inline{gap:1px}.erp .topbar b{font-size:12px}
 .erp .searchLaunch{margin:0;padding:0;width:36px;background:none;border:none;box-shadow:none}.erp .searchLaunch span,.erp kbd{display:none}
 .erp button,.erp input,.erp select{min-height:40px}.erp .plotArea button{min-height:0}.erp .iconBtn{min-height:40px;width:36px}
 .erp .headline{gap:12px}.erp .headline h1{font-size:23px}.headline small{font-size:11px}
 .metric{padding:14px;gap:4px}.metric>.inline{font-size:12px;gap:5px}.metric strong{font-size:21px}.metric small{font-size:11px}
 .metric .spark{height:21px}.pad{padding:17px 16px}.erp h2{font-size:16px}.erp .legend{gap:9px;font-size:11px}
 .chart{height:145px;margin:24px 14px 28px 38px}.chart .xlabel{font-size:10px}.chart{margin-left:43px}.tick span{font-size:10px}
 .tabbar{gap:18px}.headerButtons,.tools .inline{flex-wrap:wrap}.erp .tools>.inline{width:100%}.erp .tools .searchBox{flex:1;min-width:115px}.erp .tools select{max-width:45%}
 .erp th,.erp td{padding:10px 12px}.erp .rowName{min-height:40px}.listing td:first-child{position:sticky;left:0;background:var(--panel);box-shadow:1px 0 var(--line);max-width:150px;white-space:normal}
 .listing .rowName{text-align:left;justify-content:flex-start}
 .erp .fields{gap:12px}.erp label :is(input,select){font-size:14px;padding:8px}
 .erp .sheet{padding:16px}.erp dialog{width:100%;max-width:100%;max-height:94dvh;margin:auto auto 0;border-radius:16px 16px 0 0}
 .erp .sheet header{margin-bottom:14px}.erp .sheet h2{font-size:17px}
 .erp .sheet .summary{width:100%}
 .erp .lineItem .fields label:nth-last-child(n+3){grid-column:1/-1}
 .board{grid-template-columns:repeat(5,235px);scroll-snap-type:x proximity}.board section{scroll-snap-align:start}
}
@media(max-width:420px){.erp .sheet .fields:not(.lineItem .fields){grid-template-columns:1fr}.erp .metric strong{font-size:19px}.erp .headerButtons button{padding:6px 9px;font-size:12px}.erp .legend{flex-wrap:wrap}}
@media print{
 body:has(.erp dialog[open]){overflow:visible}
 .erp aside,.erp .mainArea,.erp .sheet>:not(.document),.erp .toast{display:none}
 .erp,.erp dialog[open]{display:block;position:static;overflow:visible;max-height:none;width:100%;height:auto;background:white;color:black;box-shadow:none;border:0;--panel:white;--muted:#434858;--bg:white}
 .erp dialog::backdrop{background:none}.erp .scrollTable{overflow:visible}.erp table{white-space:normal}
}
`;
