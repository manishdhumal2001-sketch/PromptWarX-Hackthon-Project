import {ChangeEvent, FormEvent, useEffect, useRef, useState} from "react";
import {onAuthStateChanged, signInAnonymously, signInWithPopup, linkWithPopup, signInWithRedirect, linkWithRedirect, getRedirectResult, signInWithCredential, GoogleAuthProvider, signOut, User} from "firebase/auth";
import {collection, query, where, onSnapshot, doc, addDoc, updateDoc, deleteDoc} from "firebase/firestore";
import {
  Home, ClipboardList, History, Info, CalendarCheck, Sparkles, Loader2, Trash2,
  LogIn, LogOut, CalendarDays, Wallet, ListChecks, ShieldAlert, Bot, Printer,
  ShieldCheck, Play, Activity, Menu, X, PanelLeftClose, PanelLeftOpen, Search,
  Download, Users, Clock, ArrowRight, CheckCircle2, Bookmark,
} from "lucide-react";
import {PieChart, Pie, Cell, Tooltip, ResponsiveContainer} from "recharts";
import {motion, AnimatePresence} from "framer-motion";
import {auth, db} from "./firebase";
import {createInitialOrchestrationState, OrchestrationState, runMultiAgentWorkflow} from "./agents";
import ControlCenter from "./ControlCenter";
import AgentWorkflow from "./components/AgentWorkflow";

type Plan = {
  id: string;
  eventType: string;
  date: string;
  budget: number;
  guests: number;
  createdAt: number;
  schedule: {time: string; activity: string}[];
  budgetSplit: {category: string; amount: number}[];
  checklist: {task: string; done: boolean}[];
  risks: {risk: string; fix: string; severity: string}[];
  verdict: string;
  saved?: boolean;
};
type Page = "home" | "control" | "plans" | "history" | "about";

const TYPES = ["College Fest", "Workshop", "Birthday Party", "Conference", "Wedding", "Hackathon", "Other"];
const COLORS = ["#6941C6", "#16A36A", "#EAA23B", "#3985E8", "#E45858", "#8A7FB8"];
const SEV: Record<string, string> = {
  high: "bg-danger/10 text-danger border border-danger/20",
  medium: "bg-warn/15 text-amber-800 border border-warn/30",
  low: "bg-ok/10 text-ok border border-ok/20",
};

