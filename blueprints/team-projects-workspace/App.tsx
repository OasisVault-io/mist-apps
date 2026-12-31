import {
  Archive,
  ArrowDownUp,
  ArrowRightLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDashed,
  CircleDot,
  CircleUserRound,
  Columns3,
  Download,
  Ellipsis,
  Eye,
  FileText,
  Flag,
  FolderKanban,
  Globe2,
  History,
  Link2,
  List,
  ListChecks,
  MessageCircle,
  MessagesSquare,
  Moon,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";

/**
 * COMPANY_CONFIG — edit this block to customize the workspace. Use unique
 * Mist display names, a hex color and at least one view and column.
 * The last default column counts completed cards.
 * New defaults apply to new projects only. Search hooks are opt-in, viewer-scoped
 * reads. Never put tokens in this file. See AGENT_CUSTOMIZATION.md.
 */
const COMPANY_CONFIG = {
  workspace: "Forma Studio",
  accent: "#186554",
  locale: "auto" as "en" | "es" | "auto",
  roster: ["Maya Chen", "Leo Park", "Nina Patel", "Sam Rivera", "Olivia James", "Alex Morgan"],
  columns: ["Backlog", "To Do", "In Progress", "In Review", "Done"],
  views: { board: true, list: true, calendar: true, messages: true, checkins: true, docs: true },
  demoOnFirstOpen: true,
  connectors: {
    slack: {
      enabled: false,
      label: "Slack",
      action: "search",
      params: (query: string) => ({ query }),
    },
    asana: {
      enabled: false,
      label: "Asana",
      action: "my_tasks",
      params: () => ({ workspace: "WORKSPACE_ID", opt_fields: "name,permalink_url" }),
    },
    notion: {
      enabled: false,
      label: "Notion",
      action: "search",
      params: (query: string) => ({ query }),
    },
    google_drive: {
      enabled: false,
      label: "Google Drive",
      action: "search_files",
      params: (query: string) => ({ query }),
    },
    sharepoint: {
      enabled: false,
      label: "SharePoint",
      action: "search_documents",
      params: (query: string) => ({ query }),
    },
    // Reserved adapter. GitHub isn't on this worker's API allowlist.
    github: {
      enabled: false,
      label: "GitHub",
      action: "search",
      params: (query: string) => ({ query }),
    },
  },
};

const cfg = COMPANY_CONFIG;
const views = Object.keys(cfg.views).filter((v) => cfg.views[v as View]) as View[];
type View = keyof typeof cfg.views;
type Theme = "dark" | "light";
type Lang = "en" | "es";
type Translate = (en: string, es: string) => string;
type Prefs = {
  view: View;
  theme: Theme;
  locale: Lang;
  mine: boolean;
  person: string;
  project: string;
};
const priorities = ["High", "Medium", "Low"] as const;
const statuses = ["On Track", "At Risk", "Paused", "Completed"] as const;
type Priority = (typeof priorities)[number];
type Status = (typeof statuses)[number];
type Project = {
  key: string;
  title: string;
  icon: string;
  color: string;
  lead: string;
  status: Status;
  archived: boolean;
  demo: boolean;
};
type Child = { key: string; project: string };
type Lane = Child & { title: string; position: number; done: boolean };
type Task = Child & {
  column: string;
  title: string;
  description: string;
  assignees: string[];
  priority: Priority;
  tags: string[];
  due: string;
  milestone: boolean;
  steps: { title: string; done: boolean }[];
  cover: string;
};
type Authored = Child & { author: string; time: string };
type Note = Authored & { target: string; parent: string; body: string; activity: boolean };
type Post = Authored & { title: string; body: string; pinned: boolean };
type Checkin = Authored & { finished: string; next: string; blockers: string };
type Doc = Child & {
  card: string;
  title: string;
  url: string;
  pinned: boolean;
  documentId: string;
};
type Fields = {
  projects: Project;
  columns: Lane;
  cards: Task;
  comments: Note;
  posts: Post;
  checkins: Checkin;
  links: Doc;
};
type Table = keyof Fields;
type Meta = { id: string; version: number };
type Row<K extends Table> = Fields[K] & Meta;
type Data = { [K in Table]: Row<K>[] };
type Snapshot = { [K in Table]: Fields[K][] };
const tables: Table[] = ["projects", "columns", "cards", "posts", "comments", "checkins", "links"];
function empty(): Data {
  return { projects: [], columns: [], cards: [], comments: [], posts: [], checkins: [], links: [] };
}
type Stored<K extends Table> = Meta & { data: Fields[K] };
type Mist = {
  context: { userDisplayName: string; locale: string };
  theme: {
    get(): Theme;
    set(theme: Theme): void;
    subscribe(fn: (theme: Theme) => void): () => void;
  };
  storage: {
    get(key: string, options?: { shared: boolean }): Promise<{ value?: unknown }>;
    set(key: string, value: unknown, options?: { shared: boolean }): Promise<unknown>;
  };
  db: {
    list<K extends Table>(
      table: K,
      opts: { limit: number; offset: number; orderBy: string; desc: boolean },
    ): Promise<{ records: Stored<K>[]; hasMore: boolean }>;
    insert<K extends Table>(table: K, data: Fields[K]): Promise<{ record: Stored<K> }>;
    bulkInsert<K extends Table>(table: K, rows: Fields[K][]): Promise<{ records: Stored<K>[] }>;
    update<K extends Table>(
      table: K,
      id: string,
      patch: Partial<Fields[K]>,
      opts: { expectedVersion: number },
    ): Promise<{ record: Stored<K> }>;
    get(table: Table, id: string): Promise<{ record: Meta | null }>;
    delete(table: Table, id: string): Promise<{ deleted: boolean }>;
  };
  kb: {
    search(query: string): Promise<{
      sources: { title: string; document_id: string; source_url: string | null; text: string }[];
      error?: string;
    }>;
  };
  connectors: { query(name: string, action: string, params: object): Promise<unknown> };
};
declare global {
  interface Window {
    mist: Mist;
  }
}
const mist = window.mist;
const db = mist.db;
let sequence = 0;
// Time-sortable logical keys keep pages stable even for batched rows with identical createdAt.
const uid = () =>
  Date.now() + "-" + String(sequence++).padStart(8, "0") + "-" + crypto.randomUUID();
const pad = (n: number) => String(n).padStart(2, "0");
const day = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dueDate = (d: string) => new Date(d + "T12:00:00");
const unique = (a: string[]) => Array.from(new Set(a.filter(Boolean)));
function safeUrl(u: string) {
  try {
    const url = new URL(u);
    return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}
function unpack<K extends Table>({ data, id, version }: Stored<K>): Row<K> {
  return { ...data, id, version };
}
async function readAll() {
  const next = empty();
  await Promise.all(
    tables.map(async (table) => {
      const rows = next[table] as Row<Table>[];
      for (;;) {
        const page = await db.list(table, {
          limit: 500,
          offset: rows.length,
          orderBy: "key",
          desc: false,
        });
        rows.push(...page.records.map(unpack));
        if (!page.hasMore || !page.records.length) break;
      }
    }),
  );
  return next;
}
async function bulk<K extends Table>(table: K, rows: Fields[K][]) {
  // Respect both the SDK row count and request body size for long briefs.
  let batch: Fields[K][] = [];
  let bytes = 0;
  for (const row of rows) {
    const size = new TextEncoder().encode(JSON.stringify(row)).length + 1;
    if (batch.length === 500 || bytes + size > 1_000_000) {
      await db.bulkInsert(table, batch);
      batch = [];
      bytes = 0;
    }
    batch.push(row);
    bytes += size;
  }
  if (batch.length) await db.bulkInsert(table, batch);
}
async function append(snapshot: Snapshot) {
  for (const table of tables) await bulk(table, snapshot[table]);
}
function newLanes(project: string) {
  return cfg.columns.map((title, position) => ({
    key: uid(),
    project,
    title,
    position,
    done: position === cfg.columns.length - 1,
  }));
}
function blankTask(project: string, column: string): Task {
  return {
    project,
    column,
    key: uid(),
    title: "",
    description: "",
    tags: [],
    assignees: [],
    priority: "Medium",
    due: "",
    steps: [],
    milestone: false,
    cover: "",
  };
}
const artwork = ["summit", "bloom", "waves"];
function samples(): Snapshot {
  const data: Snapshot = empty();
  const now = new Date();
  const when = (days: number) => day(plus(now, days));
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60000).toISOString();
  const person = (n: number) => cfg.roster[n % cfg.roster.length];
  const project = uid();
  data.projects = [
    {
      key: project,
      title: "Website redesign",
      icon: "✳",
      color: cfg.accent,
      lead: person(0),
      status: "On Track",
      archived: false,
      demo: true,
    },
    {
      key: uid(),
      title: "Product launch",
      icon: "↗",
      color: "#c85d36",
      lead: person(2),
      status: "At Risk",
      archived: false,
      demo: true,
    },
    {
      key: uid(),
      title: "Design system",
      icon: "◈",
      color: "#7958ba",
      lead: person(1),
      status: "Paused",
      archived: false,
      demo: true,
    },
  ];
  data.columns = data.projects.flatMap((p) => newLanes(p.key));
  function add(
    lane: number,
    title: string,
    tag: string,
    priority: Priority,
    people: number[],
    days: number,
    cover = "",
    steps: string[] = [],
    checked = 0,
    milestone = false,
  ) {
    const column = data.columns[Math.min(lane, cfg.columns.length - 1)].key;
    const task = {
      ...blankTask(project, column),
      title,
      tags: [tag],
      priority,
      assignees: people.map(person),
      due: when(days),
      cover,
      steps: steps.map((text, i) => ({ title: text, done: i < checked })),
      milestone,
      description:
        "Coordinate with the design and engineering leads. Share the final handoff in the project message board.",
    };
    data.cards.push(task);
    return task;
  }
  const research = add(
    0,
    "Interview returning customers",
    "Research",
    "Medium",
    [2],
    8,
    "",
    ["Select participants", "Write interview guide", "Book calls", "Synthesize notes"],
    1,
  );
  add(0, "Explore illustration styles", "Design", "Low", [0, 4], 12, "bloom");
  add(0, "Audit accessibility across key pages", "Engineering", "High", [3], 10);
  const copy = add(
    1,
    "Rewrite the pricing page",
    "Content",
    "High",
    [4, 2],
    -1,
    "",
    ["Review plan names", "Draft comparison", "Legal review"],
    1,
  );
  add(1, "Map redirects for legacy URLs", "Engineering", "Medium", [1], 4);
  add(1, "Prepare launch newsletter", "Marketing", "Low", [4], 11);
  const hero = add(
    2,
    "Design homepage hero",
    "Design",
    "High",
    [0, 1],
    2,
    "summit",
    [
      "Gather references",
      "Sketch three directions",
      "Choose a color palette",
      "Build responsive layouts",
      "Review with the team",
    ],
    3,
  );
  hero.description =
    "Create a **bold, welcoming first impression** with the new landscape artwork. Keep the headline legible on small screens and leave room for a single call to action.";
  const prototype = add(
    2,
    "Build interactive navigation",
    "Engineering",
    "Medium",
    [3],
    3,
    "",
    ["Desktop menu", "Keyboard support", "Mobile navigation", "Test on devices"],
    2,
  );
  add(2, "Define analytics events", "Research", "Low", [2], 6);
  const review = add(
    3,
    "Review mobile wireframes",
    "Design",
    "High",
    [1, 0],
    1,
    "",
    ["Home", "Work", "Contact"],
    3,
    true,
  );
  add(3, "Finalize the brand guidelines", "Brand", "Medium", [0], 5, "waves");
  add(3, "Proofread case studies", "Content", "Medium", [4], 5);
  const done = add(
    4,
    "Approve site architecture",
    "Research",
    "High",
    [2, 0],
    -3,
    "",
    ["Inventory", "Sitemap", "Sign-off"],
    3,
    true,
  );
  add(4, "Set up staging environment", "Engineering", "Medium", [3], -2);
  add(4, "Write the creative brief", "Content", "Low", [4], -5);
  add(4, "Confirm launch budget", "Marketing", "High", [5], -7);
  data.cards.push({
    ...blankTask(data.projects[1].key, data.columns[cfg.columns.length].key),
    title: "Plan launch day",
    milestone: true,
    due: when(9),
    assignees: [person(2)],
  });
  const announcement = {
    key: uid(),
    project,
    title: "The new visual direction is approved",
    body: "We’re going with the alpine concept. Keep the homepage quiet, give the artwork room, and use the new forest green for primary actions. Please share mobile layouts by Thursday.",
    author: person(0),
    time: ago(85),
    pinned: true,
  };
  data.posts.push(announcement, {
    ...announcement,
    key: uid(),
    title: "Decision · Launch in two stages",
    body: "We’ll invite the research group first. After a week of feedback, we’ll open the redesigned site to everyone.",
    author: person(2),
    time: ago(330),
    pinned: false,
  });
  function note(target: string, author: number, body: string, minutes: number, parent = "") {
    const key = uid();
    data.comments.push({
      key,
      project,
      target,
      author: person(author),
      time: ago(minutes),
      body,
      parent,
      activity: false,
    });
    return key;
  }
  note(
    hero.key,
    0,
    "Good call. I’ll test both sizes.",
    28,
    note(hero.key, 1, "Can we keep the sun in frame on mobile?", 48),
  );
  note(hero.key, 2, "The new headline is ready for review.", 12);
  note(
    announcement.key,
    0,
    "Yes, please include a reduced-motion version.",
    31,
    note(announcement.key, 3, "Should I prototype the transition too?", 52),
  );
  note(announcement.key, 1, "I’ve added the artwork to the design library.", 9);
  note(research.key, 4, "I have two more volunteers.", 60);
  note(copy.key, 0, "The latest plan names are in the brief.", 225);
  note(prototype.key, 1, "Ready for keyboard testing.", 18);
  note(review.key, 0, "The contact page looks great.", 36);
  note(done.key, 2, "Approved in our planning session.", 200);
  data.checkins.push({
    key: uid(),
    project,
    author: person(3),
    time: ago(18),
    finished: "Shipped the staging environment",
    next: "Prototype the mobile menu",
    blockers: "Waiting for final icons",
  });
  data.links.push({
    project,
    key: uid(),
    card: "",
    title: "Web accessibility guidelines",
    url: "https://www.w3.org/WAI/WCAG22/quickref/",
    documentId: "",
    pinned: true,
  });
  return data;
}

// Backups contain logical keys only. Validate the entire graph before inserting
// copies with fresh keys. Never clear existing team rows to perform an import.
function download(data: Data) {
  const snapshot = Object.fromEntries(
    tables.map((table) => [
      table,
      data[table].map(({ id: _id, version: _version, ...item }) => item),
    ]),
  );
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ format: 1, ...snapshot }, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "projects-" + day(new Date()) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function imported(text: string, t: Translate): Snapshot {
  function valid(test: unknown): asserts test {
    if (!test) throw Error(t("Invalid workspace backup", "Archivo de proyectos no válido"));
  }
  const raw = JSON.parse(text);
  valid(raw?.format === 1);
  const data = raw as Snapshot;
  const keys = new Map<string, string>();
  const fields: Record<Table, string[]> = {
    projects: ["title", "icon", "color", "lead", "status"],
    columns: ["title"],
    cards: ["column", "title", "description", "priority", "due", "cover"],
    comments: ["author", "time", "target", "parent", "body"],
    posts: ["author", "time", "title", "body"],
    checkins: ["author", "time", "finished", "next", "blockers"],
    links: ["card", "title", "url", "documentId"],
  };
  const extras: Record<Table, string[]> = {
    projects: ["archived", "demo"],
    columns: ["done", "position"],
    cards: ["steps", "tags", "assignees", "milestone"],
    comments: ["activity"],
    posts: ["pinned"],
    checkins: [],
    links: ["pinned"],
  };
  for (const table of tables) {
    valid(Array.isArray(raw[table]));
    const allowed = new Set(["key", ...fields[table], ...extras[table]]);
    if (table !== "projects") allowed.add("project");
    for (const item of raw[table]) {
      valid(item && typeof item.key === "string" && item.key && !keys.has(item.key));
      valid(Object.keys(item).every((k) => allowed.has(k)));
      valid(fields[table].every((field) => typeof item[field] === "string"));
      if ("time" in item) valid(Number.isFinite(Date.parse(item.time)));
      if ("title" in item) valid(typeof item.title === "string" && item.title.trim());
      keys.set(item.key, uid());
    }
  }
  const projects = new Set(data.projects.map((p) => p.key));
  const lanes = new Map(data.columns.map((c) => [c.key, c.project]));
  const cards = new Map(data.cards.map((c) => [c.key, c.project]));
  const targets = new Map([...cards, ...data.posts.map((p) => [p.key, p.project] as const)]);
  const comments = new Map(data.comments.map((n) => [n.key, n]));
  for (const p of data.projects) {
    valid(
      statuses.includes(p.status) &&
        /^#[0-9a-f]{6}$/i.test(p.color) &&
        typeof p.archived === "boolean",
    );
    valid(data.columns.some((c) => c.project === p.key && c.done));
    p.demo = false;
  }
  for (const c of data.columns)
    valid(Number.isSafeInteger(c.position) && c.position >= 0 && typeof c.done === "boolean");
  for (const c of data.cards) {
    valid(
      lanes.get(c.column) === c.project &&
        priorities.includes(c.priority) &&
        typeof c.milestone === "boolean",
    );
    valid(!c.cover || artwork.includes(c.cover));
    valid(!c.due || (/^\d{4}-\d\d-\d\d$/.test(c.due) && day(dueDate(c.due)) === c.due));
    valid(
      [c.tags, c.assignees].every(
        (a) =>
          Array.isArray(a) &&
          a.every((s) => typeof s === "string") &&
          unique(a).length === a.length,
      ),
    );
    valid(
      Array.isArray(c.steps) &&
        c.steps.every((s) => s && typeof s.title === "string" && typeof s.done === "boolean"),
    );
  }
  for (const p of data.posts) valid(typeof p.pinned === "boolean");
  for (const c of data.comments) {
    valid(targets.get(c.target) === c.project && typeof c.activity === "boolean");
    // A teammate's clock may place a reply before its parent in an export.
    const seen = new Set([c.key]);
    let ancestor = c.parent;
    while (ancestor) {
      const next = comments.get(ancestor);
      valid(next && next.target === c.target && !next.activity && !seen.has(ancestor));
      seen.add(ancestor);
      ancestor = next.parent;
    }
  }
  for (const l of data.links) {
    valid((!l.card || cards.get(l.card) === l.project) && typeof l.pinned === "boolean");
    valid(l.url ? safeUrl(l.url) : l.documentId);
  }
  for (const table of tables)
    for (const item of raw[table]) {
      if (table !== "projects") valid(projects.has(item.project));
      for (const k of ["key", "project", "column", "target", "parent", "card"])
        if (item[k]) item[k] = keys.get(item[k]);
      valid(new TextEncoder().encode(JSON.stringify(item)).length <= 65536);
    }
  return data;
}

async function seed() {
  // A shared marker keeps an intentionally empty workspace empty on reload.
  await mist.storage.set("started", true, { shared: true });
  await append(samples());
}
const prefKey = "team-projects-v1";
type Panel =
  | ""
  | "projects"
  | "create"
  | "edit"
  | "settings"
  | "lane"
  | "filters"
  | "new"
  | "detail"
  | "editCard"
  | "people";
// Shared data flows through versioned writes. Only viewer preferences use the
// private key-value store. Refresh explicitly to pick up other viewers’ edits.
function useWorkspace() {
  const signed = mist.context.userDisplayName?.trim();
  const [data, setData] = useState(empty);
  const [prefs, setPrefs] = useState<Prefs>({
    view: views[0],
    theme: mist.theme.get(),
    locale:
      cfg.locale === "auto" ? (mist.context.locale.startsWith("es") ? "es" : "en") : cfg.locale,
    mine: false,
    person: cfg.roster[0],
    project: "",
  });
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState("");
  const [panel, setPanel] = useState<Panel>("");
  const [taskKey, setTaskKey] = useState("");
  const [laneKey, setLaneKey] = useState("");
  const [mobile, setMobile] = useState("");
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("");
  const [member, setMember] = useState("");
  const [priority, setPriority] = useState("");
  const [quick, setQuick] = useState("");
  const lock = useRef(false);
  const pending = useRef(Promise.resolve());
  const t: Translate = (en, es) => (prefs.locale === "es" ? es : en);
  const user = signed || prefs.person;
  const people = unique([
    ...cfg.roster,
    user,
    ...data.cards.flatMap((c) => c.assignees),
    ...data.projects.map((p) => p.lead),
  ]);
  const active = data.projects.filter((p) => !p.archived);
  const project = active.find((p) => p.key === prefs.project) ?? active[0];
  const lanes = data.columns
    .filter((c) => c.project === project?.key)
    .sort((a, b) => a.position - b.position);
  const done = (c: Task) => !!lanes.find((l) => l.key === c.column)?.done;
  const cards = data.cards.filter((c) => c.project === project?.key);
  const task = cards.find((c) => c.key === taskKey);
  const filters = [tag, member, priority].filter(Boolean).length;
  const shown = cards.filter(
    (c) =>
      (!prefs.mine || c.assignees.includes(user)) &&
      (!tag || c.tags.includes(tag)) &&
      (!member || c.assignees.includes(member)) &&
      (!priority || priority === c.priority) &&
      [c.title, c.description, ...c.assignees, ...c.tags]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  function resetFilters() {
    setSearch("");
    setTag("");
    setMember("");
    setPriority("");
  }
  function prefer(next: Partial<Prefs>) {
    setPrefs((p) => ({ ...p, ...next }));
  }
  function choose(key: string) {
    prefer({ project: key, view: views[0] });
    resetFilters();
    setQuick("");
    setMobile("");
    setPanel("");
  }
  function detail(key: string) {
    setTaskKey(key);
    setPanel("detail");
  }
  function refreshTime() {
    const now = new Date();
    setUpdated(pad(now.getHours()) + ":" + pad(now.getMinutes()));
  }
  async function refresh() {
    setData(await readAll());
    refreshTime();
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) {
      setError(
        t(
          "A change is saving. Try again in a moment.",
          "Se está guardando un cambio. Inténtalo de nuevo.",
        ),
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
      refreshTime();
    } catch (e) {
      setError(
        String(e instanceof Error ? e.message : e) +
          " · " +
          t("Refresh before retrying.", "Actualiza antes de reintentar."),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function init() {
    const saved = (await mist.storage.get(prefKey))?.value as Partial<Prefs> | undefined;
    if (saved) {
      prefer({ ...saved, view: views.find((v) => v === saved.view) ?? views[0] });
      if (saved.theme) mist.theme.set(saved.theme);
    }
    let initial = await readAll();
    if (
      cfg.demoOnFirstOpen &&
      !tables.some((k) => initial[k].length) &&
      !(await mist.storage.get("started", { shared: true }))?.value
    ) {
      await seed();
      initial = await readAll();
    }
    setData(initial);
    setReady(true);
  }
  useEffect(() => {
    void run(init);
    return mist.theme.subscribe((theme) => prefer({ theme }));
  }, []);
  useEffect(() => {
    if (ready)
      pending.current = pending.current
        .then(async () => {
          await mist.storage.set(prefKey, prefs);
        })
        .catch((e) => setError(String(e)));
  }, [prefs, ready]);
  async function insert<K extends Table>(table: K, fields: Fields[K]) {
    const row = unpack((await db.insert(table, fields)).record);
    setData((d) => ({ ...d, [table]: [...d[table], row] }));
    return row;
  }
  async function patch<K extends Table>(table: K, old: Row<K>, changes: Partial<Fields[K]>) {
    const row = unpack(
      (await db.update(table, old.id, changes, { expectedVersion: old.version })).record,
    );
    setData((d) => ({ ...d, [table]: d[table].map((r) => (r.id === row.id ? row : r)) }));
  }
  async function remove(table: Table, old: Meta) {
    // The delete endpoint has no expectedVersion. Check immediately beforehand.
    const { record } = await db.get(table, old.id);
    if (record?.version !== old.version) throw Error(t("Record changed", "El registro cambió"));
    if (!(await db.delete(table, old.id)).deleted)
      throw Error(t("Delete failed", "No se pudo eliminar"));
    setData((d) => ({ ...d, [table]: d[table].filter((r) => r.id !== old.id) }));
  }
  // Compare the entire affected set before a cascade, including new children
  // created since this viewer loaded the workspace. The SDK has no transaction
  // spanning tables. Delete dependents first and reconcile even on partial failure.
  async function cascade(inScope: (row: Row<Table>) => boolean) {
    const current = await readAll();
    const planned = tables.flatMap((table) =>
      data[table].filter(inScope).map((row) => ({ table, row })),
    );
    const latest = new Map(
      tables.flatMap((table) =>
        current[table].filter(inScope).map((r) => [r.id, r.version] as const),
      ),
    );
    if (
      planned.length !== latest.size ||
      planned.some(({ row }) => latest.get(row.id) !== row.version)
    ) {
      throw Error(t("Team data changed", "Los datos del equipo cambiaron"));
    }
    try {
      for (const { table, row } of planned.reverse()) {
        if (!(await db.delete(table, row.id)).deleted)
          throw Error(t("Delete failed", "No se pudo eliminar"));
      }
    } finally {
      await refresh();
    }
  }
  async function eraseProjects(selected: Project[]) {
    const keys = new Set(selected.map((p) => p.key));
    await cascade((row) => keys.has("project" in row ? row.project : row.key));
  }
  async function eraseItem(item: Task | Post) {
    await cascade(
      (row) =>
        row.key === item.key ||
        ("target" in row && row.target === item.key) ||
        ("card" in row && row.card === item.key),
    );
  }
  function authored() {
    return { project: project.key, key: uid(), time: new Date().toISOString(), author: user };
  }
  async function log(card: Task, body: string) {
    await insert("comments", {
      ...authored(),
      project: card.project,
      target: card.key,
      body,
      parent: "",
      activity: true,
    });
  }
  async function change(card: Row<"cards">, changes: Partial<Task>, activity: string) {
    await patch("cards", card, changes);
    await log(card, activity);
  }
  function move(card: Row<"cards">, to: string) {
    const lane = lanes.find((l) => l.key === to);
    if (lane && card.column !== to)
      void run(async () => {
        await change(card, { column: to }, t("Moved to ", "Movida a ") + laneName(lane, t));
        setMobile(to);
      });
  }
  const mobileLane = lanes.find((l) => l.key === mobile) ?? lanes[0];
  return {
    data,
    ready,
    init,
    error,
    setError,
    busy,
    run,
    refresh,
    updated,
    insert,
    patch,
    remove,
    cascade,
    eraseProjects,
    eraseItem,
    log,
    change,
    move,
    authored,
    prefs,
    prefer,
    user,
    signed,
    people,
    project,
    choose,
    lanes,
    cards,
    shown,
    task,
    done,
    t,
    filters,
    resetFilters,
    search,
    setSearch,
    tag,
    setTag,
    member,
    setMember,
    priority,
    setPriority,
    quick,
    setQuick,
    panel,
    setPanel,
    detail,
    laneKey,
    setLaneKey,
    mobileLane,
    setMobile,
  };
}
const Context = createContext<ReturnType<typeof useWorkspace> | null>(null);
const useTeam = () => useContext(Context)!;
function laneName(lane: Lane, t: Translate) {
  const names: Record<string, string> = {
    Backlog: "Pendientes",
    "To Do": "Por hacer",
    "In Progress": "En curso",
    "In Review": "En revisión",
    Done: "Hecho",
  };
  return t(lane.title, Object.hasOwn(names, lane.title) ? names[lane.title] : lane.title);
}
const priorityName = (p: Priority, t: Translate) =>
  t(p, { High: "Alta", Medium: "Media", Low: "Baja" }[p]);
const statusName = (s: Status, t: Translate) =>
  t(
    s,
    { "On Track": "En curso", "At Risk": "En riesgo", Paused: "En pausa", Completed: "Finalizado" }[
      s
    ],
  );
function submit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const values = new FormData(e.currentTarget);
  return (key: string) => String(values.get(key) ?? "").trim();
}

export default function App() {
  const state = useWorkspace();
  const { ready, project, t, run, init, busy, error, setError, panel, setPanel, prefs } = state;
  return (
    <Context.Provider value={state}>
      <div
        className="workspace"
        lang={prefs.locale}
        style={{ "--brand": cfg.accent } as CSSProperties}
      >
        <style>{css}</style>
        {ready ? (
          <>
            <Header />
            {project ? (
              <main>
                <ProjectBar />
                <WorkspaceView key={project.key} />
              </main>
            ) : (
              <div className="blank">
                <FolderKanban size={36} />
                <h2>{t("Start a project", "Crea un proyecto")}</h2>
                <button className="primary" onClick={() => setPanel("create")}>
                  <Plus />
                  {t("New project", "Nuevo proyecto")}
                </button>
              </div>
            )}
            {panel && <Panels />}
          </>
        ) : (
          <div className="blank">
            {busy ? (
              t("Loading projects…", "Cargando proyectos…")
            ) : (
              <button onClick={() => run(init)}>{t("Retry", "Reintentar")}</button>
            )}
          </div>
        )}
        {error && !panel && (
          <div role="alert" className="warning">
            {error}
            <button onClick={() => setError("")}>
              <X />
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}

// Self-contained art stays inside the worker’s image policy.
function Portrait({ name }: { name: string }) {
  const i = cfg.roster.indexOf(name);
  const colors = [
    ["#f5c89e", "#e2a87c", "#33242a", "#faf7e5"],
    ["#b9d5d9", "#e8b18a", "#24222a", "#38657b"],
    ["#ead7f1", "#b66b48", "#402a29", "#734672"],
    ["#b4dbbf", "#90563d", "#1c2625", "#e6bd68"],
    ["#ffd3bb", "#f2ba94", "#b75e3b", "#365058"],
    ["#ccd6f6", "#d5916e", "#4e332d", "#965843"],
  ][i];
  if (!colors)
    return (
      <span className="avatar" title={name}>
        {name
          .split(" ")
          .map((s) => s[0])
          .join("")
          .slice(0, 2)}
      </span>
    );
  const [bg, skin, hair, shirt] = colors;
  return (
    <span className="avatar" title={name}>
      <svg viewBox="0 0 40 40" aria-label={name} role="img">
        <path fill={bg} d="M0 0h40v40H0z" />
        <g transform={i === 1 || i === 4 ? "translate(40 0) scale(-1 1)" : undefined}>
          {i % 2 === 0 ? (
            <path fill={hair} d="M5 37Q9 27 8 17C6 0 32 -2 32 16Q32 26 37 37Z" />
          ) : (
            <rect x="10" y="5" width="21" height="18" rx="8" fill={hair} />
          )}
          <path d="M1 43Q3 30 19 29Q36 30 39 43" fill={shirt} />
          <path d="M15 24V31Q20 37 25 31V23" fill={skin} />
          <rect x="12" y="8" width="17" height="20" rx="8" fill={skin} />
          <circle cx="12" cy="19" r="2.5" fill={skin} />
          <path
            fill={hair}
            d={
              i === 2 || i === 3
                ? "M9 18Q5 13 9 9Q8 4 13 5Q16 0 21 4Q26 1 28 6Q35 7 30 17L27 13L22 14L16 12L13 17Z"
                : "M10 18Q7 5 19 4Q32 3 31 16Q26 15 24 10Q20 15 14 14L13 19Z"
            }
          />
          <g fill="#292329">
            <circle cx="19" cy="18" r="1" />
            <circle cx="26" cy="18" r="1" />
          </g>
          <path d="M20 23q2 2 5-1" fill="none" stroke="#623635" strokeLinecap="round" />
          {(i === 1 || i === 2) && (
            <g fill="none" stroke={hair}>
              <circle cx="18" cy="18.5" r="3.2" />
              <circle cx="26.5" cy="18.5" r="3.2" />
              <path d="M21 18h2M15 18l-4-1" />
            </g>
          )}
        </g>
      </svg>
    </span>
  );
}
function Faces({ names }: { names: string[] }) {
  return (
    <span className="faces">
      {unique(names)
        .slice(0, 4)
        .map((n) => (
          <Portrait key={n} name={n} />
        ))}
      {unique(names).length > 4 && (
        <span className="avatar" title={unique(names).slice(4).join(", ")}>
          +{unique(names).length - 4}
        </span>
      )}
    </span>
  );
}
function Art({ name }: { name: string }) {
  if (!artwork.includes(name)) return null;
  return (
    <svg
      viewBox="0 0 320 132"
      className="art"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      {name === "summit" ? (
        <>
          <path fill="#f5bc7c" d="M0 0h320v132H0z" />
          <circle cx="210" cy="57" r="41" fill="#fff2c8" />
          <path
            fill="#e58a5b"
            d="M0 57L64 26L132 69L158 52L186 70L228 47L250 57L301 19L320 30V132H0"
          />
          <path
            fill="#b85a40"
            d="M0 22L50 50L86 70L123 77L155 88L192 76L212 83L279 52L320 33V132H0"
          />
          <path fill="#41665c" d="M0 42L29 48L103 87L143 91L177 104L230 81L264 83L320 56V132H0" />
          <path fill="#193f39" d="M0 78L59 88L118 112L167 121L244 100L320 79V132H0" />
          {Array.from({ length: 45 }, (_, i) => {
            const x = i * 7.4,
              h = 12 + ((i * 11) % 17) + Math.abs(i - 22) * 1.3;
            return (
              <path
                key={i}
                transform={
                  "translate(" + x + " " + (140 - h - Math.abs(i - 22)) + ") scale(" + h / 60 + ")"
                }
                d="M0 0L-8 19L-4 18L-13 35L-7 33L-18 55L-12 54L-19 90H19L12 54L18 55L7 33L13 35L4 18L8 19Z"
                fill="#0f332e"
              />
            );
          })}
          <path
            stroke="#6d4532"
            strokeWidth="1.8"
            fill="none"
            d="M108 34l6 3 5-4m6-10 5 3 5-4m0 19 4 2 5-4"
          />
        </>
      ) : name === "bloom" ? (
        <>
          <path d="M0 0h320v132H0z" fill="#b5b8ef" />
          <circle r="86" cx="20" cy="129" fill="#4447a1" />
          <g transform="translate(116 67) rotate(20)">
            {Array.from({ length: 12 }, (_, i) => (
              <ellipse
                key={i}
                cx="0"
                cy="-45"
                rx="16"
                ry="46"
                transform={"rotate(" + i * 30 + ")"}
                fill="#ffedca"
              />
            ))}
            <circle r="23" fill="#f69240" />
          </g>
          <path
            d="M170 158Q202 76 305 43Q257 121 170 158M223 118Q283 68 344 99L323 145H213M238 -21Q258 40 202 77Q191 17 238 -21"
            fill="#33388a"
          />
          <circle cx="296" cy="19" r="16" fill="#f9a744" />
        </>
      ) : (
        <>
          <path fill="#b4dccc" d="M0 0h320v132H0z" />
          {Array.from({ length: 18 }, (_, i) => (
            <ellipse
              key={i}
              rx="92"
              ry="47"
              cx={54 + i * 12}
              cy="66"
              transform={"rotate(" + (i * 9 - 60) + " " + (54 + i * 12) + " 66)"}
              stroke="#17594b"
              fill="none"
              strokeWidth="2.3"
            />
          ))}
          <circle cx="241" cy="45" r="30" fill="#e5ee86" />
        </>
      )}
    </svg>
  );
}
function Header() {
  const { t, updated, run, refresh, prefs, prefer, user, signed, setPanel, busy, project } =
    useTeam();
  return (
    <header className="hstack">
      <div className="logo hstack">
        <svg width="31" height="31" viewBox="0 0 32 32" fill="currentColor">
          <path d="M1 30V14A12 12 0 0113 2h18A12 12 0 0119 14h-5v4h12a12 12 0 01-12 12Z" />
        </svg>
        <span>{cfg.workspace}</span>
      </div>
      <span className="bar" />
      <button onClick={() => setPanel("projects")} aria-label={t("Projects", "Proyectos")}>
        <FolderKanban />
        {t("Projects", "Proyectos")}
        <ChevronDown size={14} />
      </button>
      {project && (
        <button
          aria-label={t("New project", "Nuevo proyecto")}
          title={t("New project", "Nuevo proyecto")}
          className="mini newProject"
          onClick={() => setPanel("create")}
        >
          <Plus />
        </button>
      )}
      <div className="spacer" />
      <button
        disabled={busy}
        aria-label={t("Refresh", "Actualizar")}
        title={t("Updated ", "Actualizado ") + updated}
        className="muted"
        onClick={() => run(refresh)}
      >
        <RefreshCw className={busy ? "spin" : ""} />
        <span className="wide">
          {t("Updated", "Actualizado")} {updated}
        </span>
      </button>
      <button
        className="language"
        title={t("Español", "English")}
        onClick={() => prefer({ locale: prefs.locale === "en" ? "es" : "en" })}
      >
        <Globe2 />
        {prefs.locale.toUpperCase()}
      </button>
      <button
        aria-label={t("Toggle theme", "Cambiar tema")}
        onClick={() => mist.theme.set(prefs.theme === "light" ? "dark" : "light")}
      >
        {prefs.theme === "light" ? <Moon /> : <Sun />}
      </button>
      <button aria-label={t("Workspace settings", "Ajustes")} onClick={() => setPanel("settings")}>
        <Settings2 />
      </button>
      <span className="bar wide" />
      <button
        aria-label={t("Viewer", "Perfil")}
        className="viewer"
        onClick={() => setPanel("people")}
      >
        <Portrait name={user} />
        <span className="wide">{user}</span>
        {!signed && <ChevronDown className="wide" size={14} />}
      </button>
    </header>
  );
}
function ProjectBar() {
  const { project: p, prefs, prefer, lanes, cards, done, t, setPanel, setQuick } = useTeam();
  const count = cards.filter(done).length;
  const percent = cards.length ? Math.round((100 * count) / cards.length) : 0;
  const tabs = {
    board: [Columns3, t("Board", "Tablero")],
    list: [List, t("List", "Lista")],
    calendar: [CalendarDays, t("Calendar", "Calendario")],
    messages: [MessagesSquare, t("Message board", "Mensajes")],
    checkins: [ListChecks, t("Check-ins", "Reportes")],
    docs: [BookOpen, t("Docs & links", "Documentos")],
  } as const;
  return (
    <section className="projectBar">
      <div className="hstack projectTitle">
        <span className="symbol" style={{ backgroundColor: p.color }}>
          {p.icon}
        </span>
        <h1>{p.title}</h1>
        <span className={"status s" + statuses.indexOf(p.status)}>
          <i />
          {statusName(p.status, t)}
        </span>
        <button
          className="mini"
          aria-label={t("Edit project", "Editar proyecto")}
          onClick={() => setPanel("edit")}
        >
          <Ellipsis />
        </button>
        <div className="spacer" />
        <button
          className="team"
          aria-label={t("Project team", "Equipo del proyecto")}
          onClick={() => setPanel("people")}
        >
          <Faces names={[p.lead, ...cards.flatMap((c) => c.assignees)]} />
        </button>
        <span className="bar" />
        <div
          className="hstack progressGroup"
          title={
            count +
            " / " +
            cards.length +
            " · " +
            lanes
              .filter((l) => l.done)
              .map((l) => laneName(l, t))
              .join(", ")
          }
        >
          <progress value={percent} max={100} />
          <b>{percent}%</b>
          <span className="muted">{t("complete", "completado")}</span>
        </div>
      </div>
      <nav>
        {views.map((v) => {
          const [Icon, label] = tabs[v];
          return (
            <button
              key={v}
              aria-pressed={prefs.view === v}
              onClick={() => {
                prefer({ view: v });
                setQuick("");
              }}
            >
              <Icon />
              {label}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
function WorkspaceView() {
  const {
    prefs,
    prefer,
    t,
    search,
    setSearch,
    filters,
    setPanel,
    setLaneKey,
    mobileLane,
    lanes,
    resetFilters,
    shown,
    cards,
  } = useTeam();
  if (prefs.view === "docs")
    return (
      <div className="page">
        <Documents />
      </div>
    );
  if (prefs.view === "messages" || prefs.view === "checkins")
    return <Hub checkins={prefs.view === "checkins"} key={prefs.view} />;
  return (
    <>
      <div className="tools hstack">
        <label className="finder hstack">
          <Search />
          <input
            type="search"
            value={search}
            placeholder={t("Search cards…", "Buscar tarjetas…")}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <button
          className="outline"
          aria-pressed={prefs.mine}
          onClick={() => prefer({ mine: !prefs.mine })}
        >
          <CircleUserRound />
          {t("My tasks", "Mis tareas")}
        </button>
        <button
          className="outline"
          aria-pressed={!!filters}
          aria-label={t("Filters", "Filtros")}
          onClick={() => setPanel("filters")}
        >
          <SlidersHorizontal />
          <span>{t("Filters", "Filtros")}</span>
          {filters || null}
        </button>
        <div className="spacer" />
        {prefs.view === "board" && (
          <button
            aria-label={t("Add column", "Añadir columna")}
            onClick={() => {
              setLaneKey("");
              setPanel("lane");
            }}
          >
            <Columns3 />
            <span>{t("Add column", "Añadir columna")}</span>
          </button>
        )}
        {lanes.length > 0 && (
          <button
            className="primary"
            onClick={() => {
              setLaneKey(mobileLane.key);
              setPanel("new");
            }}
          >
            <Plus />
            {t("New card", "Nueva tarjeta")}
          </button>
        )}
      </div>
      {!shown.length && !!cards.length && (
        <button
          className="noMatches"
          onClick={() => {
            resetFilters();
            prefer({ mine: false });
          }}
        >
          {t("No matching cards · Reset filters", "Sin resultados · Quitar filtros")}
          <X />
        </button>
      )}
      {prefs.view === "board" ? <Board /> : prefs.view === "list" ? <TaskList /> : <Schedule />}
    </>
  );
}
function Label({ tag }: { tag: string }) {
  const tags = ["Design", "Engineering", "Research", "Content", "Marketing", "Brand"];
  const index = tags.indexOf(tag);
  return <span className={"label hue" + (index < 0 ? tag.length % 6 : index)}>{tag}</span>;
}
function PriorityPill({ value }: { value: Priority }) {
  const { t } = useTeam();
  return (
    <span className={"priority " + value}>
      <i />
      <i />
      <i />
      {priorityName(value, t)}
    </span>
  );
}
function Due({ task }: { task: Task }) {
  const { prefs, done } = useTeam();
  return task.due ? (
    <span className={"due " + (task.due < day(new Date()) && !done(task) ? "late" : "")}>
      {task.milestone ? <Flag /> : <CalendarDays />}
      {dueDate(task.due).toLocaleDateString(prefs.locale, { month: "short", day: "numeric" })}
    </span>
  ) : null;
}
function LaneIcon({ lane }: { lane: Lane }) {
  const n = lane.done ? 4 : lane.position % 4;
  const Icon = [CircleDashed, Circle, CircleDot, Eye, CheckCircle2][n];
  return <Icon className={"stage stage" + n} />;
}
function Move({ task, compact = false }: { task: Row<"cards">; compact?: boolean }) {
  const { lanes, move, t } = useTeam();
  return (
    <label className={compact ? "move compact" : "move"} title={t("Move card", "Mover tarjeta")}>
      {compact && <ArrowRightLeft />}
      <select
        aria-label={t("Move ", "Mover ") + task.title}
        value={task.column}
        onChange={(e) => move(task, e.target.value)}
      >
        {lanes.map((l) => (
          <option key={l.key} value={l.key}>
            {laneName(l, t)}
          </option>
        ))}
      </select>
    </label>
  );
}
function Tile({ card: c, count }: { card: Row<"cards">; count: number }) {
  const { detail, done } = useTeam();
  return (
    <article
      className="tile"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", c.key);
        e.dataTransfer.effectAllowed = "move";
      }}
    >
      <button className="openTile" aria-label={c.title} onClick={() => detail(c.key)}>
        <Art name={c.cover} />
        <span className="hstack labels">
          {c.tags.map((tag) => (
            <Label key={tag} tag={tag} />
          ))}
          <PriorityPill value={c.priority} />
        </span>
        <span className="tileTitle">
          {done(c) && <CheckCircle2 />}
          {c.title}
        </span>
        <span className="hstack meta">
          <Due task={c} />
          {!!c.steps.length && (
            <span>
              <CheckSquare2 />
              {c.steps.filter((s) => s.done).length}/{c.steps.length}
            </span>
          )}
          {!!count && (
            <span>
              <MessageCircle />
              {count}
            </span>
          )}
          <span className="spacer" />
          <Faces names={c.assignees} />
        </span>
      </button>
      <Move task={c} compact />
    </article>
  );
}
function Board() {
  const {
    t,
    lanes,
    cards,
    shown,
    data,
    setPanel,
    setLaneKey,
    move,
    quick,
    setQuick,
    run,
    insert,
    project,
    mobileLane,
    setMobile,
    prefs,
    user,
    log,
    tag,
    member,
    priority,
  } = useTeam();
  const [over, setOver] = useState("");
  const counts = new Map<string, number>();
  for (const c of data.comments)
    if (!c.activity) counts.set(c.target, (counts.get(c.target) ?? 0) + 1);
  return (
    <>
      <div className="switcher">
        {lanes.map((l) => (
          <button
            key={l.key}
            aria-pressed={l === mobileLane}
            onClick={(e) => {
              setMobile(l.key);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
            }}
          >
            <LaneIcon lane={l} />
            {laneName(l, t)}
          </button>
        ))}
      </div>
      <div className="board" style={{ "--columns": lanes.length } as CSSProperties}>
        {lanes.map((l) => {
          const items = shown.filter((c) => c.column === l.key);
          return (
            <section
              key={l.key}
              aria-label={laneName(l, t)}
              className={
                "lane " + (mobileLane === l ? "chosen " : "") + (over === l.key ? "over" : "")
              }
              onDragOver={(e) => {
                e.preventDefault();
                setOver(l.key);
              }}
              onDragLeave={(e) => {
                if (
                  !(e.relatedTarget instanceof Node) ||
                  !e.currentTarget.contains(e.relatedTarget)
                )
                  setOver("");
              }}
              onDrop={(e) => {
                e.preventDefault();
                setOver("");
                const c = cards.find((c) => c.key === e.dataTransfer.getData("text/plain"));
                if (c) move(c, l.key);
              }}
            >
              <div className="hstack laneTitle">
                <LaneIcon lane={l} />
                <h3>{laneName(l, t)}</h3>
                <span className="count">{items.length}</span>
                <div className="spacer" />
                <button
                  className="mini"
                  aria-label={t("Edit column ", "Editar columna ") + laneName(l, t)}
                  onClick={() => {
                    setLaneKey(l.key);
                    setPanel("lane");
                  }}
                >
                  <Ellipsis />
                </button>
                <button
                  className="mini"
                  aria-label={t("Quick add to ", "Añadir a ") + laneName(l, t)}
                  onClick={() => setQuick(l.key)}
                >
                  <Plus />
                </button>
              </div>
              {quick === l.key && (
                <form
                  className="box"
                  onSubmit={(e) => {
                    const title = submit(e)("title");
                    if (title)
                      void run(async () => {
                        const c = await insert("cards", {
                          ...blankTask(project.key, l.key),
                          title,
                          assignees: unique([prefs.mine ? user : "", member]),
                          tags: tag ? [tag] : [],
                          priority: (priority || "Medium") as Priority,
                        });
                        setQuick("");
                        await log(c, t("Created this card", "Creó esta tarjeta"));
                      });
                  }}
                >
                  <input autoFocus name="title" placeholder={t("Card title", "Título")} required />
                  <div className="hstack">
                    <button className="primary">{t("Add card", "Añadir tarjeta")}</button>
                    <button type="button" onClick={() => setQuick("")}>
                      <X />
                    </button>
                  </div>
                </form>
              )}
              {items.map((c) => (
                <Tile key={c.key} card={c} count={counts.get(c.key) ?? 0} />
              ))}
              {quick !== l.key && (
                <button className="quick" onClick={() => setQuick(l.key)}>
                  <Plus />
                  {t("Add card", "Añadir tarjeta")}
                </button>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function TaskList() {
  const { t, shown, lanes, done, move, detail } = useTeam();
  const [sort, setSort] = useState("due");
  const [group, setGroup] = useState("column");
  const [desc, setDesc] = useState(false);
  const sorted = [...shown].sort(
    (a, b) =>
      (desc ? -1 : 1) *
      (sort === "priority"
        ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
        : sort === "title"
          ? a.title.localeCompare(b.title)
          : (a.due || "z").localeCompare(b.due || "z")),
  );
  const groups =
    group === "column"
      ? lanes.map((l) => ({ name: laneName(l, t), rows: sorted.filter((c) => c.column === l.key) }))
      : group === "priority"
        ? priorities.map((p) => ({
            name: priorityName(p, t),
            rows: sorted.filter((c) => c.priority === p),
          }))
        : [{ name: t("All cards", "Todas las tarjetas"), rows: sorted }];
  return (
    <div className="page">
      <div className="hstack wrap">
        <label>
          {t("Group by", "Agrupar")}
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="column">{t("Column", "Columna")}</option>
            <option value="priority">{t("Priority", "Prioridad")}</option>
            <option value="none">{t("None", "Ninguno")}</option>
          </select>
        </label>
        <label>
          {t("Sort by", "Ordenar")}
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="due">{t("Due date", "Vencimiento")}</option>
            <option value="priority">{t("Priority", "Prioridad")}</option>
            <option value="title">{t("Title", "Título")}</option>
          </select>
        </label>
        <button
          aria-label={t("Reverse order", "Invertir orden")}
          aria-pressed={desc}
          onClick={() => setDesc(!desc)}
        >
          <ArrowDownUp />
        </button>
      </div>
      {groups.map(({ name, rows }, i) => (
        <section key={i} className="listGroup">
          <h3>
            {name} <span className="count">{rows.length}</span>
          </h3>
          {rows.map((c) => (
            <div key={c.key} className="listRow">
              <div className="hstack">
                <button
                  className="mini"
                  aria-label={t("Complete ", "Completar ") + c.title}
                  aria-pressed={done(c)}
                  onClick={() => move(c, lanes.find((l) => l.done !== done(c))?.key ?? c.column)}
                >
                  {done(c) ? <CheckCircle2 /> : <Circle />}
                </button>
                <button className="textButton" onClick={() => detail(c.key)}>
                  {c.title}
                </button>
              </div>
              <div className="hstack wrap">
                {c.tags.map((s) => (
                  <Label tag={s} key={s} />
                ))}
              </div>
              <PriorityPill value={c.priority} />
              <div>
                <Due task={c} />
              </div>
              <Faces names={c.assignees} />
              <Move task={c} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
function Schedule() {
  const { t, prefs, shown, detail } = useTeam();
  const [week, setWeek] = useState(false);
  const [cursor, setCursor] = useState(new Date());
  const y = cursor.getFullYear(),
    m = cursor.getMonth();
  const base = week ? cursor : new Date(y, m, 1);
  const start = plus(base, -((base.getDay() + 6) % 7));
  const size = week
    ? 7
    : Math.ceil((new Date(y, m + 1, 0).getDate() + ((base.getDay() + 6) % 7)) / 7) * 7;
  function step(n: number) {
    setCursor(week ? plus(cursor, n * 7) : new Date(y, m + n, 1));
  }
  const short = (d: Date) => d.toLocaleDateString(prefs.locale, { month: "short", day: "numeric" });
  const byDate = new Map<string, Row<"cards">[]>();
  for (const c of shown) {
    if (!byDate.has(c.due)) byDate.set(c.due, []);
    byDate.get(c.due)!.push(c);
  }
  const today = day(new Date());
  return (
    <div className="page">
      <div className="hstack calBar wrap">
        <button aria-label={t("Previous", "Anterior")} onClick={() => step(-1)}>
          <ChevronLeft />
        </button>
        <h2>
          {week
            ? short(start) + " – " + short(plus(start, 6))
            : cursor.toLocaleDateString(prefs.locale, { month: "long", year: "numeric" })}
        </h2>
        <button aria-label={t("Next", "Siguiente")} onClick={() => step(1)}>
          <ChevronRight />
        </button>
        <div className="spacer" />
        <button className="outline" onClick={() => setCursor(new Date())}>
          {t("Today", "Hoy")}
        </button>
        <button aria-pressed={!week} onClick={() => setWeek(false)}>
          {t("Month", "Mes")}
        </button>
        <button aria-pressed={week} onClick={() => setWeek(true)}>
          {t("Week", "Semana")}
        </button>
      </div>
      <div className={"calendar " + (week ? "weekly" : "")}>
        {Array.from({ length: 7 }, (_, i) => (
          <b key={i}>{plus(start, i).toLocaleDateString(prefs.locale, { weekday: "short" })}</b>
        ))}
        {Array.from({ length: size }, (_, i) => {
          const d = plus(start, i),
            key = day(d),
            events = byDate.get(key) ?? [];
          return (
            <div
              key={key}
              className={
                "day " +
                (!week && m !== d.getMonth() ? "outside " : "") +
                (today === key ? "today " : "") +
                (!events.length ? "vacant" : "")
              }
            >
              <span>
                <small>
                  {d.toLocaleDateString(prefs.locale, { weekday: "short", month: "short" })}{" "}
                </small>
                {d.getDate()}
              </span>
              {events.map((c) => (
                <button
                  key={c.key}
                  className={c.milestone ? "milestone" : ""}
                  onClick={() => detail(c.key)}
                >
                  {c.milestone && <Flag />}
                  {c.title}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      {!shown.some((c) => c.due >= day(start) && c.due <= day(plus(start, size - 1))) && (
        <p className="muted">
          {t("No deadlines in this period.", "Sin fechas límite en este período.")}
        </p>
      )}
      {!!byDate.get("")?.length && (
        <details>
          <summary>
            {t("No due date", "Sin fecha")} · {byDate.get("")?.length}
          </summary>
          {byDate.get("")?.map((c) => (
            <button key={c.key} onClick={() => detail(c.key)}>
              {c.title}
            </button>
          ))}
        </details>
      )}
    </div>
  );
}
// A single native dialog handles focus containment and keyboard dismissal.
function Panels() {
  const { panel, setPanel, t, error, setError, busy, task } = useTeam();
  const ref = useRef<HTMLDialogElement>(null);
  const titles = {
    "": "",
    projects: t("Projects", "Proyectos"),
    create: t("New project", "Nuevo proyecto"),
    edit: t("Edit project", "Editar proyecto"),
    settings: t("Workspace settings", "Ajustes"),
    lane: t("Board column", "Columna"),
    filters: t("Filters", "Filtros"),
    new: t("New card", "Nueva tarjeta"),
    detail: t("Card details", "Detalles"),
    editCard: t("Edit card", "Editar tarjeta"),
    people: t("Project team", "Equipo del proyecto"),
  };
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [panel]);
  function close() {
    if (!busy) setPanel(panel === "editCard" ? "detail" : "");
  }
  return (
    <dialog
      ref={ref}
      aria-label={titles[panel]}
      className={panel === "detail" || panel === "editCard" ? "drawer" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogInner">
        <div className="hstack dialogTop">
          <h3>{titles[panel]}</h3>
          <span className="spacer" />
          {busy && <RefreshCw className="spin" />}
          <button aria-label={t("Close", "Cerrar")} onClick={close}>
            <X />
          </button>
        </div>
        {error && (
          <div role="alert" className="warning">
            {error}
            <button onClick={() => setError("")}>
              <X />
            </button>
          </div>
        )}
        <div className="stack" key={panel}>
          {panel === "projects" ? (
            <Projects />
          ) : panel === "people" ? (
            <People />
          ) : panel === "settings" ? (
            <Settings />
          ) : panel === "edit" || panel === "create" ? (
            <ProjectEditor />
          ) : panel === "lane" ? (
            <LaneEditor />
          ) : panel === "filters" ? (
            <Filters />
          ) : panel === "detail" && task ? (
            <Details task={task} />
          ) : (
            <CardEditor />
          )}
        </div>
      </div>
    </dialog>
  );
}
function Projects() {
  const { data, t, choose, setPanel, run, patch, eraseProjects, project } = useTeam();
  return (
    <>
      {data.projects.map((p) => (
        <div className="hstack" key={p.key}>
          <button
            disabled={p.archived}
            className="projectLink"
            aria-pressed={p === project}
            onClick={() => choose(p.key)}
          >
            <span className="symbol" style={{ backgroundColor: p.color }}>
              {p.icon}
            </span>
            <span>
              {p.title}
              <small>
                {p.lead} · {p.archived ? t("Archived", "Archivado") : statusName(p.status, t)}
                {p.demo ? " · Demo" : ""}
              </small>
            </span>
          </button>
          {p.archived && (
            <>
              <button
                onClick={() =>
                  run(async () => {
                    await patch("projects", p, { archived: false });
                    choose(p.key);
                  })
                }
              >
                {t("Restore", "Restaurar")}
              </button>
              <DeleteButton
                action={() => eraseProjects([p])}
                label={t("Delete entire project", "Eliminar todo el proyecto")}
              />
            </>
          )}
        </div>
      ))}
      <button className="primary" onClick={() => setPanel("create")}>
        <Plus />
        {t("New project", "Nuevo proyecto")}
      </button>
    </>
  );
}
function People() {
  const { people, project, signed, user, t, prefer, setPanel } = useTeam();
  return (
    <>
      <p className="muted">
        {signed
          ? t("Signed in as ", "Sesión de ") + user
          : t("Choose a demo teammate", "Elige un perfil de prueba")}
      </p>
      {people.map((p) => (
        <button
          key={p}
          disabled={!!signed}
          aria-pressed={user === p}
          onClick={() => {
            prefer({ person: p });
            setPanel("");
          }}
        >
          <Portrait name={p} />
          {p}
          <span className="spacer" />
          {p === project?.lead && t("Project lead", "Líder")}
          {p === user && <Check />}
        </button>
      ))}
    </>
  );
}
function DeleteButton({ action, label }: { action: () => Promise<void>; label?: string }) {
  const { t, run, busy } = useTeam();
  const [confirm, setConfirm] = useState(false);
  const name = label ?? t("Delete", "Eliminar");
  return confirm ? (
    <span className="hstack wrap">
      <button
        type="button"
        className="danger"
        disabled={busy}
        onClick={() =>
          run(async () => {
            await action();
            setConfirm(false);
          })
        }
      >
        {t("Confirm", "Confirmar")} · {name}
      </button>
      <button type="button" onClick={() => setConfirm(false)}>
        <X />
      </button>
    </span>
  ) : (
    <button
      type="button"
      className="danger"
      aria-label={name}
      title={name}
      onClick={() => setConfirm(true)}
    >
      <Trash2 />
    </button>
  );
}
function Settings() {
  const { t, prefs, prefer, data, run, busy, refresh, eraseProjects, choose } = useTeam();
  const file = useRef<HTMLInputElement>(null);
  const demo = data.projects.filter((p) => p.demo);
  return (
    <>
      <button
        className="outline"
        onClick={() => prefer({ locale: prefs.locale === "en" ? "es" : "en" })}
      >
        <Globe2 />
        {t("Switch to Spanish", "Cambiar a inglés")}
      </button>
      <h3>{t("Shared project data", "Datos compartidos")}</h3>
      <button
        className="outline"
        disabled={busy}
        onClick={() => run(async () => download(await readAll()))}
      >
        <Download />
        {t("Export JSON", "Exportar JSON")}
      </button>
      <button className="outline" disabled={busy} onClick={() => file.current?.click()}>
        <Upload />
        {t("Import JSON", "Importar JSON")}
      </button>
      <input
        ref={file}
        type="file"
        hidden
        accept=".json,application/json"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (f)
            void run(async () => {
              const copy = imported(await f.text(), t);
              await append(copy);
              await refresh();
              choose(copy.projects[0]?.key ?? "");
            });
        }}
      />
      <p className="muted">
        {t(
          "Imports add copies for everyone. Existing projects stay intact.",
          "Las importaciones añaden copias compartidas. Se mantienen los proyectos actuales.",
        )}
      </p>
      {demo.length ? (
        <>
          <p>
            {t(
              "Removes these shared demo projects and all their edits for everyone. Export first to keep a copy.",
              "Elimina para todos estos proyectos de prueba y sus cambios. Exporta primero para guardar una copia.",
            )}
          </p>
          <b>{demo.map((p) => p.title).join(" · ")}</b>
          <button
            disabled={busy}
            className="outline danger"
            onClick={() =>
              run(async () => {
                await mist.storage.set("started", true, { shared: true });
                await eraseProjects(demo);
                choose("");
              })
            }
          >
            <Trash2 />
            {t("Clear Demo Data / Start Fresh", "Borrar datos de prueba")}
          </button>
        </>
      ) : (
        <button
          className="outline"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await seed();
              await refresh();
              choose(data.projects[0]?.key ?? "");
            })
          }
        >
          <RefreshCw />
          {t("Reload Demo Data", "Recargar datos de prueba")}
        </button>
      )}
    </>
  );
}
function ProjectEditor() {
  const { project, panel, t, people, user, patch, run, choose, insert, refresh, setPanel } =
    useTeam();
  const p = panel === "edit" ? project : undefined;
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        const get = submit(e);
        const values = {
          title: get("title"),
          icon: get("icon") || "✳",
          color: get("color"),
          lead: get("lead"),
          status: get("status") as Status,
        };
        if (!values.title) return;
        void run(async () => {
          if (p) {
            await patch("projects", p, values);
            setPanel("");
          } else {
            const key = uid();
            await insert("projects", { key, ...values, demo: false, archived: false });
            await bulk("columns", newLanes(key));
            await refresh();
            choose(key);
          }
        });
      }}
    >
      <label>
        {t("Project name", "Nombre del proyecto")}
        <input name="title" required defaultValue={p?.title} />
      </label>
      <div className="pair">
        <label>
          {t("Icon or emoji", "Icono o emoji")}
          <input name="icon" defaultValue={p?.icon ?? "✳"} />
        </label>
        <label>
          Color
          <input type="color" name="color" defaultValue={p?.color ?? cfg.accent} />
        </label>
      </div>
      <label>
        {t("Project lead", "Líder")}
        <select name="lead" defaultValue={p?.lead ?? user}>
          {people.map((person) => (
            <option key={person}>{person}</option>
          ))}
        </select>
      </label>
      <label>
        {t("Status", "Estado")}
        <select name="status" defaultValue={p?.status}>
          {statuses.map((s) => (
            <option value={s} key={s}>
              {statusName(s, t)}
            </option>
          ))}
        </select>
      </label>
      <button className="primary">
        {p ? t("Save changes", "Guardar cambios") : t("Create project", "Crear proyecto")}
      </button>
      {p && (
        <button
          type="button"
          onClick={() =>
            run(async () => {
              await patch("projects", p, { archived: true });
              choose("");
            })
          }
        >
          <Archive />
          {t("Archive project", "Archivar proyecto")}
        </button>
      )}
    </form>
  );
}
function LaneEditor() {
  const { t, lanes, laneKey, cards, project, run, insert, patch, cascade, setPanel } = useTeam();
  const lane = lanes.find((l) => l.key === laneKey);
  const needed = lane?.done && !lanes.some((l) => l !== lane && l.done);
  const occupied = lane && cards.some((c) => c.column === lane.key);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        const get = submit(e);
        const title = get("title");
        if (!title) return;
        const done = !!needed || !!get("done");
        void run(async () => {
          if (lane) await patch("columns", lane, { title, done });
          else
            await insert("columns", {
              key: uid(),
              project: project.key,
              title,
              done,
              position: (lanes.at(-1)?.position ?? -1) + 1,
            });
          setPanel("");
        });
      }}
    >
      <label>
        {t("Column name", "Nombre de columna")}
        <input name="title" required defaultValue={lane?.title} />
      </label>
      <label className="hstack">
        <input
          type="checkbox"
          name="done"
          disabled={needed}
          defaultChecked={lane?.done || !lanes.length}
        />
        {t("Counts toward completion", "Cuenta como completada")}
      </label>
      <button className="primary">{t("Save column", "Guardar columna")}</button>
      {lane &&
        (occupied || needed ? (
          <p className="muted">
            {occupied
              ? t(
                  "Move cards out before deleting this column.",
                  "Mueve las tarjetas antes de eliminar esta columna.",
                )
              : t(
                  "Mark another column as completed first.",
                  "Marca primero otra columna como completada.",
                )}
          </p>
        ) : (
          <DeleteButton
            label={t("Delete column", "Eliminar columna")}
            action={async () => {
              await cascade(
                (row) => row.key === lane.key || ("column" in row && row.column === lane.key),
              );
              setPanel("");
            }}
          />
        ))}
    </form>
  );
}
function Filters() {
  const {
    t,
    cards,
    tag,
    setTag,
    priority,
    setPriority,
    member,
    setMember,
    people,
    resetFilters,
    setPanel,
  } = useTeam();
  return (
    <>
      <label>
        {t("Tag", "Etiqueta")}
        <select value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">{t("All tags", "Todas")}</option>
          {unique(cards.flatMap((c) => c.tags)).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        {t("Assignee", "Responsable")}
        <select value={member} onChange={(e) => setMember(e.target.value)}>
          <option value="">{t("Anyone", "Todos")}</option>
          {people.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        {t("Priority", "Prioridad")}
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">{t("All priorities", "Todas")}</option>
          {priorities.map((p) => (
            <option value={p} key={p}>
              {priorityName(p, t)}
            </option>
          ))}
        </select>
      </label>
      <button className="primary" onClick={() => setPanel("")}>
        {t("Apply filters", "Aplicar")}
      </button>
      <button
        onClick={() => {
          resetFilters();
          setPanel("");
        }}
      >
        {t("Reset filters", "Quitar filtros")}
      </button>
    </>
  );
}

function CardEditor() {
  const {
    task,
    panel,
    project,
    laneKey,
    lanes,
    people,
    run,
    change,
    insert,
    log,
    setPanel,
    detail,
    t,
    prefs,
    user,
    setMobile,
    cards,
  } = useTeam();
  const c = panel === "editCard" ? task : undefined;
  const [tags, setTags] = useState(c?.tags.join(", ") ?? "");
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        const assignees = new FormData(e.currentTarget).getAll("assignees").map(String);
        const get = submit(e);
        const values = {
          title: get("title"),
          column: get("column"),
          description: get("description"),
          priority: get("priority") as Priority,
          due: get("due"),
          milestone: !!get("milestone"),
          assignees,
          tags: unique(tags.split(",").map((s) => s.trim())),
          cover: get("cover"),
        };
        if (!values.title) return;
        void run(async () => {
          if (c) {
            await change(c, values, t("Edited this card", "Editó esta tarjeta"));
            detail(c.key);
          } else {
            const added = await insert("cards", {
              ...blankTask(project.key, values.column),
              ...values,
            });
            setPanel("");
            await log(added, t("Created this card", "Creó esta tarjeta"));
          }
          setMobile(values.column);
        });
      }}
    >
      <label>
        {t("Card title", "Título de tarjeta")}
        <input name="title" required defaultValue={c?.title} />
      </label>
      <label>
        {t("Description", "Descripción")}
        <textarea
          name="description"
          rows={4}
          defaultValue={c?.description}
          placeholder={t(
            "Use **bold**, _italics_ or • bullets",
            "Usa **negrita**, _cursiva_ o • viñetas",
          )}
        />
      </label>
      <div className="pair">
        <label>
          {t("Column", "Columna")}
          <select name="column" defaultValue={c?.column ?? laneKey}>
            {lanes.map((l) => (
              <option key={l.key} value={l.key}>
                {laneName(l, t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Priority", "Prioridad")}
          <select name="priority" defaultValue={c?.priority ?? "Medium"}>
            {priorities.map((p) => (
              <option value={p} key={p}>
                {priorityName(p, t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Due date", "Vencimiento")}
          <input name="due" type="date" defaultValue={c?.due} />
        </label>
        <label className="hstack">
          <input type="checkbox" name="milestone" defaultChecked={c?.milestone} />
          {t("Milestone", "Hito")}
        </label>
      </div>
      <fieldset>
        <legend>{t("Assignees", "Responsables")}</legend>
        <div className="pair">
          {people.map((p) => (
            <label key={p} className="hstack">
              <input
                type="checkbox"
                name="assignees"
                value={p}
                defaultChecked={c ? c.assignees.includes(p) : prefs.mine && p === user}
              />
              <Portrait name={p} />
              {p}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        {t("Tags", "Etiquetas")}
        <input
          name="tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder={t("Separate with commas", "Separa con comas")}
        />
      </label>
      <div className="hstack wrap">
        {unique(cards.flatMap((x) => x.tags)).map((s) => {
          const selected = unique(tags.split(",").map((x) => x.trim()));
          return (
            <button
              type="button"
              key={s}
              aria-pressed={selected.includes(s)}
              onClick={() =>
                setTags(
                  (selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s]).join(
                    ", ",
                  ),
                )
              }
            >
              <Label tag={s} />
            </button>
          );
        })}
      </div>
      <label>
        {t("Cover", "Portada")}
        <select name="cover" defaultValue={c?.cover}>
          <option value="">{t("None", "Ninguna")}</option>
          {artwork.map((s, i) => (
            <option key={s} value={s}>
              {t(s, ["montañas", "flor", "ondas"][i])}
            </option>
          ))}
        </select>
      </label>
      <button className="primary">
        {c ? t("Save changes", "Guardar cambios") : t("Create card", "Crear tarjeta")}
      </button>
    </form>
  );
}
function Rich({ text }: { text: string }) {
  return (
    <p className="rich">
      {text
        .split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g)
        .map((s, i) =>
          i % 2 === 0 ? (
            s
          ) : s.startsWith("**") ? (
            <strong key={i}>{s.slice(2, -2)}</strong>
          ) : s.startsWith("_") ? (
            <em key={i}>{s.slice(1, -1)}</em>
          ) : s.startsWith("`") ? (
            <code key={i}>{s.slice(1, -1)}</code>
          ) : (
            s
          ),
        )}
    </p>
  );
}
function Details({ task: c }: { task: Row<"cards"> }) {
  const { t, run, change, setPanel, eraseItem } = useTeam();
  const checked = c.steps.filter((s) => s.done).length;
  function update(steps: Task["steps"], message: string) {
    return change(c, { steps }, message);
  }
  return (
    <>
      <Art name={c.cover} />
      <div className="hstack wrap">
        <Move task={c} />
        <PriorityPill value={c.priority} />
        {c.tags.map((s) => (
          <Label key={s} tag={s} />
        ))}
        <span className="spacer" />
        <button className="outline" onClick={() => setPanel("editCard")}>
          <Pencil />
          {t("Edit card", "Editar tarjeta")}
        </button>
      </div>
      <h2>{c.title}</h2>
      <div className="hstack wrap">
        <Faces names={c.assignees} />
        {c.assignees.join(", ") || t("Unassigned", "Sin asignar")}
        <span className="spacer" />
        <Due task={c} />
        {c.milestone && t("Milestone", "Hito")}
      </div>
      <Rich text={c.description} />
      <div className="hstack">
        <h3>{t("Checklist", "Subtareas")}</h3>
        <progress max={c.steps.length || 1} value={checked} />
        {checked}/{c.steps.length}
      </div>
      <div>
        {c.steps.map((step, i) => (
          <div className="hstack step" key={i}>
            <label className="hstack">
              <input
                type="checkbox"
                checked={step.done}
                onChange={() =>
                  run(() =>
                    update(
                      c.steps.map((s, j) => (i === j ? { ...s, done: !s.done } : s)),
                      (step.done ? t("Reopened ", "Reabrió ") : t("Completed ", "Completó ")) +
                        step.title,
                    ),
                  )
                }
              />
              {step.done ? <s>{step.title}</s> : step.title}
            </label>
            <button
              aria-label={t("Remove ", "Quitar ") + step.title}
              onClick={() =>
                run(() =>
                  update(
                    c.steps.filter((_, j) => i !== j),
                    t("Removed ", "Quitó ") + step.title,
                  ),
                )
              }
            >
              <X />
            </button>
          </div>
        ))}
        <form
          className="hstack"
          onSubmit={(e) => {
            const form = e.currentTarget,
              title = submit(e)("title");
            if (title)
              void run(async () => {
                await update([...c.steps, { title, done: false }], t("Added ", "Añadió ") + title);
                form.reset();
              });
          }}
        >
          <input name="title" placeholder={t("Add subtask", "Añadir subtarea")} required />
          <button className="outline" aria-label={t("Add subtask", "Añadir subtarea")}>
            <Plus />
          </button>
        </form>
      </div>
      <Thread target={c.key} activity />
      <Documents card={c.key} />
      <DeleteButton
        label={t("Delete card", "Eliminar tarjeta")}
        action={async () => {
          await eraseItem(c);
          setPanel("");
        }}
      />
    </>
  );
}
function Byline({ row }: { row: Authored }) {
  const { prefs } = useTeam();
  return (
    <div className="hstack byline">
      <Portrait name={row.author} />
      <b>{row.author}</b>
      <small>
        {new Date(row.time).toLocaleString(prefs.locale, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </small>
    </div>
  );
}
function Thread({ target, activity = false }: { target: string; activity?: boolean }) {
  const { data, run, t, remove, patch, insert, authored } = useTeam();
  const [parent, setParent] = useState("");
  const composer = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState("");
  const [history, setHistory] = useState(false);
  const comments = data.comments.filter((n) => n.target === target);
  const children = new Map<string, Row<"comments">[]>();
  for (const n of comments)
    if (!n.activity) {
      if (!children.has(n.parent)) children.set(n.parent, []);
      children.get(n.parent)!.push(n);
    }
  function notes(key: string, depth: number): ReactNode {
    return children.get(key)?.map((n) => (
      <div key={n.key} className={"note " + (depth && depth <= 3 ? "nested" : "")}>
        <Byline row={n} />
        {editing === n.key ? (
          <form
            className="hstack"
            onSubmit={(e) => {
              const body = submit(e)("body");
              if (body)
                void run(async () => {
                  await patch("comments", n, { body });
                  setEditing("");
                });
            }}
          >
            <input required name="body" defaultValue={n.body} />
            <button>
              <Check />
            </button>
            <button type="button" onClick={() => setEditing("")}>
              <X />
            </button>
          </form>
        ) : (
          <>
            <Rich text={n.body} />
            <div className="hstack">
              <button
                onClick={() => {
                  setParent(n.key);
                  composer.current?.focus();
                }}
              >
                {t("Reply", "Responder")}
              </button>
              <button
                aria-label={t("Edit comment", "Editar comentario")}
                onClick={() => setEditing(n.key)}
              >
                <Pencil />
              </button>
              <DeleteButton
                action={async () => {
                  for (const reply of children.get(n.key) ?? [])
                    await patch("comments", reply, { parent: n.parent });
                  await remove("comments", n);
                  if (parent === n.key) setParent("");
                }}
              />
            </div>
          </>
        )}
        {notes(n.key, depth + 1)}
      </div>
    ));
  }
  return (
    <section className="thread">
      <div className="hstack">
        <button aria-pressed={!history} onClick={() => setHistory(false)}>
          <MessageCircle />
          {t("Comments", "Comentarios")} {comments.filter((n) => !n.activity).length}
        </button>
        {activity && (
          <button aria-pressed={history} onClick={() => setHistory(true)}>
            <History />
            {t("Activity", "Actividad")}
          </button>
        )}
      </div>
      {history ? (
        comments
          .filter((n) => n.activity)
          .reverse()
          .map((n) => (
            <div className="note" key={n.key}>
              <Byline row={n} />
              {n.body}
            </div>
          ))
      ) : (
        <>
          {notes("", 0)}
          {parent && (
            <button onClick={() => setParent("")}>
              {t("Reply to ", "Responder a ")}
              {comments.find((c) => c.key === parent)?.author}
              <X />
            </button>
          )}
          <form
            className="hstack"
            onSubmit={(e) => {
              const form = e.currentTarget,
                body = submit(e)("body");
              if (body)
                void run(async () => {
                  await insert("comments", {
                    ...authored(),
                    body,
                    target,
                    parent,
                    activity: false,
                  });
                  setParent("");
                  form.reset();
                });
            }}
          >
            <input
              ref={composer}
              name="body"
              required
              placeholder={t("Write a comment…", "Escribe un comentario…")}
            />
            <button className="primary" aria-label={t("Send comment", "Enviar comentario")}>
              <Send />
            </button>
          </form>
        </>
      )}
    </section>
  );
}
function Hub({ checkins }: { checkins: boolean }) {
  const { project, data, t, run, insert, patch, remove, eraseItem, authored } = useTeam();
  const [editing, setEditing] = useState("");
  const items = (checkins ? data.checkins : data.posts)
    .filter((p) => p.project === project.key)
    .sort(
      (a, b) =>
        Number("pinned" in b && b.pinned) - Number("pinned" in a && a.pinned) ||
        b.time.localeCompare(a.time),
    );
  const selected = items.find((i) => i.key === editing);
  const prompts = {
    finished: t("What did you finish?", "¿Qué terminaste?"),
    next: t("What’s next?", "¿Qué sigue?"),
    blockers: t("Any blockers?", "¿Algún bloqueo?"),
  };
  const fields = Object.keys(prompts) as (keyof typeof prompts)[];
  return (
    <div className="hub page">
      <div className="stack">
        <div className="hstack">
          <h2>
            {checkins ? t("Team check-ins", "Reportes del equipo") : t("Message board", "Mensajes")}
          </h2>
          <span className="spacer" />
          <button className="primary" onClick={() => setEditing("new")}>
            <Plus />
            {checkins ? t("New check-in", "Nuevo reporte") : t("New post", "Nuevo mensaje")}
          </button>
        </div>
        {editing && (
          <form
            className="box stack"
            key={editing}
            onSubmit={(e) => {
              const get = submit(e);
              void run(async () => {
                if (checkins) {
                  const fields = {
                    finished: get("finished"),
                    next: get("next"),
                    blockers: get("blockers"),
                  };
                  if (selected && "finished" in selected) await patch("checkins", selected, fields);
                  else await insert("checkins", { ...authored(), ...fields });
                } else {
                  const fields = {
                    title: get("title"),
                    body: get("body"),
                    pinned: !!get("pinned"),
                  };
                  if (selected && "title" in selected) await patch("posts", selected, fields);
                  else await insert("posts", { ...authored(), ...fields });
                }
                setEditing("");
              });
            }}
          >
            {checkins ? (
              fields.map((f) => (
                <label key={f}>
                  {prompts[f]}
                  <textarea
                    name={f}
                    rows={2}
                    defaultValue={selected && "finished" in selected ? selected[f] : ""}
                    required={f !== "blockers"}
                  />
                </label>
              ))
            ) : (
              <>
                <input
                  name="title"
                  required
                  placeholder={t("Announcement title", "Título del anuncio")}
                  defaultValue={selected && "title" in selected ? selected.title : ""}
                />
                <textarea
                  name="body"
                  required
                  placeholder={t(
                    "Share an update or decision…",
                    "Comparte una novedad o decisión…",
                  )}
                  defaultValue={selected && "body" in selected ? selected.body : ""}
                />
                <label className="hstack">
                  <input
                    name="pinned"
                    type="checkbox"
                    defaultChecked={selected && "pinned" in selected && selected.pinned}
                  />
                  {t("Pin announcement", "Fijar anuncio")}
                </label>
              </>
            )}
            <div className="hstack">
              <button className="primary">
                {selected
                  ? t("Save", "Guardar")
                  : checkins
                    ? t("Post check-in", "Publicar reporte")
                    : t("Publish", "Publicar")}
              </button>
              <button type="button" onClick={() => setEditing("")}>
                {t("Cancel", "Cancelar")}
              </button>
            </div>
          </form>
        )}
        {!items.length && !editing && (
          <p>{t("Nothing posted yet.", "Aún no hay publicaciones.")}</p>
        )}
        {items.map((p) => (
          <article className="box update stack" key={p.key}>
            <div className="hstack wrap">
              <Byline row={p} />
              <span className="spacer" />
              {"pinned" in p && (
                <button
                  aria-pressed={p.pinned}
                  aria-label={t("Pin", "Fijar")}
                  onClick={() => run(() => patch("posts", p, { pinned: !p.pinned }))}
                >
                  <Pin />
                  {p.pinned && t("Pinned", "Fijado")}
                </button>
              )}
              <button
                aria-label={t("Edit", "Editar")}
                onClick={() => {
                  setEditing(p.key);
                  window.scrollTo(0, 0);
                }}
              >
                <Pencil />
              </button>
              <DeleteButton
                action={async () => {
                  if ("pinned" in p) {
                    await eraseItem(p);
                  } else await remove("checkins", p);
                  setEditing("");
                }}
              />
            </div>
            {"finished" in p ? (
              fields.map((f) => (
                <div key={f}>
                  <b>{prompts[f]}</b>
                  <Rich text={p[f] || "—"} />
                </div>
              ))
            ) : (
              <>
                <h2>{p.title}</h2>
                <Rich text={p.body} />
                <Thread target={p.key} />
              </>
            )}
          </article>
        ))}
      </div>
      <aside className="stack">
        <h3>{t("Project team", "Equipo del proyecto")}</h3>
        <div className="box stack">
          {unique([project.lead, ...cfg.roster]).map((name) => (
            <div className="hstack" key={name}>
              <Portrait name={name} />
              {name}
              {name === project.lead && <small>{t("Lead", "Líder")}</small>}
            </div>
          ))}
        </div>
        <h3>{t("Pinned links", "Enlaces fijados")}</h3>
        {data.links
          .filter((l) => l.project === project.key && l.pinned)
          .map((l) => (
            <DocLink key={l.key} doc={l} />
          ))}
      </aside>
    </div>
  );
}

type Result = { title: string; url: string; documentId: string; excerpt?: string };
async function lookup(source: string, query: string) {
  if (source === "brain") {
    const response = await window.mist.kb.search(query);
    if (response.error) throw Error(response.error);
    const docs = new Map<string, Result>();
    for (const s of response.sources)
      if (!docs.has(s.document_id))
        docs.set(s.document_id, {
          title: s.title,
          documentId: s.document_id,
          url: safeUrl(s.source_url ?? ""),
          excerpt: s.text,
        });
    return [...docs.values()];
  }
  const connector = cfg.connectors[source as keyof typeof cfg.connectors];
  if (!connector?.enabled) return [];
  const response = await mist.connectors.query(source, connector.action, connector.params(query));
  const results = new Map<string, Result>();
  function visit(value: unknown) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const item = value as Record<string, unknown>;
    if (typeof item.note === "string") throw Error(item.note);
    if (typeof item.error === "string") throw Error(item.error);
    const url = safeUrl(
      String(
        item.webViewLink ?? item.webUrl ?? item.permalink_url ?? item.permalink ?? item.url ?? "",
      ),
    );
    if (url) {
      const title = source === "slack" ? "Slack" : (item.name ?? item.title ?? url);
      results.set(url, { title: typeof title === "string" ? title : url, url, documentId: "" });
    }
    for (const k of [
      "results",
      "data",
      "files",
      "items",
      "messages",
      "matches",
      "tasks",
      "pages",
      "result",
    ])
      visit(item[k]);
  }
  visit(response);
  return [...results.values()];
}
function DocLink({ doc }: { doc: Doc }) {
  const { t } = useTeam();
  const [excerpt, setExcerpt] = useState("");
  return safeUrl(doc.url) ? (
    <a className="hstack" href={safeUrl(doc.url)} target="_blank" rel="noopener noreferrer">
      <Link2 />
      {doc.title}
      <ArrowUpRight />
    </a>
  ) : (
    <div>
      <button
        onClick={async () => {
          try {
            const results = await lookup("brain", doc.title);
            setExcerpt(
              results.find((r) => r.documentId === doc.documentId)?.excerpt ??
                t("Not found or no access.", "Sin resultados o sin acceso."),
            );
          } catch (e) {
            setExcerpt(String(e));
          }
        }}
      >
        <FileText />
        {doc.title}
      </button>
      {excerpt && <p>{excerpt}</p>}
    </div>
  );
}
function Documents({ card = "" }: { card?: string }) {
  const { data, project, t, run, insert, patch, remove, detail, cards } = useTeam();
  const [edit, setEdit] = useState("");
  const [source, setSource] = useState("brain");
  const [results, setResults] = useState<Result[]>();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const docs = data.links
    .filter((l) => l.project === project.key && (!card || l.card === card))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const selected = docs.find((l) => l.key === edit);
  async function add({ title, url, documentId }: Result) {
    await insert("links", {
      title,
      url,
      documentId,
      key: uid(),
      project: project.key,
      card,
      pinned: false,
    });
  }
  return (
    <section className={"stack documents " + (card ? "" : "vault")}>
      <div className="hstack">
        <h3>
          {card
            ? t("Linked docs", "Documentos enlazados")
            : t("Docs & links", "Documentos y enlaces")}
        </h3>
        <span className="spacer" />
        <button className="outline" onClick={() => setEdit("new")}>
          <Plus />
          {t("Add link", "Añadir enlace")}
        </button>
      </div>
      {edit && (
        <form
          className="stack box"
          key={edit}
          onSubmit={(e) => {
            const get = submit(e);
            const title = get("title"),
              url = safeUrl(get("url"));
            if (!title || (!url && !selected?.documentId)) {
              setMessage(t("Use an HTTP or HTTPS link.", "Usa un enlace HTTP o HTTPS."));
              return;
            }
            void run(async () => {
              if (selected) await patch("links", selected, { title, url });
              else await add({ title, url, documentId: "" });
              setEdit("");
              setMessage("");
            });
          }}
        >
          <input
            name="title"
            defaultValue={selected?.title}
            required
            placeholder={t("Link title", "Título del enlace")}
          />
          <input
            name="url"
            type="url"
            placeholder="https://"
            defaultValue={selected?.url}
            required={!selected?.documentId}
          />
          <div className="hstack">
            <button className="primary">{t("Save link", "Guardar enlace")}</button>
            <button type="button" onClick={() => setEdit("")}>
              {t("Cancel", "Cancelar")}
            </button>
          </div>
        </form>
      )}
      {docs.map((l) => (
        <div className="hstack wrap docRow" key={l.key}>
          <div className="grow">
            <DocLink doc={l} />
            {!card && l.card && (
              <button onClick={() => detail(l.card)}>
                {cards.find((c) => c.key === l.card)?.title}
              </button>
            )}
          </div>
          <button
            aria-label={t("Pin link", "Fijar enlace")}
            aria-pressed={l.pinned}
            onClick={() => run(() => patch("links", l, { pinned: !l.pinned }))}
          >
            <Pin />
          </button>
          <button aria-label={t("Edit link", "Editar enlace")} onClick={() => setEdit(l.key)}>
            <Pencil />
          </button>
          <DeleteButton action={() => remove("links", l)} />
        </div>
      ))}
      <form
        className="hstack wrap"
        onSubmit={async (e) => {
          const query = submit(e)("q");
          if (!query) return;
          setLoading(true);
          setMessage("");
          setResults(undefined);
          try {
            setResults(await lookup(source, query));
          } catch (e) {
            setMessage(
              String(e) +
                " · " +
                t("Check Mist connections and access.", "Verifica tus conexiones y permisos."),
            );
          } finally {
            setLoading(false);
          }
        }}
      >
        <select
          aria-label={t("Source", "Origen")}
          disabled={loading}
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setResults(undefined);
          }}
        >
          <option value="brain">Company Brain</option>
          {Object.entries(cfg.connectors)
            .filter(([, v]) => v.enabled)
            .map(([key, v]) => (
              <option key={key} value={key}>
                {v.label}
              </option>
            ))}
        </select>
        <input
          className="grow"
          required
          name="q"
          placeholder={t("Search documents", "Buscar documentos")}
        />
        <button
          disabled={loading}
          className="outline"
          aria-label={t("Search documents", "Buscar documentos")}
        >
          {loading ? <RefreshCw className="spin" /> : <Search />}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
      {results &&
        (results.length ? (
          <>
            <p>
              {t(
                "Linking shares the title and reference with your team.",
                "Al enlazar compartes el título y la referencia con el equipo.",
              )}
            </p>
            {results.map((r) => (
              <div className="hstack" key={r.documentId || r.url}>
                <b className="grow">{r.title}</b>
                <button
                  className="outline"
                  disabled={docs.some((d) =>
                    r.documentId ? d.documentId === r.documentId : d.url === r.url,
                  )}
                  onClick={() => run(() => add(r))}
                >
                  <Link2 />
                  {t("Link", "Enlazar")}
                </button>
              </div>
            ))}
          </>
        ) : (
          <p>{t("No results", "Sin resultados")}</p>
        ))}
    </section>
  );
}

const css = `
.workspace {
  --paper: #fff;
  --base: #f4f6f7;
  --sub: #edf1f2;
  --line: #dfe4e7;
  --ink: #192328;
  --dim: #647078;
  --accent: var(--brand);
  --on: white;
  --danger: #bb3e32;
  --soft: color-mix(in srgb, var(--accent) 10%, var(--paper));
  --pad: clamp(20px, 2.6vw, 52px);
  --shadow: 0 1px 2px #1222310a, 0 3px 8px #12223104;
  --tint: 8%;
  --mix: #171921;
  min-height: 100dvh;
  color: var(--ink);
  background: var(--base);
  font:
    550 14px/1.5 Manrope,
    system-ui,
    sans-serif;
  letter-spacing: -0.012em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.dark .workspace {
  --paper: #1f2328;
  --base: #14171a;
  --sub: #2a3036;
  --line: #343c42;
  --ink: #f0f3f5;
  --dim: #a9b3bc;
  --accent: color-mix(in srgb, var(--brand), #c0ffe8 68%);
  --on: #0e2e24;
  --danger: #ff9089;
  --shadow: 0 1px 3px #0002;
  --tint: 18%;
  --mix: white;
}
.workspace :where(button, a, input, textarea, select) {
  transition:
    background 0.16s,
    border-color 0.16s,
    color 0.16s;
  min-width: 0;
}
.workspace :where(input, textarea, select) {
  font-size: 14px;
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 8px 11px;
  min-height: 38px;
  width: 100%;
  font-weight: 550;
}
.workspace input[type="checkbox"] {
  width: 16px;
  height: 16px;
  min-height: 0;
  flex: none;
  accent-color: var(--brand);
  cursor: pointer;
}
.workspace input[type="color"] {
  padding: 3px;
}
.workspace :is(select, summary) {
  cursor: pointer;
}
.workspace select {
  width: auto;
  max-width: 100%;
}
.workspace textarea {
  resize: vertical;
}
.workspace :where(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.workspace :where(h1, h2, h3) {
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.035em;
}
.workspace h1 {
  font-size: 30px;
}
.workspace h2 {
  font-size: 22px;
}
.workspace h3 {
  font-size: 16px;
}
.workspace small,
.muted {
  font-size: 12px;
  color: var(--dim);
  font-weight: 550;
}
.workspace small {
  display: block;
}
.workspace
  :where(button, a, .hstack, .faces, .symbol, .due, .avatar, .label, .priority, .status, .count) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}
.workspace :where(button, a) {
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 650;
  min-height: 34px;
  text-decoration: none;
  color: inherit;
}
.workspace :where(a) {
  color: var(--accent);
  text-align: left;
}
.workspace :where(button:not(:disabled):hover, a:hover) {
  background: var(--sub);
}
.workspace button[aria-pressed="true"] {
  color: var(--accent);
  background: var(--soft);
}
.workspace :where(button:disabled) {
  opacity: 0.65;
}
.workspace :where(.lucide) {
  width: 17px;
  height: 17px;
  flex: none;
  stroke-width: 1.9;
}
.workspace .mini {
  color: var(--dim);
  width: 28px;
  height: 28px;
  min-height: 0;
  padding: 0;
  flex: none;
}
.workspace .outline,
.finder {
  border: 1px solid var(--line);
  background: var(--paper);
  box-shadow: 0 1px 2px #12223106;
}
.workspace .outline:hover {
  border-color: var(--dim);
}
.workspace .primary {
  background: var(--accent);
  color: var(--on);
  padding: 9px 15px;
  box-shadow: 0 1px 2px #12223112;
}
.workspace .primary:hover {
  background: color-mix(in srgb, var(--accent), black 12%);
}
.hstack {
  display: flex;
  justify-content: flex-start;
  gap: 10px;
  min-width: 0;
}
.wrap {
  flex-wrap: wrap;
}
.spacer {
  flex: 1;
}
.grow {
  flex: 1 1 150px;
}
.stack,
.blank {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.blank {
  padding: 96px 20px;
  align-items: center;
}
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.bar {
  width: 1px;
  height: 21px;
  background: var(--line);
  margin: 0 9px;
}
/* Workspace navigation and project identity */
.workspace header {
  padding: 0 var(--pad);
  background: var(--paper);
  height: 66px;
  border-bottom: 1px solid var(--line);
  gap: 4px;
}
.logo {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.055em;
  gap: 9px;
  margin-right: 10px;
}
.logo svg {
  color: var(--accent);
  width: 29px;
  height: 29px;
}
.workspace header .newProject {
  border: 1px solid var(--line);
  width: 23px;
  height: 23px;
  border-radius: 6px;
}
.workspace header .newProject svg {
  width: 14px;
}
.workspace header .viewer {
  padding-right: 0;
}
.avatar {
  width: 27px;
  height: 27px;
  flex: none;
  overflow: hidden;
  background: var(--sub);
  font-size: 11px;
  font-weight: 800;
  border-radius: 100%;
  color: var(--ink);
}
.avatar > svg {
  width: 100%;
  height: 100%;
}
.viewer .avatar {
  width: 32px;
  height: 32px;
}
.faces {
  gap: 0;
  flex: none;
}
.faces .avatar {
  box-shadow: 0 0 0 2px var(--paper);
}
.faces .avatar + .avatar {
  margin-left: -6px;
}
.team .avatar {
  width: 32px;
  height: 32px;
}
.projectBar {
  background: var(--paper);
  padding: 0 var(--pad);
  border-bottom: 1px solid var(--line);
}
.projectTitle {
  padding: 26px 0 14px;
  gap: 13px;
}
.projectTitle h1 {
  max-width: 50%;
}
.symbol {
  font: 500 34px/1 system-ui;
  border-radius: 12px;
  width: 44px;
  height: 44px;
  flex: none;
  color: white;
  overflow: hidden;
}
.status,
.label,
.priority {
  width: fit-content;
  line-height: 1.4;
}
.status,
.label {
  color: color-mix(in srgb, var(--tone) 75%, var(--mix));
  background: color-mix(in srgb, var(--tone) var(--tint), var(--paper));
  font-weight: 750;
}
.status {
  border-radius: 16px;
  font-size: 12px;
  padding: 4px 10px;
  white-space: nowrap;
  --tone: #149468;
}
.status i {
  height: 7px;
  width: 7px;
  border-radius: 50%;
  background: var(--tone);
}
.s1 {
  --tone: #df7231;
}
.s2 {
  --tone: #7e8492;
}
.s3 {
  --tone: #5471de;
}
.progressGroup {
  gap: 5px;
  font-size: 13px;
}
.workspace progress {
  height: 7px;
  width: 115px;
  overflow: hidden;
  border-radius: 10px;
  margin-right: 6px;
  appearance: none;
  background: var(--sub);
  accent-color: var(--accent);
}
.workspace progress::-webkit-progress-bar {
  background: var(--sub);
}
.workspace progress::-webkit-progress-value {
  background: var(--accent);
  border-radius: 10px;
}
.workspace nav,
.switcher {
  display: flex;
  gap: 25px;
  overflow-x: auto;
  scrollbar-width: none;
}
.workspace nav button {
  border-radius: 0;
  white-space: nowrap;
  flex: none;
  font-size: 14px;
  font-weight: 650;
  color: var(--dim);
  padding: 13px 2px 15px;
  border-bottom: 2px solid transparent;
  gap: 8px;
}
.workspace nav button[aria-pressed="true"],
.workspace nav button:hover {
  color: var(--accent);
  background: none;
  border-color: var(--accent);
}
.tools {
  padding: 21px var(--pad) 13px;
  gap: 10px;
}
.tools button {
  min-height: 38px;
  padding: 7px 13px;
}
.finder {
  padding: 0 12px;
  width: 250px;
  border-radius: 8px;
  gap: 8px;
  color: var(--dim);
}
.finder input {
  background: none;
  border: none;
  padding: 0;
  font-size: 13px;
  min-height: 36px;
  color: var(--ink);
  outline: none;
}
.finder:focus-within {
  border-color: var(--accent);
}
.workspace .noMatches {
  margin-left: var(--pad);
  color: var(--accent);
}
.switcher {
  display: none;
}
/* Board and cards */
.board {
  padding: 0 var(--pad) 40px;
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(226px, 1fr));
  gap: 17px;
  overflow-x: auto;
}
.lane {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  border-radius: 12px;
  min-height: 50vh;
}
.lane.over {
  background: var(--soft);
  outline: 2px dashed var(--accent);
  outline-offset: 4px;
}
.laneTitle {
  gap: 7px;
  padding: 6px 1px 0 3px;
}
.laneTitle h3 {
  font-size: 15px;
  font-weight: 760;
  letter-spacing: -0.02em;
}
.laneTitle .mini + .mini {
  margin-left: -8px;
}
.count {
  color: var(--dim);
  font-size: 12px;
  line-height: 21px;
  font-weight: 700;
  background: color-mix(in srgb, var(--dim) 9%, transparent);
  border-radius: 7px;
  min-width: 21px;
  padding: 0 5px;
}
.stage {
  stroke-width: 2.4;
  width: 17px;
  height: 17px;
}
.stage0 {
  color: #8b929b;
}
.stage1 {
  color: #5087d5;
}
.stage2 {
  color: #e3972c;
}
.stage3 {
  color: #976ad3;
}
.stage4 {
  color: #26a47b;
}
.tile,
.box,
.listRow,
.calendar,
.docRow {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: var(--shadow);
}
.box {
  padding: 18px;
}
.box:not(.stack) {
  display: grid;
  gap: 10px;
}
.tile {
  position: relative;
  transition:
    box-shadow 0.18s,
    border-color 0.18s;
}
.tile:hover {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--line));
  box-shadow: 0 3px 11px #1026230e;
}
.workspace .openTile {
  display: flex;
  text-align: left;
  flex-direction: column;
  align-items: stretch;
  gap: 11px;
  padding: 15px;
  width: 100%;
  border-radius: 12px;
  background: transparent;
  cursor: pointer;
}
.art {
  width: 100%;
  aspect-ratio: 2.42;
  border-radius: 7px;
  display: block;
}
.openTile .art {
  margin: -6px -6px 2px;
  width: calc(100% + 12px);
  max-width: none;
}
.labels {
  gap: 7px;
  flex-wrap: wrap;
  padding-right: 18px;
}
.label {
  border-radius: 5px;
  font-size: 11px;
  letter-spacing: 0.005em;
  padding: 3px 8px;
  --tone: #9656ce;
  --tint: 13%;
}
.dark .label,
.dark .status {
  --tint: 23%;
  color: color-mix(in srgb, var(--tone), white 50%);
}
.hue1 {
  --tone: #347ac4;
}
.hue2 {
  --tone: #248878;
}
.hue3 {
  --tone: #d76639;
}
.hue4 {
  --tone: #c84d87;
}
.hue5 {
  --tone: #87752c;
}
.priority {
  gap: 2px;
  color: var(--dim);
  font-size: 11px;
  font-weight: 650;
  background: var(--base);
  padding: 3px 7px;
  border-radius: 6px;
}
.priority i {
  background: currentColor;
  width: 2.7px;
  height: 5px;
  align-self: flex-end;
  margin-bottom: 2px;
  border-radius: 1px;
}
.priority i + i {
  height: 8px;
}
.priority i + i + i {
  height: 11px;
  margin-right: 3px;
}
.High i {
  color: #da5b44;
}
.Medium i {
  color: #dc972a;
}
.Low i {
  color: #4891cd;
}
.Medium i:last-child,
.Low i + i {
  background: var(--line);
}
.tileTitle {
  font-size: 15px;
  font-weight: 750;
  letter-spacing: -0.018em;
  line-height: 1.44;
}
.tileTitle svg {
  display: inline;
  vertical-align: -3px;
  color: #28a47a;
  margin-right: 6px;
}
.meta {
  font-weight: 600;
  gap: 11px;
  color: var(--dim);
  margin-top: 6px;
  flex-wrap: wrap;
}
.meta > span,
.due {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}
.meta .faces {
  gap: 0;
}
.meta .avatar {
  width: 25px;
  height: 25px;
}
.meta .avatar + .avatar {
  margin-left: -6px;
}
.meta .lucide,
.due .lucide {
  width: 14px;
  height: 14px;
}
.due {
  white-space: nowrap;
  color: var(--dim);
}
.late,
.workspace .danger {
  color: var(--danger);
}
.workspace .quick {
  color: var(--dim);
  justify-content: flex-start;
  gap: 8px;
  padding-left: 9px;
}
.move.compact {
  position: absolute;
  right: 7px;
  top: 11px;
  color: var(--dim);
  display: grid;
  place-items: center;
  width: 29px;
  height: 29px;
  border-radius: 7px;
  background: var(--paper);
}
.tile:has(.art) .compact {
  top: 15px;
  right: 15px;
}
.compact .lucide {
  width: 15px;
  height: 15px;
}
.compact:hover,
.compact:focus-within {
  background: var(--soft);
  color: var(--accent);
  outline: 1px solid var(--accent);
}
.compact select {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  min-height: 0;
  opacity: 0;
}
/* List and calendar */
.page {
  margin: auto;
  padding: 16px var(--pad) 60px;
}
.page select,
.move select {
  font-size: 13px;
  padding: 6px 9px;
}
.page label:not(.hstack) > select {
  margin-left: 8px;
}
.listGroup {
  margin-top: 24px;
}
.listGroup h3 {
  margin-bottom: 9px;
}
.listRow {
  border-radius: 0;
  padding: 6px 12px;
  display: grid;
  align-items: center;
  grid-template-columns: minmax(175px, 3fr) 1fr 100px 90px 120px 155px;
  gap: 10px;
  border-bottom: none;
  box-shadow: none;
}
.listRow:last-child {
  border-bottom: 1px solid var(--line);
  border-radius: 0 0 10px 10px;
}
.listGroup h3 + .listRow {
  border-radius: 10px 10px 0 0;
}
.listRow .textButton {
  padding: 3px;
  text-align: left;
}
.listRow .faces {
  justify-content: start;
}
.calBar {
  margin-bottom: 18px;
}
.calendar {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  overflow: hidden;
}
.calendar > b,
.day {
  padding: 10px;
  border-right: 1px solid var(--line);
}
.calendar > b {
  text-align: center;
  color: var(--dim);
  font-size: 12px;
}
.day {
  min-height: 99px;
  border-top: 1px solid var(--line);
  font-size: 12px;
  font-weight: 700;
}
.day small {
  display: none;
}
.outside {
  background: var(--base);
  color: var(--dim);
}
.today > span {
  border-radius: 20px;
  background: var(--accent);
  color: var(--on);
  padding: 3px 6px;
}
.weekly .day {
  min-height: 300px;
}
.day button {
  justify-content: start;
  text-align: left;
  width: 100%;
  margin-top: 6px;
  font-size: 12px;
  padding: 5px 8px;
  min-height: 26px;
  border-radius: 5px;
  background: var(--soft);
  color: var(--accent);
}
.day button.milestone {
  background: color-mix(in srgb, #fbb039 20%, var(--paper));
  color: var(--ink);
}
.day button:hover {
  outline: 1px solid currentColor;
}
.workspace details {
  margin-top: 16px;
}
/* Editors, threads and project hub */
.workspace dialog {
  padding: 0;
  background: var(--paper);
  color: var(--ink);
  width: min(460px, 94vw);
  max-width: 100%;
  max-height: 92dvh;
  border-radius: 16px;
  box-shadow: 0 18px 70px #0f172a38;
  overscroll-behavior: contain;
}
body:has(dialog[open]) {
  overflow: hidden;
}
.workspace dialog::backdrop {
  background: rgba(14, 26, 32, 0.38);
  backdrop-filter: blur(2px);
}
.workspace .drawer {
  margin: 0 0 0 auto;
  max-height: 100dvh;
  height: 100dvh;
  width: min(570px, 100vw);
  border-radius: 0;
}
.dialogInner {
  min-height: 100%;
}
.dialogInner > .stack {
  padding: 22px;
}
.dialogTop {
  padding: 12px 18px 12px 22px;
  border-bottom: 1px solid var(--line);
  position: sticky;
  top: 0;
  background: var(--paper);
  z-index: 2;
}
.drawer .art {
  aspect-ratio: 3.5;
}
.dialogInner label,
.workspace legend,
.hub label {
  font-size: 13px;
  font-weight: 700;
}
.workspace legend {
  margin-bottom: 10px;
}
.workspace fieldset {
  padding: 0;
  min-width: 0;
  margin: 0;
}
.dialogInner label:not(.hstack) > :is(input, select, textarea),
.hub label:not(.hstack) textarea {
  margin-top: 6px;
  display: block;
  width: 100%;
}
.projectLink {
  flex: 1;
  justify-content: flex-start;
  text-align: left;
}
.projectLink .symbol {
  width: 35px;
  height: 35px;
  font-size: 24px;
  border-radius: 9px;
}
.workspace .warning {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  gap: 8px;
  background: var(--paper);
  color: var(--danger);
  box-shadow: var(--shadow);
  position: sticky;
  top: 60px;
  z-index: 4;
}
.workspace > .warning {
  position: fixed;
  bottom: 20px;
  top: auto;
  left: 20px;
  max-width: calc(100vw - 40px);
  border: 1px solid var(--danger);
  border-radius: 12px;
}
.rich {
  white-space: pre-wrap;
  line-height: 1.7;
  font-weight: 500;
}
.step {
  justify-content: space-between;
  margin-bottom: 3px;
}
.step label {
  font-weight: 550;
  flex: 1;
}
.step s {
  color: var(--dim);
}
.hub {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 40px;
  max-width: 1180px;
  padding-top: 32px;
}
.hub aside h3 {
  line-height: 38px;
}
.update {
  padding: 24px;
}
.update > .hstack {
  gap: 5px;
}
.byline {
  font-size: 13px;
  flex-wrap: wrap;
  gap: 8px;
}
.byline button,
.note button,
.update > .hstack button,
.step button,
.docRow button {
  min-height: 28px;
  padding: 4px 6px;
}
.note button,
.step button {
  font-size: 12px;
  color: var(--dim);
}
.note .lucide,
.step .lucide {
  width: 14px;
  height: 14px;
}
.thread,
.documents {
  border-top: 1px solid var(--line);
  padding-top: 14px;
}
.thread form {
  margin-top: 12px;
}
.note {
  margin-top: 12px;
  font-size: 13px;
}
.note .rich {
  margin: 3px 0;
}
.nested {
  margin-left: 12px;
  border-left: 2px solid var(--line);
  padding-left: 12px;
}
.vault {
  max-width: 840px;
  margin: 16px auto;
  border: none;
}
.docRow {
  gap: 4px;
  padding: 8px;
}
.spin {
  animation: rotating 1s linear infinite;
}
@keyframes rotating {
  to {
    transform: rotate(360deg);
  }
}
/* Compact screens and phone column switching */
@media (max-width: 1150px) {
  .board {
    gap: 12px;
    grid-template-columns: repeat(var(--columns), minmax(206px, 1fr));
  }
  .workspace .openTile {
    padding: 13px;
  }
  .meta {
    gap: 7px;
  }
  .projectTitle {
    gap: 9px;
  }
  .workspace nav {
    gap: 16px;
  }
  .wide {
    display: none !important;
  }
  .listRow {
    grid-template-columns: minmax(175px, 3fr) 1fr 80px 80px 75px 136px;
  }
}
@media (max-width: 900px) {
  .projectTitle {
    flex-wrap: wrap;
  }
  .projectTitle .team,
  .projectTitle .bar {
    display: none;
  }
  .tools {
    flex-wrap: wrap;
  }
  .tools button {
    padding: 8px 10px;
  }
  .finder {
    flex: 1;
    width: auto;
    min-width: 170px;
  }
  .tools .spacer {
    display: none;
  }
  .listRow {
    grid-template-columns: repeat(3, 1fr);
    padding: 12px;
  }
  .hub {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .hub aside {
    display: none;
  }
  .workspace nav button {
    padding-inline: 0;
  }
  .calendar:not(.weekly) .vacant:not(.today) {
    display: none;
  }
  .calendar {
    display: block;
  }
  .calendar > b {
    display: none;
  }
  .calendar .day {
    min-height: 0;
  }
  .day small {
    display: inline;
  }
}
@media (max-width: 680px) {
  .workspace {
    --pad: 16px;
  }
  .workspace header {
    height: 56px;
    gap: 0;
  }
  .logo span,
  .workspace header .language svg,
  .workspace header .newProject,
  .workspace header .bar {
    display: none;
  }
  .workspace header button {
    padding: 8px;
    min-height: 42px;
  }
  .workspace header .lucide {
    width: 18px;
    height: 18px;
  }
  .workspace header .viewer {
    padding-left: 6px;
  }
  .workspace header .language {
    font-size: 12px;
  }
  .workspace header .viewer .avatar {
    width: 29px;
    height: 29px;
  }
  .projectTitle {
    padding: 19px 0 8px;
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 11px;
  }
  .projectTitle h1 {
    font-size: 23px;
    max-width: 100%;
  }
  .projectTitle .symbol {
    width: 34px;
    height: 34px;
    font-size: 25px;
    border-radius: 9px;
  }
  .projectTitle .status {
    grid-area: 2/1/3/3;
    justify-self: start;
  }
  .projectTitle .progressGroup {
    grid-area: 2/2/3/4;
    justify-self: end;
  }
  .projectTitle progress {
    width: 70px;
  }
  .projectTitle .spacer {
    display: none;
  }
  .workspace nav {
    gap: 19px;
  }
  .workspace nav button {
    font-size: 13px;
    padding: 10px 0 12px;
    gap: 6px;
  }
  .tools {
    gap: 8px;
    padding: 15px var(--pad) 6px;
  }
  .tools .finder {
    flex-basis: 100%;
    order: -1;
  }
  .tools button {
    flex: 1;
    min-height: 40px;
    padding: 7px;
    white-space: nowrap;
    gap: 5px;
  }
  .tools button:has(span) {
    flex: 0 0 40px;
  }
  .tools button > span {
    display: none;
  }
  .switcher {
    display: flex;
    gap: 6px;
    padding: 8px var(--pad) 11px;
  }
  .switcher button {
    white-space: nowrap;
    flex: none;
    border: 1px solid var(--line);
    border-radius: 20px;
    background: var(--paper);
    font-size: 12px;
    min-height: 36px;
    padding: 6px 11px;
  }
  .switcher button[aria-pressed="true"] {
    border-color: var(--accent);
  }
  .switcher .stage {
    width: 15px;
    height: 15px;
  }
  .board {
    display: block;
    overflow: visible;
  }
  .lane:not(.chosen) {
    display: none;
  }
  .lane {
    gap: 11px;
  }
  .laneTitle {
    padding: 1px 0;
  }
  .laneTitle .mini {
    width: 37px;
    height: 34px;
  }
  .workspace .openTile {
    padding: 16px;
    gap: 10px;
  }
  .move.compact {
    width: 37px;
    height: 37px;
    top: 7px;
  }
  .meta {
    gap: 13px;
    margin-top: 3px;
  }
  .tileTitle {
    font-size: 16px;
  }
  .meta .avatar {
    width: 28px;
    height: 28px;
  }
  .listRow {
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .listRow > .hstack:first-child {
    grid-column: 1/-1;
  }
  .listRow .move select {
    width: 100%;
  }
  .hub {
    padding-top: 16px;
  }
  .update,
  .dialogInner > .stack {
    padding: 16px;
  }
  .pair {
    gap: 9px;
  }
  .dialogInner .pair .avatar {
    display: none;
  }
  .dialogInner label.hstack {
    gap: 6px;
  }
  .dialogInner .art {
    aspect-ratio: 3;
  }
  .workspace .byline {
    gap: 5px;
  }
  .workspace .byline small {
    font-size: 11px;
  }
  .workspace .note button {
    min-height: 34px;
  }
  .workspace .calendar {
    border-top: none;
  }
  .workspace .calBar h2 {
    font-size: 18px;
  }
  .projectLink {
    flex-wrap: wrap;
  }
  .docRow .grow {
    flex-basis: 130px;
  }
}
`;
