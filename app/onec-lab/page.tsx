"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Boxes,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Database,
  GitBranch,
  Layers3,
  Lightbulb,
  RotateCcw,
  Search,
  ShieldCheck,
  Warehouse,
} from "lucide-react";

type Module = {
  id: string;
  phase: string;
  title: string;
  subtitle: string;
  outcome: string;
  tasks: string[];
  concepts: string[];
  checkpoint: string;
  automation: string;
  manualFocus: string;
};

const modules: Module[] = [
  {
    id: "brief",
    phase: "00",
    title: "Read the incident, not the code",
    subtitle: "Turn a vague complaint into a testable business rule.",
    outcome: "A written rule for how one customer order may consume stock from two warehouses.",
    tasks: [
      "Record the facts: Warehouse A has 3 units; Warehouse B has 10; the order requests 5.",
      "Ask whether one order may be split across warehouses, or must ship from one warehouse.",
      "Ask whether warehouse priority, delivery cost, reservation, or freshness changes the choice.",
      "Write down what the operator should see before posting the order.",
    ],
    concepts: ["Business requirement", "Acceptance criteria", "Do not guess policy from existing code"],
    checkpoint: "You can explain the expected allocation for 5 units without saying “the system should figure it out”.",
    automation: "AI can turn the interview into acceptance criteria, a decision table and an edge-case checklist.",
    manualFocus: "The owner or operator must choose the real policy: split vs single warehouse, priority, reservations and customer promise. AI must not invent this decision.",
  },
  {
    id: "map",
    phase: "01",
    title: "Map the 1C configuration",
    subtitle: "Find where products, warehouses, stock and orders actually live.",
    outcome: "A small metadata map before changing anything.",
    tasks: [
      "Open the demo infobase in Configurator and open the configuration tree.",
      "Locate Catalogs (Справочники), Documents (Документы), and Accumulation Registers (Регистры накопления).",
      "Identify the product catalogue, warehouse catalogue, stock register and customer-order document.",
      "Inspect dimensions, resources, attributes, tabular sections and document posting settings.",
      "Write down which object is the source of truth for stock. Do not assume a field named Stock is authoritative.",
    ],
    concepts: ["Infobase vs platform vs configuration", "Metadata", "Catalog references", "Register dimensions and resources"],
    checkpoint: "You can point to the object that stores stock by product AND warehouse.",
    automation: "A configuration XML / 1C:EDT project can be imported instead of hand-creating metadata; AI can map the object graph from that export.",
    manualFocus: "Open the configuration tree at least once and verify the imported objects in your installed platform version. This is orientation, not hours of data entry.",
  },
  {
    id: "model",
    phase: "02",
    title: "Build the smallest useful data model",
    subtitle: "Represent stock as a balance per product and warehouse.",
    outcome: "The model can distinguish 3 units in A from 10 units in B.",
    tasks: [
      "Create Catalog.Products (Справочник.Номенклатура) with SKU and display name.",
      "Create Catalog.Warehouses (Справочник.Склады) with a code and name.",
      "Create an accumulation register StockBalances (РегистрНакопления.ОстаткиТоваров).",
      "Use dimensions Product and Warehouse; use resource Quantity.",
      "Create a GoodsReceipt document that increases the register when posted.",
      "Seed the same demo product into both warehouses: 3 units in A and 10 in B.",
    ],
    concepts: ["Accumulation register", "Dimensions = how balances are separated", "Resources = what is accumulated", "Posting movements"],
    checkpoint: "A stock query grouped by product and warehouse returns A = 3 and B = 10, not just total = 13.",
    automation: "The target is one importable XML / EDT starter configuration plus a fixture loader that seeds product, warehouses, receipts and the 3 / 10 balances. Those package files are not bundled in this first draft yet.",
    manualFocus: "Review the dimensions and resource once, then confirm the imported test balances inside 1C. No need to create every metadata object by hand once the starter package exists.",
  },
  {
    id: "reproduce",
    phase: "03",
    title: "Reproduce the broken order",
    subtitle: "Make the bug happen on purpose, then capture evidence.",
    outcome: "A repeatable test showing why “total stock = 13” is not enough.",
    tasks: [
      "Create a CustomerOrder document with one product line and quantity 5.",
      "Add a Warehouse field to the order header and default it to Warehouse A.",
      "In the deliberately broken posting handler, write an expense movement of 5 from the selected warehouse without checking its available balance.",
      "Post the order and inspect register balances by warehouse.",
      "Capture the negative balance in A and untouched stock in B.",
    ],
    concepts: ["Document lifecycle", "Posting handler", "Expense movement", "Reproduction before repair"],
    checkpoint: "You can reproduce A = -2 and B = 10 from a clean starting state.",
    automation: "Import the deliberately broken configuration variant and reset fixtures with a script; a BSL test can verify the resulting balances.",
    manualFocus: "Post the first sample order yourself so you can see the 1C document lifecycle and movement records. Later repetitions can be scripted.",
  },
  {
    id: "debug",
    phase: "04",
    title: "Trace the decision",
    subtitle: "Follow data from the form to the register movement.",
    outcome: "A root-cause note that names the exact layer and faulty assumption.",
    tasks: [
      "Inspect the order form: where does the selected warehouse come from?",
      "Inspect the document object module and posting event handler.",
      "Find the query that reads stock. Does it filter by warehouse, or aggregate across all warehouses?",
      "Inspect the movement set: which warehouse reference is written to the expense movement?",
      "Compare the query result, the chosen warehouse and the final register balance.",
      "Check whether the form, server handler and register all use the same product reference.",
    ],
    concepts: ["Client vs server code", "Query parameters", "Posting event", "Debugger and call stack"],
    checkpoint: "You can explain why the app accepted the order and exactly where the wrong warehouse was chosen.",
    automation: "AI can statically trace XML metadata, BSL procedures, queries and register references, then prepare a source map and likely call path.",
    manualFocus: "Runtime breakpoints and observing actual values in the 1C debugger remain hands-on when static analysis cannot prove what happened at runtime.",
  },
  {
    id: "fix",
    phase: "05",
    title: "Fix the business rule",
    subtitle: "Choose one policy explicitly; implement it; never silently invent it.",
    outcome: "A deterministic allocation with a useful operator-facing explanation.",
    tasks: [
      "Choose a policy: single warehouse, split allocation, or preferred warehouse with fallback.",
      "Validate available stock at posting time on the server, not only in the form.",
      "For split allocation, create one allocation row per warehouse and write matching register movements.",
      "If stock is insufficient, reject posting with a message showing requested and available quantities.",
      "Make posting idempotent: reposting must not consume stock twice; unposting must reverse movements.",
    ],
    concepts: ["Business invariant", "Server-side validation", "Atomic posting", "Idempotency", "Compensating movements"],
    checkpoint: "The same order produces the same allocation every time and never creates an unexplained negative balance.",
    automation: "Generate the BSL changes as a patch or updated XML / EDT project, import them into the disposable infobase, and run the regression suite.",
    manualFocus: "Approve the business policy and review the diff. Concurrency and locking behaviour must be verified on the actual 1C platform version.",
  },
  {
    id: "verify",
    phase: "06",
    title: "Prove the fix with edge cases",
    subtitle: "A happy-path demo is not a regression suite.",
    outcome: "A compact acceptance matrix that another person can run.",
    tasks: [
      "Order 5 with A = 3 and B = 10.",
      "Order exactly 13, then order 14.",
      "Order 0, a negative quantity, and a fractional quantity if the unit allows it.",
      "Try two lines for the same product, two products, and a disabled warehouse.",
      "Post twice, unpost, then post again. Confirm balances each time.",
      "Try two users posting competing orders against the same remaining stock.",
    ],
    concepts: ["Boundary tests", "Concurrency", "Transactions", "Reposting", "Auditability"],
    checkpoint: "Every test has an expected allocation or a precise rejection reason.",
    automation: "Turn the acceptance matrix into a repeatable BSL test runner that resets fixtures, posts cases and asserts balances. Most happy-path and boundary cases should need no clicking.",
    manualFocus: "Review failures and perform at least one real two-session concurrency check on the target platform; do not treat a mocked test as proof of locking.",
  },
  {
    id: "integrate",
    phase: "07",
    title: "Expose the repaired system safely",
    subtitle: "Only after the 1C business logic is trustworthy.",
    outcome: "A read-only stock endpoint and a tested integration contract.",
    tasks: [
      "Publish the demo infobase to a local web server only after the internal workflow works.",
      "Expose stock balances through OData or a narrow HTTP service.",
      "Return product, warehouse, available quantity and a stable reference — not just a display name.",
      "Connect the existing TypeScript client to the demo endpoint and validate the response.",
      "Keep credentials server-side; do not put 1C passwords in browser code or public environment variables.",
    ],
    concepts: ["OData", "HTTP services", "Authentication", "Stable references", "Contract tests"],
    checkpoint: "A local Node/TypeScript smoke test can read the same warehouse balances shown in 1C.",
    automation: "Service metadata can travel in the XML / EDT import; a Node / TypeScript smoke test can continuously verify the OData contract.",
    manualFocus: "Publishing the infobase and configuring local credentials / access must be checked in the actual environment. Never expose credentials in browser code.",
  },
  {
    id: "ai",
    phase: "08",
    title: "Make the configuration AI-debuggable",
    subtitle: "Turn a mysterious client infobase into inspectable engineering artefacts.",
    outcome: "A repeatable, reviewable AI-assisted diagnosis workflow.",
    tasks: [
      "Create a backup and export the configuration to XML using a development copy.",
      "Keep the export and BSL modules in a Git branch; never commit customer data or secrets.",
      "Ask an AI agent to map metadata references, posting handlers, queries and register movements.",
      "Require file paths, object names and evidence for every diagnosis; reject guesses.",
      "Ask for a minimal patch plus regression tests, review the diff, then import into a disposable test infobase.",
      "Run the acceptance matrix before considering deployment.",
    ],
    concepts: ["1C:EDT / XML export", "BSL", "Git diffs", "AI code review", "Sandbox-first changes"],
    checkpoint: "Another engineer can reproduce the diagnosis from the exported configuration and test data.",
    automation: "Export XML / EDT, version it in Git, generate a metadata map and ask AI to trace the posting path, propose a patch and draft tests.",
    manualFocus: "A human reviews evidence and the diff, imports into a disposable infobase, and signs off after the acceptance suite passes. Production deployment is never an AI-only step.",
  },
];