function exportPlanCsv(plan: Plan) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows: string[] = [
    ["Section", "Column 1", "Column 2", "Column 3"].map(esc).join(","),
    ["Overview", plan.eventType, plan.date, `Budget INR ${plan.budget} | ${plan.guests} guests`].map(esc).join(","),
    ...plan.schedule.map(s => ["Schedule", s.time, s.activity, ""].map(esc).join(",")),
    ...plan.budgetSplit.map(b => ["Budget", b.category, `INR ${b.amount}`, ""].map(esc).join(",")),
    ...plan.checklist.map(c => ["Checklist", c.done ? "Done" : "Pending", c.task, ""].map(esc).join(",")),
    ...plan.risks.map(r => ["Risk", r.severity, r.risk, r.fix].map(esc).join(",")),
  ];
  const blob = new Blob([rows.join("\n")], {type: "text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${plan.eventType.toLowerCase().replace(/\s+/g, "-")}-${plan.date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<Page>("home");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [active, setActive] = useState<Plan | null>(null);
  const [orch, setOrch] = useState<OrchestrationState>(createInitialOrchestrationState);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const formRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let unsub = () => {};
    getRedirectResult(auth)
      .catch(e => {
        if (e?.code === "auth/credential-already-in-use") {
          const cred = GoogleAuthProvider.credentialFromError(e);
          if (cred) return signInWithCredential(auth, cred);
          return signInWithRedirect(auth, new GoogleAuthProvider());
        }
        if (e?.code && e.code !== "auth/no-auth-event") {
          alert(e.message);
        }
      })
      .finally(() => {
        unsub = onAuthStateChanged(auth, u => {
          setUser(u);
          if (!u) signInAnonymously(auth).catch(console.error);
        });
      });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(query(collection(db, "plans"), where("uid", "==", user.uid)), s => {
      const list = s.docs.map(d => ({id: d.id, ...d.data()}) as Plan).sort((a, b) => b.createdAt - a.createdAt);
      setPlans(list);
      setActive(a => (a ? list.find(p => p.id === a.id) ?? null : null));
    });
  }, [user]);

  const connectGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({prompt: "select_account"});
    const currentUser = auth.currentUser;
    const startRedirect = () => currentUser?.isAnonymous
      ? linkWithRedirect(currentUser, provider)
      : signInWithRedirect(auth, provider);
    const showAuthError = (error: any) => {
      if (error?.code === "auth/popup-closed-by-user") return;
      alert(error?.code === "auth/unauthorized-domain"
        ? "Google sign-in is not enabled for this website domain in Firebase Authentication."
        : error?.code === "auth/operation-not-allowed"
          ? "Google sign-in is disabled in Firebase Authentication."
          : error?.message ?? "Google sign-in failed. Please try again.");
    };
    try {
      if (currentUser?.isAnonymous) {
        await linkWithPopup(currentUser, provider);
      } else {
        await signInWithPopup(auth, provider);
      }
    } catch (e: any) {
      try {
        if (e?.code === "auth/popup-blocked") {
          await startRedirect();
          return;
        }
        if (e?.code === "auth/credential-already-in-use") {
          const cred = GoogleAuthProvider.credentialFromError(e);
          if (cred) {
            await signInWithCredential(auth, cred);
          } else {
            await signInWithRedirect(auth, provider);
          }
          return;
        }
        showAuthError(e);
      } catch (fallbackError: any) {
        showAuthError(fallbackError);
      }
    }
  };

  const nav: [Page, string, any][] = [
    ["home", "Home", Home],
    ["control", "Agent Control Center", Activity],
    ["plans", "Saved Plans", Bookmark],
    ["history", "History", History],
    ["about", "About", Info],
  ];

  const open = (p: Plan) => { setActive(p); setPage("home"); setDrawerOpen(false); };
  const goPage = (p: Page) => { setPage(p); setDrawerOpen(false); };
  const scrollToForm = () => {
    setPage("home");
    setTimeout(() => formRef.current?.scrollIntoView({behavior: "smooth", block: "start"}), 50);
  };

  const q = search.trim().toLowerCase();
  const filteredPlans = q
    ? plans.filter(p => p.eventType.toLowerCase().includes(q) || p.date.toLowerCase().includes(q))
    : plans;

  const pageTitle = nav.find(([k]) => k === page)?.[1] ?? "Home";

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Desktop Collapsible Sidebar */}
      <aside className={`print:hidden hidden md:flex flex-col bg-white border-r border-line transition-all duration-200 shrink-0 ${collapsed ? "w-20" : "w-64"}`}>
        <div className="p-4 flex items-center justify-between border-b border-line">
          <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? "justify-center w-full" : ""}`}>
            <div className="w-9 h-9 rounded-xl bg-primary text-white grid place-items-center shrink-0 shadow-sm">
              <CalendarCheck size={20}/>
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <h1 className="font-bold text-base text-ink">The Agent Trio</h1>
                <p className="text-[11px] text-muted">AI Event Planner</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button type="button" onClick={() => setCollapsed(true)} aria-label="Collapse sidebar" className="p-1.5 rounded-lg text-muted hover:bg-bg hover:text-ink">
              <PanelLeftClose size={16}/>
            </button>
          )}
        </div>
        {collapsed && (
          <button type="button" onClick={() => setCollapsed(false)} aria-label="Expand sidebar" className="mx-auto mt-3 p-1.5 rounded-lg text-muted hover:bg-bg hover:text-ink">
            <PanelLeftOpen size={16}/>
          </button>
        )}

        <nav className="p-3 flex flex-col gap-1 flex-1">
          {nav.map(([k, label, Icon]) => {
            const isActive = page === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => goPage(k)}
                title={collapsed ? label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${collapsed ? "justify-center" : "text-left"} ${
                  isActive ? "bg-lavender text-primary font-semibold" : "text-muted hover:bg-bg hover:text-ink"
                }`}
              >
                <Icon size={18} className="shrink-0"/>
                {!collapsed && <span>{label}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="m-3 p-3.5 rounded-2xl bg-lavender/60 border border-primary/10">
            <p className="text-xs font-semibold text-primary">Plan Smarter. Celebrate Better.</p>
            <p className="text-[11px] text-muted mt-0.5">3-agent AI validation active</p>
          </div>
        )}
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden print:hidden flex">
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-ink/30 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{x: -260}}
              animate={{x: 0}}
              exit={{x: -260}}
              transition={{type: "spring", damping: 28, stiffness: 300}}
              className="relative w-64 max-w-[80vw] bg-white h-full border-r border-line p-4 flex flex-col z-10 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary text-white grid place-items-center"><CalendarCheck size={20}/></div>
                  <div>
                    <b className="text-base block leading-tight">The Agent Trio</b>
                    <span className="text-[11px] text-muted">AI Event Planner</span>
                  </div>
                </div>
                <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close navigation menu" className="p-1.5 rounded-lg text-muted hover:bg-bg">
                  <X size={18}/>
                </button>
              </div>
              <nav className="py-3 flex flex-col gap-1 flex-1">
                {nav.map(([k, label, Icon]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => goPage(k)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-left transition ${
                      page === k ? "bg-lavender text-primary font-semibold" : "text-muted hover:bg-bg hover:text-ink"
                    }`}
                  >
                    <Icon size={18}/><span>{label}</span>
                  </button>
                ))}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="print:hidden sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-line px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-xl border border-line text-ink hover:bg-bg"
            >
              <Menu size={18}/>
            </button>
            <div>
              <span className="text-xs text-muted block leading-none">Workspace</span>
              <h2 className="text-sm sm:text-base font-bold text-ink">{pageTitle}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xl">
            <div className="relative flex-1 max-w-xs hidden sm:block">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/>
              <input
                type="search"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  if (e.target.value.trim() && page === "home") setPage("plans");
                }}
                placeholder="Search saved plans..."
                aria-label="Search saved plans"
                className="w-full rounded-xl border border-line bg-bg pl-9 pr-3 py-1.5 text-sm outline-none focus:border-primary focus:bg-white transition"
              />
            </div>

            {user?.isAnonymous ? (
              <button
                type="button"
                className="rounded-xl border border-line bg-white hover:bg-bg px-3.5 py-2 text-xs sm:text-sm font-medium flex gap-2 items-center transition shadow-sm"
                onClick={connectGoogle}
              >
                <LogIn size={15} className="text-primary"/>
                <span>Guest · Sign in with Google</span>
              </button>
            ) : (
              <button
                type="button"
                className="rounded-xl border border-line bg-white hover:bg-bg px-3 py-1.5 text-xs sm:text-sm font-medium flex gap-2 items-center transition shadow-sm"
                onClick={() => signOut(auth)}
              >
                {user?.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName ?? "Profile"} referrerPolicy="no-referrer" className="w-6 h-6 rounded-full object-cover border border-line"/>
                ) : (
                  <span className="w-6 h-6 rounded-full bg-lavender text-primary text-xs font-bold grid place-items-center">
                    {(user?.displayName?.[0] ?? "U").toUpperCase()}
                  </span>
                )}
                <span>{user?.displayName ?? "Sign out"}</span>
                <LogOut size={14} className="text-muted"/>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 space-y-6 max-w-6xl w-full mx-auto">
          {page === "home" && (
            <motion.div initial={{opacity: 0, y: 6}} animate={{opacity: 1, y: 0}} className="space-y-6">
              <Hero orch={orch} onCreateClick={scrollToForm}/>
              <div className="grid lg:grid-cols-[360px_1fr] gap-6 items-start">
                <div ref={formRef} id="create-event-form">
                  <Form
                    onOrch={setOrch}
                    onOpenControl={() => goPage("control")}
                    onDone={id => {
                      const p = plans.find(x => x.id === id);
                      if (p) setActive(p);
                      else setActive({id} as Plan);
                    }}
                  />
                </div>
                <Result plan={plans.find(p => p.id === active?.id) ?? null} orch={orch}/>
              </div>
            </motion.div>
          )}

          {page === "control" && <ControlCenter orch={orch}/>}
          {(page === "plans" || page === "history") && (
            page === "plans"
              ? <MyPlansView plans={filteredPlans.filter(p => p.saved)} search={search} onOpen={open}/>
              : <HistoryView plans={filteredPlans} search={search} onOpen={open}/>
          )}
          {page === "about" && <About/>}
        </main>
      </div>
    </div>
  );
}

function Hero({orch, onCreateClick}: {orch: OrchestrationState; onCreateClick: () => void}) {
  return (
    <section className="card p-6 md:p-7 bg-saas-hero print:hidden flex flex-col xl:flex-row gap-6 xl:items-center justify-between">
      <div className="space-y-3 max-w-lg">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-lavender px-3 py-1 rounded-full">
          <Sparkles size={13}/> Multi-Agent AI Event Studio
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          Plan Smarter. <span className="text-primary">Celebrate Better.</span>
        </h2>
        <p className="text-sm sm:text-base text-muted leading-relaxed">
          Your AI-powered event planning team turns ideas into perfectly organized events.
        </p>
        <div className="pt-1 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onCreateClick}
            className="bg-primary hover:bg-primary/90 active:scale-[0.99] text-white rounded-xl px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition"
          >
            Create New Event <ArrowRight size={16}/>
          </button>
        </div>
      </div>
      <AgentWorkflow orch={orch}/>
    </section>
  );
}

function Form({onDone, onOrch, onOpenControl}: {onDone: (id: string) => void; onOrch: (s: OrchestrationState) => void; onOpenControl: () => void}) {
  const [f, setF] = useState({eventType: "College Fest", date: "", timeSlot: "", budget: "", guests: "", notes: ""});
  const [stage, setStage] = useState("");
  const [err, setErr] = useState("");
  const busy = Boolean(stage);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!f.date || +f.budget <= 0 || +f.guests <= 0) return setErr("Enter a date, a budget and a guest count above zero.");
    setErr("");
    try {
      setStage("Running multi-agent workflow…");
      const u = auth.currentUser ?? (await signInAnonymously(auth)).user;
      const briefObj: Record<string, any> = {eventType: f.eventType, date: f.date, budget: +f.budget, guests: +f.guests, currency: "INR"};
      if (f.timeSlot.trim()) briefObj.timeSlot = f.timeSlot.trim();
      if (f.notes.trim()) briefObj.notes = f.notes.trim();
      const result = await runMultiAgentWorkflow(briefObj, s => {
        onOrch(s);
        const working = Object.values(s.agents).find(a => a.status === "WORKING" || a.status === "NEEDS REVISION");
        if (working) setStage(`${working.name}: ${working.activity}…`);
      });
      setStage("Saving plan…");
      const ref = await addDoc(collection(db, "plans"), {
        uid: u.uid,
        eventType: f.eventType,
        date: f.date,
        budget: +f.budget,
        guests: +f.guests,
        createdAt: Date.now(),
        ...result,
      });
      onDone(ref.id);
    } catch (e: any) {
      setErr(e.message || "Could not generate the plan. Try again.");
    }
    setStage("");
  };

  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({...f, [k]: e.target.value});

  return (
    <form onSubmit={submit} className="card p-5 space-y-3.5 print:hidden">
      <div className="flex items-center gap-3 pb-2 border-b border-line">
        <span className="w-9 h-9 rounded-xl bg-lavender text-primary grid place-items-center shrink-0"><Play size={16}/></span>
        <div>
          <h3 className="text-base font-bold text-ink">Create New Plan</h3>
          <p className="text-xs text-muted">Enter your event details to get started</p>
        </div>
      </div>

      <label className="block text-xs font-semibold text-ink">
        Event Type
        <select className="inp mt-1 text-sm font-normal" value={f.eventType} onChange={set("eventType")}>
          {TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        <label className="block text-xs font-semibold text-ink">
          Event Date
          <input type="date" required className="inp mt-1 text-sm font-normal" value={f.date} onChange={set("date")}/>
        </label>
        <label className="block text-xs font-semibold text-ink">
          Time Slot <span className="text-muted font-normal">(optional)</span>
          <input type="text" placeholder="e.g. 05:00 PM - 10:00 PM" className="inp mt-1 text-sm font-normal" value={f.timeSlot} onChange={set("timeSlot")}/>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-semibold text-ink">
          Total Budget (₹)
          <input type="number" min="1" required placeholder="50000" className="inp mt-1 text-sm font-normal" value={f.budget} onChange={set("budget")}/>
        </label>
        <label className="block text-xs font-semibold text-ink">
          Number of Guests
          <input type="number" min="1" step="1" required placeholder="300" className="inp mt-1 text-sm font-normal" value={f.guests} onChange={set("guests")}/>
        </label>
      </div>

      <label className="block text-xs font-semibold text-ink">
        Venue / Theme / Notes <span className="text-muted font-normal">(optional)</span>
        <input type="text" placeholder="e.g. Outdoor lawn, live band" className="inp mt-1 text-sm font-normal" value={f.notes} onChange={set("notes")}/>
      </label>

      {err && <p role="alert" aria-live="assertive" className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-xl p-2.5">{err}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full bg-primary hover:bg-primary/90 active:scale-[0.99] text-white rounded-xl py-3 text-sm font-semibold flex justify-center items-center gap-2 disabled:opacity-60 transition shadow-sm"
      >
        {busy ? <><Loader2 size={17} className="animate-spin" aria-hidden="true"/><span role="status" aria-live="polite">{stage}</span></> : <><Sparkles size={17} aria-hidden="true"/>Generate Plan</>}
      </button>

      <button type="button" onClick={onOpenControl} className="w-full text-xs text-primary font-semibold hover:underline pt-0.5">
        Open Agent Control Center →
      </button>
    </form>
  );
}

function Result({plan, orch}: {plan: Plan | null; orch: OrchestrationState}) {
  const [tab, setTab] = useState(0);
  const [full, setFull] = useState(false);

  if (!plan || !plan.schedule) {
    return (
      <div className="card p-10 text-center flex flex-col items-center justify-center min-h-[340px]">
        <div className="w-12 h-12 rounded-2xl bg-lavender text-primary grid place-items-center mb-3"><Sparkles size={22}/></div>
        <h4 className="font-bold text-base text-ink">No active event plan selected</h4>
        <p className="text-sm text-muted max-w-sm mt-1">Fill in the event details and select <b>Generate Plan</b>, or open a saved plan from <b>Saved Plans</b>.</p>
      </div>
    );
  }

  const tabs = [
    ["Event Schedule", "Complete timetable", CalendarDays, "bg-lavender text-primary"],
    ["Budget Split", "Category-wise plan", Wallet, "bg-ok/10 text-ok"],
    ["Checklist", "All tasks & items", ListChecks, "bg-warn/15 text-amber-800"],
    ["Risk Analysis", "Possible risks & fixes", ShieldAlert, "bg-info/10 text-info"],
    ["Agent Reports", "Trio execution notes", Bot, "bg-slate-100 text-ink"],
  ] as const;

  const doneCount = plan.checklist.filter(c => c.done).length;
  const totalBudgetUsed = plan.budgetSplit.reduce((s, b) => s + (Number(b.amount) || 0), 0);
  const toggle = (i: number) => updateDoc(doc(db, "plans", plan.id), {checklist: plan.checklist.map((c, j) => (j === i ? {...c, done: !c.done} : c))});
  const toggleSave = () => updateDoc(doc(db, "plans", plan.id), {saved: !plan.saved});

  return (
    <motion.div initial={{opacity: 0}} animate={{opacity: 1}} className="card p-5 md:p-6 space-y-5">
      {/* A. Event Overview */}
      <div className="flex flex-wrap justify-between items-start gap-3 pb-4 border-b border-line">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl font-bold text-ink">{plan.eventType}</h3>
            <span className="bg-ok/10 text-ok border border-ok/20 px-2.5 py-0.5 rounded-full text-xs font-semibold">Plan Ready!</span>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted mt-1.5">
            <span className="inline-flex items-center gap-1"><CalendarDays size={13}/>{plan.date}</span>
            <span className="inline-flex items-center gap-1"><Wallet size={13}/>₹{plan.budget.toLocaleString("en-IN")}</span>
            <span className="inline-flex items-center gap-1"><Users size={13}/>{plan.guests} guests</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={toggleSave}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex gap-1.5 items-center border transition ${
              plan.saved ? "bg-lavender border-primary/30 text-primary" : "border-line hover:bg-bg text-ink"
            }`}
          >
            <Bookmark size={13} className={plan.saved ? "fill-primary" : ""}/>
            {plan.saved ? "Saved" : "Save Plan"}
          </button>
          <button type="button" onClick={() => setFull(!full)} className="border border-line hover:bg-bg text-ink rounded-xl px-3 py-1.5 text-xs font-semibold transition">
            {full ? "Back to tabs" : "View Full Plan"}
          </button>
          <button type="button" onClick={() => exportPlanCsv(plan)} className="border border-line hover:bg-bg text-ink rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex gap-1.5 items-center transition">
            <Download size={13}/>Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="bg-primary hover:bg-primary/90 text-white rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex gap-1.5 items-center transition">
            <Printer size={13}/>Print / Save PDF
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 print:hidden ${full ? "hidden" : ""}`}>
        {tabs.map(([t, sub, Icon, tint], i) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(i)}
            aria-pressed={tab === i}
            className={`p-3 rounded-xl text-left transition ${tint} ${tab === i ? "ring-2 ring-primary/60 shadow-sm" : "opacity-85 hover:opacity-100"}`}
          >
            <Icon size={18}/>
            <b className="block mt-1.5 text-xs">{t}</b>
            <span className="text-[11px] opacity-75 block truncate">{sub}</span>
          </button>
        ))}
      </div>

      {/* B. Event Schedule */}
      {full && <h4 className="font-bold text-base pt-2">Event Schedule</h4>}
      {(full || tab === 0) && (
        <div className="space-y-2.5">
          {plan.schedule.map((s, i) => (
            <div key={i} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-3 rounded-xl bg-bg border border-line/70">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-lavender px-2.5 py-1 rounded-lg whitespace-nowrap w-fit">
                <Clock size={12}/>{s.time}
              </span>
              <p className="text-sm text-ink">{s.activity}</p>
            </div>
          ))}
        </div>
      )}

      {/* C. Budget Breakdown */}
      {full && <h4 className="font-bold text-base pt-3">Budget Split</h4>}
      {(full || tab === 1) && (
        <div className="grid md:grid-cols-2 gap-5 items-center">
          <div className="h-60 bg-bg rounded-2xl p-3 border border-line/70">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={plan.budgetSplit} dataKey="amount" nameKey="category" outerRadius={88} innerRadius={42}>
                  {plan.budgetSplit.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                </Pie>
                <Tooltip formatter={(v: any) => `₹${Number(v).toLocaleString("en-IN")}`}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2.5">
            {plan.budgetSplit.map((b, i) => {
              const pct = totalBudgetUsed > 0 ? Math.round((b.amount / totalBudgetUsed) * 100) : 0;
              return (
                <div key={i} className="p-2.5 rounded-xl bg-bg border border-line/70">
                  <div className="flex justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium text-ink">
                      <i className="inline-block w-2.5 h-2.5 rounded-full" style={{background: COLORS[i % COLORS.length]}}/>
                      {b.category}
                    </span>
                    <b className="text-ink">₹{b.amount.toLocaleString("en-IN")} <span className="text-xs font-normal text-muted">({pct}%)</span></b>
                  </div>
                  <div className="h-1.5 bg-white rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full rounded-full" style={{width: `${pct}%`, background: COLORS[i % COLORS.length]}}/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* D. Task Checklist */}
      {full && <h4 className="font-bold text-base pt-3">Checklist</h4>}
      {(full || tab === 2) && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Task Progress</span>
            <b className="text-ink">{doneCount} of {plan.checklist.length} completed</b>
          </div>
          <ul className="space-y-2">
            {plan.checklist.map((c, i) => (
              <li key={i} className="p-2.5 rounded-xl bg-bg border border-line/70 hover:border-primary/30 transition">
                <label className="flex gap-3 items-center cursor-pointer text-sm">
                  <input type="checkbox" checked={c.done} onChange={() => toggle(i)} className="w-4 h-4 accent-primary rounded"/>
                  <span className={c.done ? "line-through text-muted" : "text-ink"}>{c.task}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* E. Risk Analysis */}
      {full && <h4 className="font-bold text-base pt-3">Risk Analysis</h4>}
      {(full || tab === 3) && (
        <div className="space-y-3">
          {plan.risks.map((r, i) => (
            <div key={i} className="border border-line rounded-xl p-3.5 bg-bg/50">
              <span className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${SEV[r.severity] ?? SEV.low}`}>{r.severity}</span>
              <p className="font-semibold text-sm text-ink mt-1.5">{r.risk}</p>
              <p className="text-xs text-muted mt-0.5">Recommended fix: {r.fix}</p>
            </div>
          ))}
          <div className="bg-ok/10 border border-ok/20 text-ok rounded-xl p-3.5 text-sm font-medium">
            Devil's Advocate verdict: {plan.verdict}
          </div>
        </div>
      )}

      {/* F. Agent Reports */}
      {full && <h4 className="font-bold text-base pt-3">Agent Reports</h4>}
      {(full || tab === 4) && (
        <div className="grid md:grid-cols-3 gap-3">
          {([orch.agents.mastermind, orch.agents.workhorse, orch.agents.advocate] as const).map(a => (
            <div key={a.id} className="p-3.5 rounded-xl bg-bg border border-line space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <b className="text-sm text-ink">{a.name}</b>
                <span className="inline-flex items-center gap-1 text-muted">{a.status === "COMPLETED" && <CheckCircle2 size={13} className="text-ok"/>}{a.status}</span>
              </div>
              <p className="text-muted">{a.role}</p>
              <p className="text-ink/80"><b>Summary:</b> {a.currentTask}</p>
              <p className="text-muted">Revisions: {a.revisions}{a.durationMs !== null ? ` · ${(a.durationMs / 1000).toFixed(2)}s` : ""}</p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl bg-ok/10 border border-ok/20 text-ok p-4 text-center print:hidden">
        <ShieldCheck className="mx-auto" size={26}/>
        <b className="block mt-1">All Set!</b>
        <span className="text-xs text-muted">Your event plan has been verified by the Devil's Advocate and saved to your account.</span>
      </div>
    </motion.div>
  );
}

function MyPlansView({plans, search, onOpen}: {plans: Plan[]; search: string; onOpen: (p: Plan) => void}) {
  if (!plans.length) {
    return (
      <div className="card p-10 text-center text-muted">
        {search.trim() ? `No saved plans matching "${search.trim()}".` : "No saved plans yet. Click Save Plan on any generated plan to bookmark it here."}
      </div>
    );
  }
  return (
    <motion.div initial={{opacity: 0, y: 6}} animate={{opacity: 1, y: 0}} className="grid md:grid-cols-2 gap-4">
      {plans.map(p => {
        const done = p.checklist?.filter(c => c.done).length ?? 0;
        const total = p.checklist?.length ?? 0;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        const highRisks = p.risks?.filter(r => r.severity === "high").length ?? 0;
        return (
          <div key={p.id} className="card p-5 flex flex-col gap-3 hover:shadow-md transition">
            <div className="flex items-start justify-between gap-2">
              <div>
                <b className="text-lg text-ink">{p.eventType}</b>
                <p className="text-xs text-muted mt-0.5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1"><CalendarDays size={12}/>{p.date}</span>
                  <span className="inline-flex items-center gap-1"><Users size={12}/>{p.guests} guests</span>
                  <span className="inline-flex items-center gap-1"><Wallet size={12}/>₹{p.budget.toLocaleString("en-IN")}</span>
                </p>
              </div>
              {highRisks > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-danger/10 text-danger border border-danger/20">
                  {highRisks} high risk
                </span>
              )}
            </div>

            <div>
              <div className="flex justify-between text-xs text-muted mb-1">
                <span>Checklist Progress</span>
                <b className="text-ink">{done}/{total} ({pct}%)</b>
              </div>
              <div className="h-1.5 bg-bg rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{width: `${pct}%`}}/>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line gap-2">
              <button type="button" onClick={() => onOpen(p)} className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                Open Plan <ArrowRight size={13}/>
              </button>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => exportPlanCsv(p)} aria-label="Export CSV" className="p-1.5 rounded-lg text-muted hover:bg-bg hover:text-ink transition">
                  <Download size={15}/>
                </button>
                <button
                  type="button"
                  aria-label="Delete plan"
                  onClick={() => confirm("Delete this plan?") && deleteDoc(doc(db, "plans", p.id))}
                  className="p-1.5 rounded-lg text-danger hover:bg-danger/10 transition"
                >
                  <Trash2 size={15}/>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </motion.div>
  );
}

function HistoryView({plans, search, onOpen}: {plans: Plan[]; search: string; onOpen: (p: Plan) => void}) {
  if (!plans.length) {
    return (
      <div className="card p-10 text-center text-muted">
        {search.trim() ? `No history matching "${search.trim()}".` : "No generation history yet."}
      </div>
    );
  }
  return (
    <motion.div initial={{opacity: 0, y: 6}} animate={{opacity: 1, y: 0}} className="card p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div>
          <h3 className="font-bold text-base text-ink">Generation History</h3>
          <p className="text-xs text-muted">Chronological log of your generated event plans and Devil's Advocate verdicts.</p>
        </div>
        <span className="text-xs font-semibold text-muted bg-bg px-2.5 py-1 rounded-full border border-line">{plans.length} runs</span>
      </div>
      <div className="space-y-3">
        {plans.map(p => (
          <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-bg border border-line/70">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-muted bg-white px-2 py-0.5 rounded border border-line">
                  {new Date(p.createdAt).toLocaleString()}
                </span>
                <b className="text-sm text-ink">{p.eventType}</b>
                <span className="text-xs text-muted">· {p.date} · ₹{p.budget.toLocaleString("en-IN")}</span>
              </div>
              {p.verdict && <p className="text-xs text-muted truncate">Verdict: {p.verdict}</p>}
            </div>
            <button
              type="button"
              onClick={() => onOpen(p)}
              className="shrink-0 text-xs font-semibold bg-white border border-line hover:border-primary/40 text-primary px-3 py-1.5 rounded-lg transition self-start sm:self-center"
            >
              View Plan
            </button>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function About() {
  return (
    <motion.div initial={{opacity: 0, y: 6}} animate={{opacity: 1, y: 0}} className="card p-6 space-y-3 max-w-2xl">
      <h2 className="text-xl font-bold text-ink">About The Agent Trio</h2>
      <p className="text-sm text-ink/85 leading-relaxed">
        <b>Mastermind</b> breaks your event into tasks. <b>Workhorse</b> turns them into a schedule, budget, and checklist. <b>Devil's Advocate</b> reviews the result for budget overruns, conflicts, and risks, requesting revisions when needed.
      </p>
      <p className="text-sm text-muted">
        Plans are saved to your account. Guests keep their plans on this device until they sign in with Google.
      </p>
    </motion.div>
  );
}