const policies = [
  {
    id: "single" as const,
    label: "Single selected warehouse (A)",
    description: "The operator selected A. If A cannot fulfil all 5, reject; do not silently switch warehouses.",
  },
  {
    id: "split" as const,
    label: "Split across warehouses",
    description: "Use A first, then fulfil the remainder from B.",
  },
  {
    id: "preferred" as const,
    label: "Preferred with fallback",
    description: "Try A first; if A cannot fulfil all 5, use B for the whole line.",
  },
];

type Policy = (typeof policies)[number]["id"];

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-emerald-900/60 bg-[#07130f]/90 shadow-[0_12px_50px_rgba(0,0,0,.25)] ${className}`}>{children}</section>;
}

function SectionTitle({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="mb-5">
      <p className="font-mono text-xs uppercase tracking-[.22em] text-emerald-400/70">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">{description}</p>
    </div>
  );
}

export default function OneCWarehouseLabPage() {
  const [activeId, setActiveId] = useState(modules[0].id);
  const [completed, setCompleted] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(5);
  const [stockA, setStockA] = useState(3);
  const [stockB, setStockB] = useState(10);
  const [policy, setPolicy] = useState<Policy>("split");
  const [showHint, setShowHint] = useState(false);
  const [aiCopied, setAiCopied] = useState(false);

  const activeIndex = modules.findIndex((item) => item.id === activeId);
  const active = modules[activeIndex];
  const progress = Math.round((completed.length / modules.length) * 100);

  const allocation = useMemo(() => {
    let a = 0;
    let b = 0;
    let error = "";

    if (policy === "single") {
      if (stockA >= quantity) a = quantity;
      else error = `Selected warehouse A cannot fulfil ${quantity}. A has ${stockA}; B has ${stockB}, but B was not selected.`;
    } else if (policy === "split") {
      a = Math.min(stockA, quantity);
      b = Math.min(stockB, quantity - a);
      if (a + b < quantity) error = `Short by ${quantity - a - b}. Total available: ${stockA + stockB}.`;
    } else {
      if (stockA >= quantity) a = quantity;
      else if (stockB >= quantity) b = quantity;
      else error = `Neither preferred A nor fallback B can fulfil the whole line.`;
    }

    return { a, b, error, fulfilled: a + b, remainingA: stockA - a, remainingB: stockB - b };
  }, [policy, quantity, stockA, stockB]);

  const copyAiHelpPrompt = async () => {
    const prompt = [
      "Act as my patient, technically rigorous 1C mentor. I am learning by doing. Explain the CURRENT mission step-by-step, in plain language, without skipping the underlying concepts.",
      "",
      `Current mission: ${active.phase} — ${active.title}`,
      `Mission goal: ${active.outcome}`,
      `Tasks in this mission:\n${active.tasks.map((task, index) => `${index + 1}. ${task}`).join("\n")}`,
      `Concepts: ${active.concepts.join(", ")}`,
      `Exit checkpoint: ${active.checkpoint}`,
      "",
      "Automation-first constraint: identify what can be done by importing a configuration XML / 1C:EDT project, running a BSL or CSV fixture loader, generating a patch, or running automated tests. Clearly separate those actions from genuinely manual work.",
      "Do not assume my 1C platform version or edition. Flag version-specific details instead of guessing. When a task can be automated, provide the import/script artefact or exact next step to create it.",
      "Teach only the current step first: give exact clicks or commands, explain why they matter, and tell me what result I should see. Keep the next action small; wait for my result before advancing.",
      "",
      "Current demo test data:",
      `Product SRG-BR-001; Warehouse A stock=${stockA}; Warehouse B stock=${stockB}; order quantity=${quantity}.`,
      `Selected allocation policy: ${policies.find((item) => item.id === policy)?.label}.`,
      `Browser simulator output: allocate A=${allocation.a}, B=${allocation.b}, fulfilled=${allocation.fulfilled}; error=${allocation.error || "none"}.`,
      "Important: the browser simulator is illustrative and is not connected to the live 1C infobase.",
    ].join("\n");

    try {
      await navigator.clipboard.writeText(prompt);
      setAiCopied(true);
    } catch {
      setAiCopied(false);
    }
  };

  const markComplete = () => {
    setCompleted((current) => current.includes(activeId) ? current : [...current, activeId]);
  };

  const resetLab = () => {
    setCompleted([]);
    setActiveId(modules[0].id);
    setQuantity(5);
    setStockA(3);
    setStockB(10);
    setPolicy("split");
    setShowHint(false);
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#030907] pb-24 pt-24 text-slate-100">
      <div className="pointer-events-none fixed inset-0 opacity-[.12]" aria-hidden="true" style={{ backgroundImage: "linear-gradient(rgba(16,185,129,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,.16) 1px, transparent 1px)", backgroundSize: "42px 42px" }} />
      <div className="pointer-events-none fixed -left-40 top-20 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="pointer-events-none fixed -right-40 top-1/3 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400/70 transition hover:text-emerald-300">
          <ArrowLeft size={14} /> BACK TO CARTTEST
        </Link>

        <header className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[.2em] text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              1C LAB / INCIDENT SIMULATOR
            </div>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-6xl">
              THE WAREHOUSE
              <span className="block bg-gradient-to-r from-emerald-300 via-cyan-300 to-emerald-500 bg-clip-text text-transparent">THAT LIED.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              A hands-on 1C learning path. Inherit a deliberately broken demo business, investigate its configuration,
              reproduce the stock bug, fix the rule, prove the fix, then make the setup AI-debuggable.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs text-slate-400">
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">9 missions</span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">No client data</span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">Local demo infobase</span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">AI-assisted debugging</span>
            </div>
          </div>

          <Panel className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-emerald-400/70">Case file / 001</p>
                <h2 className="mt-2 text-xl font-bold text-white">ООО «Склад Онлайн»</h2>
                <p className="mt-1 text-sm text-slate-400">Two warehouses · one product · one confusing order</p>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-300"><Warehouse size={28} /></div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-black/30 p-3"><p className="text-[10px] uppercase text-slate-500">Order</p><p className="mt-1 text-2xl font-black tabular-nums">5</p><p className="text-[10px] text-slate-500">units</p></div>
              <div className="rounded-xl bg-black/30 p-3"><p className="text-[10px] uppercase text-slate-500">Warehouse A</p><p className="mt-1 text-2xl font-black tabular-nums text-amber-300">3</p><p className="text-[10px] text-slate-500">units</p></div>
              <div className="rounded-xl bg-black/30 p-3"><p className="text-[10px] uppercase text-slate-500">Warehouse B</p><p className="mt-1 text-2xl font-black tabular-nums text-emerald-300">10</p><p className="text-[10px] text-slate-500">units</p></div>
            </div>
            <div className="mt-5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Training progress</span>
              <span className="font-mono text-emerald-300">{completed.length}/{modules.length} · {progress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all" style={{ width: `${progress}%` }} /></div>
          </Panel>
        </header>

        <section className="mt-12 grid gap-8 lg:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="h-fit lg:sticky lg:top-24">
            <Panel className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-mono text-xs uppercase tracking-widest text-emerald-400/70">Mission select</p>
                <button onClick={resetLab} className="inline-flex items-center gap-1 text-[10px] text-slate-500 transition hover:text-white"><RotateCcw size={12}/> reset</button>
              </div>
              <nav className="space-y-1">
                {modules.map((item, index) => {
                  const isActive = item.id === activeId;
                  const isDone = completed.includes(item.id);
                  return (
                    <button key={item.id} onClick={() => { setActiveId(item.id); setShowHint(false); }} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${isActive ? "border border-emerald-400/30 bg-emerald-400/10" : "border border-transparent hover:bg-white/5"}`}>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs ${isDone ? "bg-emerald-400/20 text-emerald-300" : isActive ? "bg-emerald-400 text-black" : "bg-white/5 text-slate-500"}`}>{isDone ? <Check size={15}/> : item.phase}</span>
                      <span className="min-w-0 flex-1"><span className={`block truncate text-xs font-semibold ${isActive ? "text-white" : "text-slate-400"}`}>{item.title}</span><span className="mt-0.5 block text-[10px] text-slate-600">{item.subtitle}</span></span>
                      {isActive && <ChevronRight size={14} className="text-emerald-300"/>}
                    </button>
                  );
                })}
              </nav>
            </Panel>
            <p className="px-3 pt-3 text-[10px] leading-5 text-slate-600">Progress is kept in this page session only. No account or customer data is involved.</p>
          </aside>

          <div className="min-w-0 space-y-6">
            <Panel className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-300">MISSION {active.phase} / 08</span>
                <span className="text-xs text-slate-500">Estimated effort: 20–45 min</span>
              </div>
              <h2 className="mt-5 text-2xl font-bold text-white sm:text-3xl">{active.title}</h2>
              <p className="mt-2 text-slate-300">{active.subtitle}</p>
              <div className="mt-6 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300"><CheckCircle2 size={15}/> Mission outcome</div>
                <p className="mt-2 text-sm leading-6 text-slate-200">{active.outcome}</p>
              </div>

              <div className="mt-7">
                <div className="mt-6 grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-300">Automate / import</p>
                  <p className="text-xs leading-6 text-slate-200">{active.automation}</p>
                </div>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-300">Human / hands-on</p>
                  <p className="text-xs leading-6 text-slate-200">{active.manualFocus}</p>
                </div>
              </div>

              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white"><ClipboardCheck size={16} className="text-emerald-300"/> Field checklist</h3>
                <div className="space-y-3">
                  {active.tasks.map((task, index) => <div key={task} className="flex gap-3 text-sm leading-6 text-slate-300"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-emerald-500/30 font-mono text-[10px] text-emerald-400">{index + 1}</span>{task}</div>)}
                </div>
              </div>

              <div className="mt-7 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-black/25 p-4">
                  <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400"><Layers3 size={14}/> Concepts to learn</p>
                  <div className="flex flex-wrap gap-2">{active.concepts.map((concept) => <span key={concept} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-slate-300">{concept}</span>)}</div>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300"><ShieldCheck size={14}/> Exit checkpoint</p>
                  <p className="text-sm leading-6 text-slate-200">{active.checkpoint}</p>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-center gap-4"><button onClick={() => setShowHint((value) => !value)} className="inline-flex items-center gap-2 text-xs text-amber-300 transition hover:text-amber-200"><Lightbulb size={15}/>{showHint ? "Hide lab notes" : "Show lab notes"}</button><button onClick={copyAiHelpPrompt} className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20"><Code2 size={14}/>{aiCopied ? "AI request copied" : "AI help · copy current step"}</button></div>
                <div className="flex gap-2">
                  {activeIndex > 0 && <button onClick={() => setActiveId(modules[activeIndex - 1].id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">Previous</button>}
                  <button onClick={markComplete} className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-bold text-black transition hover:bg-emerald-300"><Check size={14}/>{completed.includes(activeId) ? "Completed" : "Mark mission complete"}</button>
                  {activeIndex < modules.length - 1 && <button onClick={() => setActiveId(modules[activeIndex + 1].id)} className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 px-3 py-2 text-xs text-emerald-300 hover:bg-emerald-500/10">Next <ArrowRight size={14}/></button>}
                </div>
              </div>
              {showHint && <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm leading-6 text-amber-100/80"><strong className="text-amber-200">Lab note:</strong> Keep a short investigation log: object name, module/event, query, input parameters, observed result, expected result. Do not “fix” a value in the database just to make the screen look right.</div>}
            </Panel>

            {activeId === "brief" && (
              <Panel className="p-5 sm:p-7">
                <SectionTitle eyebrow="Interactive exercise / requirements" title="What does “correct” mean?" description="There is no universally correct warehouse allocation. The owner must choose the policy. Explore the three plausible interpretations before touching 1C."/>
                <div className="grid gap-3 md:grid-cols-3">
                  {policies.map((item) => <button key={item.id} onClick={() => setPolicy(item.id)} className={`rounded-xl border p-4 text-left transition ${policy === item.id ? "border-emerald-400/50 bg-emerald-400/10" : "border-white/10 bg-black/20 hover:border-white/20"}`}><span className="block text-sm font-bold text-white">{item.label}</span><span className="mt-2 block text-xs leading-5 text-slate-400">{item.description}</span></button>)}
                </div>
                <AllocationResult policy={policy} quantity={quantity} stockA={stockA} stockB={stockB} allocation={allocation}/>
              </Panel>
            )}

            {activeId === "reproduce" && (
              <Panel className="p-5 sm:p-7">
                <SectionTitle eyebrow="Interactive exercise / reproduce" title="Watch the broken posting" description="The intentionally broken handler trusts the order header's default warehouse and writes the entire expense there. Change the order quantity and starting balances to see the failure."/>
                <StockControls quantity={quantity} stockA={stockA} stockB={stockB} setQuantity={setQuantity} setStockA={setStockA} setStockB={setStockB}/>
                <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300"><AlertTriangle size={15}/> Broken logic: always post from Warehouse A</div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Balance label="Warehouse A after posting" value={stockA - quantity} danger={stockA - quantity < 0}/>
                    <Balance label="Warehouse B after posting" value={stockB}/>
                  </div>
                  <p className="mt-3 text-sm text-rose-100/80">The system may show 13 units in total, but it posts 5 out of A, creating a balance of -2. Warehouse B is ignored.</p>
                </div>
              </Panel>
            )}

            {activeId === "fix" && (
              <Panel className="p-5 sm:p-7">
                <SectionTitle eyebrow="Interactive exercise / fix" title="Choose the allocation contract" description="Try each policy with different stock levels. Notice that “split” is a business decision, not a technical default."/>
                <StockControls quantity={quantity} stockA={stockA} stockB={stockB} setQuantity={setQuantity} setStockA={setStockA} setStockB={setStockB}/>
                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  {policies.map((item) => <button key={item.id} onClick={() => setPolicy(item.id)} className={`rounded-xl border p-4 text-left transition ${policy === item.id ? "border-emerald-400/50 bg-emerald-400/10" : "border-white/10 bg-black/20 hover:border-white/20"}`}><span className="block text-sm font-bold text-white">{item.label}</span><span className="mt-2 block text-xs leading-5 text-slate-400">{item.description}</span></button>)}
                </div>
                <AllocationResult policy={policy} quantity={quantity} stockA={stockA} stockB={stockB} allocation={allocation}/>
              </Panel>
            )}

            {activeId === "verify" && (
              <Panel className="p-5 sm:p-7">
                <SectionTitle eyebrow="Interactive exercise / test design" title="Build the acceptance matrix" description="Select a test to reveal the invariant you should verify. A real fix needs more than the original 5-unit happy path."/>
                <TestMatrix/>
              </Panel>
            )}

            {activeId === "ai" && (
              <Panel className="p-5 sm:p-7">
                <SectionTitle eyebrow="AI handoff / evidence pack" title="Give an agent something it can actually debug" description="The prompt below forces the agent to inspect evidence, distinguish hypotheses from facts, and produce a small reviewable patch."/>
                <div className="rounded-xl border border-white/10 bg-black/40 p-4 font-mono text-xs leading-6 text-emerald-100/80">
                  <p>Task: investigate warehouse stock allocation in this exported 1C configuration.</p>
                  <p>1. Map the order document, stock accumulation register, dimensions and resources.</p>
                  <p>2. Trace the form default → server posting handler → query → register movements.</p>
                  <p>3. Explain why order quantity 5 can create Warehouse A = -2 while B = 10.</p>
                  <p>4. Cite exact configuration object names and BSL procedures. Separate evidence from hypotheses.</p>
                  <p>5. Propose the smallest safe fix for this explicit policy: split A-first, then B.</p>
                  <p>6. Add tests for insufficient stock, reposting, unposting and concurrent orders.</p>
                  <p>Do not modify production data, credentials, or the source export. Return a patch proposal first.</p>
                </div>
                <button onClick={() => navigator.clipboard?.writeText("Task: investigate warehouse stock allocation in this exported 1C configuration.\n1. Map the order document, stock accumulation register, dimensions and resources.\n2. Trace the form default → server posting handler → query → register movements.\n3. Explain why order quantity 5 can create Warehouse A = -2 while B = 10.\n4. Cite exact configuration object names and BSL procedures. Separate evidence from hypotheses.\n5. Propose the smallest safe fix for this explicit policy: split A-first, then B.\n6. Add tests for insufficient stock, reposting, unposting and concurrent orders.\nDo not modify production data, credentials, or the source export. Return a patch proposal first.")} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-300"><Code2 size={14}/> Copy AI investigation prompt</button>
              </Panel>
            )}

            <Panel className="p-5 sm:p-7">
              <SectionTitle eyebrow="Reference architecture" title="What should exist in the demo configuration" description="This is the target model for the training infobase. Names are illustrative; use consistent 1C metadata names in the actual configuration."/>
              <div className="grid gap-3 sm:grid-cols-2">
                <ObjectCard icon={<Boxes size={17}/>} title="Catalogs / Справочники" lines={["Номенклатура — products / SKU","Склады — warehouses"]}/>
                <ObjectCard icon={<Database size={17}/>} title="Accumulation register / Регистр накопления" lines={["ОстаткиТоваров — type: остатки","Dimensions: Номенклатура, Склад","Resource: Количество"]}/>
                <ObjectCard icon={<ClipboardCheck size={17}/>} title="Documents / Документы" lines={["ПоступлениеТоваров — receipt movements","ЗаказКлиента — customer order","Posting creates expense movements"]}/>
                <ObjectCard icon={<GitBranch size={17}/>} title="Debug trail / Трассировка" lines={["Order form default warehouse","Posting handler and stock query","Register movements and resulting balances"]}/>
              </div>
              <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-6 text-amber-100/80">
                <strong className="text-amber-200">Important:</strong> the existing <code>docs/1c-demo-setup.md</code> builds a simpler parts catalogue and HTTP service. This lab intentionally extends that demo with warehouses, an accumulation register, receipt/order documents and a broken posting handler. The current page is a guided training plan and browser-side simulator; it does not connect to a running 1C infobase.
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="https://github.com/salavey13/carTest/blob/codex/onec-warehouse-lab-cheatsheet-20261202/docs/1c-warehouse-lab-setup.md" target="_blank" className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-300"><ClipboardCheck size={14}/> Warehouse lab build guide</Link>
                <Link href="https://github.com/salavey13/carTest/blob/main/docs/1c-demo-setup.md" target="_blank" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5"><Search size={14}/> Existing demo setup</Link>
                <Link href="https://github.com/salavey13/carTest/blob/main/docs/1c-integration-plan.md" target="_blank" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5"><GitBranch size={14}/> Integration roadmap</Link>
              </div>
            </Panel>
          </div>
        </section>

        <footer className="mt-12 border-t border-emerald-900/50 pt-6 text-center text-xs text-slate-600">
          1C LAB · TRAIN ON YOUR OWN DEMO INFOBASE · BACK UP BEFORE EVERY CONFIGURATION CHANGE
        </footer>
      </div>
    </main>
  );
}

function StockControls({ quantity, stockA, stockB, setQuantity, setStockA, setStockB }: { quantity: number; stockA: number; stockB: number; setQuantity: (value: number) => void; setStockA: (value: number) => void; setStockB: (value: number) => void }) {
  const control = (label: string, value: number, setValue: (value: number) => void, max: number) => (
    <label className="rounded-xl bg-black/25 p-3">
      <span className="flex items-center justify-between text-xs text-slate-400"><span>{label}</span><strong className="font-mono text-white">{value}</strong></span>
      <input className="mt-3 w-full accent-emerald-400" type="range" min={0} max={max} value={value} onChange={(event) => setValue(Number(event.target.value))}/>
    </label>
  );
  return <div className="grid gap-3 sm:grid-cols-3">{control("Order quantity", quantity, setQuantity, 20)}{control("Warehouse A stock", stockA, setStockA, 20)}{control("Warehouse B stock", stockB, setStockB, 20)}</div>;
}

function Balance({ label, value, danger = false }: { label: string; value: number; danger?: boolean }) {
  return <div className="rounded-xl bg-black/30 p-3"><p className="text-[10px] uppercase text-slate-500">{label}</p><p className={`mt-1 text-2xl font-black tabular-nums ${danger ? "text-rose-300" : "text-emerald-300"}`}>{value}</p></div>;
}

function AllocationResult({ policy, quantity, stockA, stockB, allocation }: { policy: Policy; quantity: number; stockA: number; stockB: number; allocation: { a: number; b: number; error: string; fulfilled: number; remainingA: number; remainingB: number } }) {
  return (
    <div className="mt-5 rounded-xl border border-emerald-500/20 bg-black/25 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wider text-emerald-300">Allocation preview</p><span className="text-[10px] text-slate-500">{policies.find((item) => item.id === policy)?.label}</span></div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Balance label="Allocate from A" value={allocation.a}/>
        <Balance label="Allocate from B" value={allocation.b}/>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
        <div className="flex h-full"><div className="bg-amber-400 transition-all" style={{ width: `${quantity ? allocation.a / quantity * 100 : 0}%` }}/><div className="bg-emerald-400 transition-all" style={{ width: `${quantity ? allocation.b / quantity * 100 : 0}%` }}/></div>
      </div>
      {allocation.error ? <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-rose-300"><AlertTriangle size={14} className="mt-0.5 shrink-0"/>{allocation.error}</p> : <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-emerald-200"><CheckCircle2 size={14} className="mt-0.5 shrink-0"/>Order fulfilled: {allocation.fulfilled}/{quantity}. Remaining stock — A: {allocation.remainingA}; B: {allocation.remainingB}.</p>}
      <p className="mt-3 text-[10px] leading-5 text-slate-500">Starting stock: A = {stockA}, B = {stockB}. This is a policy simulator, not a live 1C calculation.</p>
    </div>
  );
}

function ObjectCard({ icon, title, lines }: { icon: React.ReactNode; title: string; lines: string[] }) {
  return <div className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex items-center gap-2 text-sm font-bold text-white">{icon}{title}</div><ul className="mt-3 space-y-1.5 text-xs leading-5 text-slate-400">{lines.map((line) => <li key={line}>• {line}</li>)}</ul></div>;
}

function TestMatrix() {
  const cases = [
    { name: "Normal split", input: "A=3, B=10, order=5", expected: "A ships 3, B ships 2; balances become 0 and 8." },
    { name: "Exact total", input: "A=3, B=10, order=13", expected: "Exactly 13 can be allocated; both warehouses end at 0." },
    { name: "Insufficient total", input: "A=3, B=10, order=14", expected: "Posting is rejected; no partial movements are committed." },
    { name: "Repeated posting", input: "Post the same order twice", expected: "The second post replaces/rebuilds movements; it must not consume stock twice." },
    { name: "Unpost then repost", input: "Post → unpost → post", expected: "Unposting reverses the old movements exactly once; repost consumes once." },
    { name: "Concurrent orders", input: "Two orders each request 8 while stock is 13", expected: "Only one may reserve/post 8 if the policy forbids negative stock; the other must re-check and fail or allocate remaining 5." },
  ];
  const [open, setOpen] = useState<string[]>([cases[0].name]);
  return <div className="space-y-2">{cases.map((item) => { const expanded = open.includes(item.name); return <div key={item.name} className="overflow-hidden rounded-xl border border-white/10 bg-black/20"><button onClick={() => setOpen((current) => expanded ? current.filter((name) => name !== item.name) : [...current, item.name])} className="flex w-full items-center justify-between gap-3 p-4 text-left"><span><strong className="block text-sm text-white">{item.name}</strong><span className="mt-1 block text-xs text-slate-500">{item.input}</span></span>{expanded ? <ChevronDown size={16} className="text-emerald-300"/> : <ChevronRight size={16} className="text-slate-500"/>}</button>{expanded && <div className="border-t border-white/10 px-4 py-3 text-xs leading-6 text-emerald-100/80"><strong className="text-emerald-300">Expected invariant:</strong> {item.expected}</div>}</div>; })}</div>;
}
