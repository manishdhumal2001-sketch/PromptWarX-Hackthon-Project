import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signInAnonymously, signInWithPopup, linkWithPopup, signInWithRedirect, linkWithRedirect, getRedirectResult, signInWithCredential, GoogleAuthProvider, signOut } from "firebase/auth";
import { collection, query, where, onSnapshot, doc, addDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { Home, History, Info, CalendarCheck, Sparkles, Loader2, Trash2, LogIn, LogOut, CalendarDays, Wallet, ListChecks, ShieldAlert, Bot, Printer, ShieldCheck, Play, Activity, Menu, X, PanelLeftClose, PanelLeftOpen, Search, Download, Users, Clock, ArrowRight, CheckCircle2, Bookmark, } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { auth, db } from "./firebase";
import { createInitialOrchestrationState, runMultiAgentWorkflow } from "./agents";
import ControlCenter from "./ControlCenter";
import AgentWorkflow from "./components/AgentWorkflow";
const TYPES = ["College Fest", "Workshop", "Birthday Party", "Conference", "Wedding", "Hackathon", "Other"];
const COLORS = ["#6941C6", "#16A36A", "#EAA23B", "#3985E8", "#E45858", "#8A7FB8"];
const SEV = {
    high: "bg-danger/10 text-danger border border-danger/20",
    medium: "bg-warn/15 text-amber-800 border border-warn/30",
    low: "bg-ok/10 text-ok border border-ok/20",
};
function exportPlanCsv(plan) {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
        ["Section", "Column 1", "Column 2", "Column 3"].map(esc).join(","),
        ["Overview", plan.eventType, plan.date, `Budget INR ${plan.budget} | ${plan.guests} guests`].map(esc).join(","),
        ...plan.schedule.map(s => ["Schedule", s.time, s.activity, ""].map(esc).join(",")),
        ...plan.budgetSplit.map(b => ["Budget", b.category, `INR ${b.amount}`, ""].map(esc).join(",")),
        ...plan.checklist.map(c => ["Checklist", c.done ? "Done" : "Pending", c.task, ""].map(esc).join(",")),
        ...plan.risks.map(r => ["Risk", r.severity, r.risk, r.fix].map(esc).join(",")),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.eventType.toLowerCase().replace(/\s+/g, "-")}-${plan.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}
export default function App() {
    const [user, setUser] = useState(null);
    const [page, setPage] = useState("home");
    const [plans, setPlans] = useState([]);
    const [active, setActive] = useState(null);
    const [orch, setOrch] = useState(createInitialOrchestrationState);
    const [collapsed, setCollapsed] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [search, setSearch] = useState("");
    const formRef = useRef(null);
    useEffect(() => {
        let unsub = () => { };
        getRedirectResult(auth)
            .catch(e => {
            if (e?.code === "auth/credential-already-in-use") {
                const cred = GoogleAuthProvider.credentialFromError(e);
                if (cred)
                    return signInWithCredential(auth, cred);
                return signInWithRedirect(auth, new GoogleAuthProvider());
            }
            if (e?.code && e.code !== "auth/no-auth-event") {
                alert(e.message);
            }
        })
            .finally(() => {
            unsub = onAuthStateChanged(auth, u => {
                setUser(u);
                if (!u)
                    signInAnonymously(auth).catch(console.error);
            });
        });
        return () => unsub();
    }, []);
    useEffect(() => {
        if (!user)
            return;
        return onSnapshot(query(collection(db, "plans"), where("uid", "==", user.uid)), s => {
            const list = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.createdAt - a.createdAt);
            setPlans(list);
            setActive(a => (a ? list.find(p => p.id === a.id) ?? null : null));
        });
    }, [user]);
    const connectGoogle = async () => {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        const currentUser = auth.currentUser;
        const startRedirect = () => currentUser?.isAnonymous
            ? linkWithRedirect(currentUser, provider)
            : signInWithRedirect(auth, provider);
        const showAuthError = (error) => {
            if (error?.code === "auth/popup-closed-by-user")
                return;
            alert(error?.code === "auth/unauthorized-domain"
                ? "Google sign-in is not enabled for this website domain in Firebase Authentication."
                : error?.code === "auth/operation-not-allowed"
                    ? "Google sign-in is disabled in Firebase Authentication."
                    : error?.message ?? "Google sign-in failed. Please try again.");
        };
        try {
            if (currentUser?.isAnonymous) {
                await linkWithPopup(currentUser, provider);
            }
            else {
                await signInWithPopup(auth, provider);
            }
        }
        catch (e) {
            try {
                if (e?.code === "auth/popup-blocked") {
                    await startRedirect();
                    return;
                }
                if (e?.code === "auth/credential-already-in-use") {
                    const cred = GoogleAuthProvider.credentialFromError(e);
                    if (cred) {
                        await signInWithCredential(auth, cred);
                    }
                    else {
                        await signInWithRedirect(auth, provider);
                    }
                    return;
                }
                showAuthError(e);
            }
            catch (fallbackError) {
                showAuthError(fallbackError);
            }
        }
    };
    const nav = [
        ["home", "Home", Home],
        ["control", "Agent Control Center", Activity],
        ["plans", "Saved Plans", Bookmark],
        ["history", "History", History],
        ["about", "About", Info],
    ];
    const open = (p) => { setActive(p); setPage("home"); setDrawerOpen(false); };
    const goPage = (p) => { setPage(p); setDrawerOpen(false); };
    const scrollToForm = () => {
        setPage("home");
        setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    };
    const q = search.trim().toLowerCase();
    const filteredPlans = q
        ? plans.filter(p => p.eventType.toLowerCase().includes(q) || p.date.toLowerCase().includes(q))
        : plans;
    const pageTitle = nav.find(([k]) => k === page)?.[1] ?? "Home";
    return (_jsxs("div", { className: "min-h-screen flex bg-bg text-ink", children: [_jsxs("aside", { className: `print:hidden hidden md:flex flex-col bg-white border-r border-line transition-all duration-200 shrink-0 ${collapsed ? "w-20" : "w-64"}`, children: [_jsxs("div", { className: "p-4 flex items-center justify-between border-b border-line", children: [_jsxs("div", { className: `flex items-center gap-2.5 overflow-hidden ${collapsed ? "justify-center w-full" : ""}`, children: [_jsx("div", { className: "w-9 h-9 rounded-xl bg-primary text-white grid place-items-center shrink-0 shadow-sm", children: _jsx(CalendarCheck, { size: 20 }) }), !collapsed && (_jsxs("div", { className: "leading-tight", children: [_jsx("h1", { className: "font-bold text-base text-ink", children: "The Agent Trio" }), _jsx("p", { className: "text-[11px] text-muted", children: "AI Event Planner" })] }))] }), !collapsed && (_jsx("button", { type: "button", onClick: () => setCollapsed(true), "aria-label": "Collapse sidebar", className: "p-1.5 rounded-lg text-muted hover:bg-bg hover:text-ink", children: _jsx(PanelLeftClose, { size: 16 }) }))] }), collapsed && (_jsx("button", { type: "button", onClick: () => setCollapsed(false), "aria-label": "Expand sidebar", className: "mx-auto mt-3 p-1.5 rounded-lg text-muted hover:bg-bg hover:text-ink", children: _jsx(PanelLeftOpen, { size: 16 }) })), _jsx("nav", { className: "p-3 flex flex-col gap-1 flex-1", children: nav.map(([k, label, Icon]) => {
                            const isActive = page === k;
                            return (_jsxs("button", { type: "button", onClick: () => goPage(k), title: collapsed ? label : undefined, className: `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${collapsed ? "justify-center" : "text-left"} ${isActive ? "bg-lavender text-primary font-semibold" : "text-muted hover:bg-bg hover:text-ink"}`, children: [_jsx(Icon, { size: 18, className: "shrink-0" }), !collapsed && _jsx("span", { children: label })] }, k));
                        }) }), !collapsed && (_jsxs("div", { className: "m-3 p-3.5 rounded-2xl bg-lavender/60 border border-primary/10", children: [_jsx("p", { className: "text-xs font-semibold text-primary", children: "Plan Smarter. Celebrate Better." }), _jsx("p", { className: "text-[11px] text-muted mt-0.5", children: "3-agent AI validation active" })] }))] }), _jsx(AnimatePresence, { children: drawerOpen && (_jsxs("div", { className: "fixed inset-0 z-50 md:hidden print:hidden flex", children: [_jsx(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, onClick: () => setDrawerOpen(false), className: "fixed inset-0 bg-ink/30 backdrop-blur-[1px]" }), _jsxs(motion.aside, { initial: { x: -260 }, animate: { x: 0 }, exit: { x: -260 }, transition: { type: "spring", damping: 28, stiffness: 300 }, className: "relative w-64 max-w-[80vw] bg-white h-full border-r border-line p-4 flex flex-col z-10 shadow-xl", children: [_jsxs("div", { className: "flex items-center justify-between pb-4 border-b border-line", children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("div", { className: "w-9 h-9 rounded-xl bg-primary text-white grid place-items-center", children: _jsx(CalendarCheck, { size: 20 }) }), _jsxs("div", { children: [_jsx("b", { className: "text-base block leading-tight", children: "The Agent Trio" }), _jsx("span", { className: "text-[11px] text-muted", children: "AI Event Planner" })] })] }), _jsx("button", { type: "button", onClick: () => setDrawerOpen(false), "aria-label": "Close navigation menu", className: "p-1.5 rounded-lg text-muted hover:bg-bg", children: _jsx(X, { size: 18 }) })] }), _jsx("nav", { className: "py-3 flex flex-col gap-1 flex-1", children: nav.map(([k, label, Icon]) => (_jsxs("button", { type: "button", onClick: () => goPage(k), className: `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-left transition ${page === k ? "bg-lavender text-primary font-semibold" : "text-muted hover:bg-bg hover:text-ink"}`, children: [_jsx(Icon, { size: 18 }), _jsx("span", { children: label })] }, k))) })] })] })) }), _jsxs("div", { className: "flex-1 flex flex-col min-w-0", children: [_jsxs("header", { className: "print:hidden sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-line px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { type: "button", onClick: () => setDrawerOpen(true), "aria-label": "Open navigation menu", className: "md:hidden p-2 rounded-xl border border-line text-ink hover:bg-bg", children: _jsx(Menu, { size: 18 }) }), _jsxs("div", { children: [_jsx("span", { className: "text-xs text-muted block leading-none", children: "Workspace" }), _jsx("h2", { className: "text-sm sm:text-base font-bold text-ink", children: pageTitle })] })] }), _jsxs("div", { className: "flex items-center gap-2.5 flex-1 justify-end max-w-xl", children: [_jsxs("div", { className: "relative flex-1 max-w-xs hidden sm:block", children: [_jsx(Search, { size: 15, className: "absolute left-3 top-1/2 -translate-y-1/2 text-muted" }), _jsx("input", { type: "search", value: search, onChange: e => {
                                                    setSearch(e.target.value);
                                                    if (e.target.value.trim() && page === "home")
                                                        setPage("plans");
                                                }, placeholder: "Search saved plans...", "aria-label": "Search saved plans", className: "w-full rounded-xl border border-line bg-bg pl-9 pr-3 py-1.5 text-sm outline-none focus:border-primary focus:bg-white transition" })] }), user?.isAnonymous ? (_jsxs("button", { type: "button", className: "rounded-xl border border-line bg-white hover:bg-bg px-3.5 py-2 text-xs sm:text-sm font-medium flex gap-2 items-center transition shadow-sm", onClick: connectGoogle, children: [_jsx(LogIn, { size: 15, className: "text-primary" }), _jsx("span", { children: "Guest \u00B7 Sign in with Google" })] })) : (_jsxs("button", { type: "button", className: "rounded-xl border border-line bg-white hover:bg-bg px-3 py-1.5 text-xs sm:text-sm font-medium flex gap-2 items-center transition shadow-sm", onClick: () => signOut(auth), children: [user?.photoURL ? (_jsx("img", { src: user.photoURL, alt: user.displayName ?? "Profile", referrerPolicy: "no-referrer", className: "w-6 h-6 rounded-full object-cover border border-line" })) : (_jsx("span", { className: "w-6 h-6 rounded-full bg-lavender text-primary text-xs font-bold grid place-items-center", children: (user?.displayName?.[0] ?? "U").toUpperCase() })), _jsx("span", { children: user?.displayName ?? "Sign out" }), _jsx(LogOut, { size: 14, className: "text-muted" })] }))] })] }), _jsxs("main", { className: "flex-1 p-4 md:p-6 space-y-6 max-w-6xl w-full mx-auto", children: [page === "home" && (_jsxs(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, className: "space-y-6", children: [_jsx(Hero, { orch: orch, onCreateClick: scrollToForm }), _jsxs("div", { className: "grid lg:grid-cols-[360px_1fr] gap-6 items-start", children: [_jsx("div", { ref: formRef, id: "create-event-form", children: _jsx(Form, { onOrch: setOrch, onOpenControl: () => goPage("control"), onDone: id => {
                                                        const p = plans.find(x => x.id === id);
                                                        if (p)
                                                            setActive(p);
                                                        else
                                                            setActive({ id });
                                                    } }) }), _jsx(Result, { plan: plans.find(p => p.id === active?.id) ?? null, orch: orch })] })] })), page === "control" && _jsx(ControlCenter, { orch: orch }), (page === "plans" || page === "history") && (page === "plans"
                                ? _jsx(MyPlansView, { plans: filteredPlans.filter(p => p.saved), search: search, onOpen: open })
                                : _jsx(HistoryView, { plans: filteredPlans, search: search, onOpen: open })), page === "about" && _jsx(About, {})] })] })] }));
}
function Hero({ orch, onCreateClick }) {
    return (_jsxs("section", { className: "card p-6 md:p-7 bg-saas-hero print:hidden flex flex-col xl:flex-row gap-6 xl:items-center justify-between", children: [_jsxs("div", { className: "space-y-3 max-w-lg", children: [_jsxs("span", { className: "inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-lavender px-3 py-1 rounded-full", children: [_jsx(Sparkles, { size: 13 }), " Multi-Agent AI Event Studio"] }), _jsxs("h2", { className: "text-2xl sm:text-3xl font-bold tracking-tight text-ink", children: ["Plan Smarter. ", _jsx("span", { className: "text-primary", children: "Celebrate Better." })] }), _jsx("p", { className: "text-sm sm:text-base text-muted leading-relaxed", children: "Your AI-powered event planning team turns ideas into perfectly organized events." }), _jsx("div", { className: "pt-1 flex flex-wrap gap-3", children: _jsxs("button", { type: "button", onClick: onCreateClick, className: "bg-primary hover:bg-primary/90 active:scale-[0.99] text-white rounded-xl px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition", children: ["Create New Event ", _jsx(ArrowRight, { size: 16 })] }) })] }), _jsx(AgentWorkflow, { orch: orch })] }));
}
function Form({ onDone, onOrch, onOpenControl }) {
    const [f, setF] = useState({ eventType: "College Fest", date: "", timeSlot: "", budget: "", guests: "", notes: "" });
    const [stage, setStage] = useState("");
    const [err, setErr] = useState("");
    const busy = Boolean(stage);
    const submit = async (event) => {
        event.preventDefault();
        if (!f.date || +f.budget <= 0 || +f.guests <= 0)
            return setErr("Enter a date, a budget and a guest count above zero.");
        setErr("");
        try {
            setStage("Running multi-agent workflow…");
            const u = auth.currentUser ?? (await signInAnonymously(auth)).user;
            const briefObj = { eventType: f.eventType, date: f.date, budget: +f.budget, guests: +f.guests, currency: "INR" };
            if (f.timeSlot.trim())
                briefObj.timeSlot = f.timeSlot.trim();
            if (f.notes.trim())
                briefObj.notes = f.notes.trim();
            const result = await runMultiAgentWorkflow(briefObj, s => {
                onOrch(s);
                const working = Object.values(s.agents).find(a => a.status === "WORKING" || a.status === "NEEDS REVISION");
                if (working)
                    setStage(`${working.name}: ${working.activity}…`);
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
        }
        catch (e) {
            setErr(e.message || "Could not generate the plan. Try again.");
        }
        setStage("");
    };
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    return (_jsxs("form", { onSubmit: submit, className: "card p-5 space-y-3.5 print:hidden", children: [_jsxs("div", { className: "flex items-center gap-3 pb-2 border-b border-line", children: [_jsx("span", { className: "w-9 h-9 rounded-xl bg-lavender text-primary grid place-items-center shrink-0", children: _jsx(Play, { size: 16 }) }), _jsxs("div", { children: [_jsx("h3", { className: "text-base font-bold text-ink", children: "Create New Plan" }), _jsx("p", { className: "text-xs text-muted", children: "Enter your event details to get started" })] })] }), _jsxs("label", { className: "block text-xs font-semibold text-ink", children: ["Event Type", _jsx("select", { className: "inp mt-1 text-sm font-normal", value: f.eventType, onChange: set("eventType"), children: TYPES.map(t => _jsx("option", { children: t }, t)) })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3", children: [_jsxs("label", { className: "block text-xs font-semibold text-ink", children: ["Event Date", _jsx("input", { type: "date", required: true, className: "inp mt-1 text-sm font-normal", value: f.date, onChange: set("date") })] }), _jsxs("label", { className: "block text-xs font-semibold text-ink", children: ["Time Slot ", _jsx("span", { className: "text-muted font-normal", children: "(optional)" }), _jsx("input", { type: "text", placeholder: "e.g. 05:00 PM - 10:00 PM", className: "inp mt-1 text-sm font-normal", value: f.timeSlot, onChange: set("timeSlot") })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("label", { className: "block text-xs font-semibold text-ink", children: ["Total Budget (\u20B9)", _jsx("input", { type: "number", min: "1", required: true, placeholder: "50000", className: "inp mt-1 text-sm font-normal", value: f.budget, onChange: set("budget") })] }), _jsxs("label", { className: "block text-xs font-semibold text-ink", children: ["Number of Guests", _jsx("input", { type: "number", min: "1", step: "1", required: true, placeholder: "300", className: "inp mt-1 text-sm font-normal", value: f.guests, onChange: set("guests") })] })] }), _jsxs("label", { className: "block text-xs font-semibold text-ink", children: ["Venue / Theme / Notes ", _jsx("span", { className: "text-muted font-normal", children: "(optional)" }), _jsx("input", { type: "text", placeholder: "e.g. Outdoor lawn, live band", className: "inp mt-1 text-sm font-normal", value: f.notes, onChange: set("notes") })] }), err && _jsx("p", { role: "alert", "aria-live": "assertive", className: "text-xs text-danger bg-danger/10 border border-danger/20 rounded-xl p-2.5", children: err }), _jsx("button", { type: "submit", disabled: busy, className: "w-full bg-primary hover:bg-primary/90 active:scale-[0.99] text-white rounded-xl py-3 text-sm font-semibold flex justify-center items-center gap-2 disabled:opacity-60 transition shadow-sm", children: busy ? _jsxs(_Fragment, { children: [_jsx(Loader2, { size: 17, className: "animate-spin", "aria-hidden": "true" }), _jsx("span", { role: "status", "aria-live": "polite", children: stage })] }) : _jsxs(_Fragment, { children: [_jsx(Sparkles, { size: 17, "aria-hidden": "true" }), "Generate Plan"] }) }), _jsx("button", { type: "button", onClick: onOpenControl, className: "w-full text-xs text-primary font-semibold hover:underline pt-0.5", children: "Open Agent Control Center \u2192" })] }));
}
function Result({ plan, orch }) {
    const [tab, setTab] = useState(0);
    const [full, setFull] = useState(false);
    if (!plan || !plan.schedule) {
        return (_jsxs("div", { className: "card p-10 text-center flex flex-col items-center justify-center min-h-[340px]", children: [_jsx("div", { className: "w-12 h-12 rounded-2xl bg-lavender text-primary grid place-items-center mb-3", children: _jsx(Sparkles, { size: 22 }) }), _jsx("h4", { className: "font-bold text-base text-ink", children: "No active event plan selected" }), _jsxs("p", { className: "text-sm text-muted max-w-sm mt-1", children: ["Fill in the event details and select ", _jsx("b", { children: "Generate Plan" }), ", or open a saved plan from ", _jsx("b", { children: "Saved Plans" }), "."] })] }));
    }
    const tabs = [
        ["Event Schedule", "Complete timetable", CalendarDays, "bg-lavender text-primary"],
        ["Budget Split", "Category-wise plan", Wallet, "bg-ok/10 text-ok"],
        ["Checklist", "All tasks & items", ListChecks, "bg-warn/15 text-amber-800"],
        ["Risk Analysis", "Possible risks & fixes", ShieldAlert, "bg-info/10 text-info"],
        ["Agent Reports", "Trio execution notes", Bot, "bg-slate-100 text-ink"],
    ];
    const doneCount = plan.checklist.filter(c => c.done).length;
    const totalBudgetUsed = plan.budgetSplit.reduce((s, b) => s + (Number(b.amount) || 0), 0);
    const toggle = (i) => updateDoc(doc(db, "plans", plan.id), { checklist: plan.checklist.map((c, j) => (j === i ? { ...c, done: !c.done } : c)) });
    const toggleSave = () => updateDoc(doc(db, "plans", plan.id), { saved: !plan.saved });
    return (_jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, className: "card p-5 md:p-6 space-y-5", children: [_jsxs("div", { className: "flex flex-wrap justify-between items-start gap-3 pb-4 border-b border-line", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("h3", { className: "text-xl font-bold text-ink", children: plan.eventType }), _jsx("span", { className: "bg-ok/10 text-ok border border-ok/20 px-2.5 py-0.5 rounded-full text-xs font-semibold", children: "Plan Ready!" })] }), _jsxs("div", { className: "flex flex-wrap gap-3 text-xs text-muted mt-1.5", children: [_jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(CalendarDays, { size: 13 }), plan.date] }), _jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(Wallet, { size: 13 }), "\u20B9", plan.budget.toLocaleString("en-IN")] }), _jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(Users, { size: 13 }), plan.guests, " guests"] })] })] }), _jsxs("div", { className: "flex flex-wrap gap-2 print:hidden", children: [_jsxs("button", { type: "button", onClick: toggleSave, className: `rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex gap-1.5 items-center border transition ${plan.saved ? "bg-lavender border-primary/30 text-primary" : "border-line hover:bg-bg text-ink"}`, children: [_jsx(Bookmark, { size: 13, className: plan.saved ? "fill-primary" : "" }), plan.saved ? "Saved" : "Save Plan"] }), _jsx("button", { type: "button", onClick: () => setFull(!full), className: "border border-line hover:bg-bg text-ink rounded-xl px-3 py-1.5 text-xs font-semibold transition", children: full ? "Back to tabs" : "View Full Plan" }), _jsxs("button", { type: "button", onClick: () => exportPlanCsv(plan), className: "border border-line hover:bg-bg text-ink rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex gap-1.5 items-center transition", children: [_jsx(Download, { size: 13 }), "Export CSV"] }), _jsxs("button", { type: "button", onClick: () => window.print(), className: "bg-primary hover:bg-primary/90 text-white rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex gap-1.5 items-center transition", children: [_jsx(Printer, { size: 13 }), "Print / Save PDF"] })] })] }), _jsx("div", { className: `grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 print:hidden ${full ? "hidden" : ""}`, children: tabs.map(([t, sub, Icon, tint], i) => (_jsxs("button", { type: "button", onClick: () => setTab(i), "aria-pressed": tab === i, className: `p-3 rounded-xl text-left transition ${tint} ${tab === i ? "ring-2 ring-primary/60 shadow-sm" : "opacity-85 hover:opacity-100"}`, children: [_jsx(Icon, { size: 18 }), _jsx("b", { className: "block mt-1.5 text-xs", children: t }), _jsx("span", { className: "text-[11px] opacity-75 block truncate", children: sub })] }, t))) }), full && _jsx("h4", { className: "font-bold text-base pt-2", children: "Event Schedule" }), (full || tab === 0) && (_jsx("div", { className: "space-y-2.5", children: plan.schedule.map((s, i) => (_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-3 rounded-xl bg-bg border border-line/70", children: [_jsxs("span", { className: "inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-lavender px-2.5 py-1 rounded-lg whitespace-nowrap w-fit", children: [_jsx(Clock, { size: 12 }), s.time] }), _jsx("p", { className: "text-sm text-ink", children: s.activity })] }, i))) })), full && _jsx("h4", { className: "font-bold text-base pt-3", children: "Budget Split" }), (full || tab === 1) && (_jsxs("div", { className: "grid md:grid-cols-2 gap-5 items-center", children: [_jsx("div", { className: "h-60 bg-bg rounded-2xl p-3 border border-line/70", children: _jsx(ResponsiveContainer, { children: _jsxs(PieChart, { children: [_jsx(Pie, { data: plan.budgetSplit, dataKey: "amount", nameKey: "category", outerRadius: 88, innerRadius: 42, children: plan.budgetSplit.map((_, i) => _jsx(Cell, { fill: COLORS[i % COLORS.length] }, i)) }), _jsx(Tooltip, { formatter: (v) => `₹${Number(v).toLocaleString("en-IN")}` })] }) }) }), _jsx("div", { className: "space-y-2.5", children: plan.budgetSplit.map((b, i) => {
                            const pct = totalBudgetUsed > 0 ? Math.round((b.amount / totalBudgetUsed) * 100) : 0;
                            return (_jsxs("div", { className: "p-2.5 rounded-xl bg-bg border border-line/70", children: [_jsxs("div", { className: "flex justify-between text-sm", children: [_jsxs("span", { className: "flex items-center gap-2 font-medium text-ink", children: [_jsx("i", { className: "inline-block w-2.5 h-2.5 rounded-full", style: { background: COLORS[i % COLORS.length] } }), b.category] }), _jsxs("b", { className: "text-ink", children: ["\u20B9", b.amount.toLocaleString("en-IN"), " ", _jsxs("span", { className: "text-xs font-normal text-muted", children: ["(", pct, "%)"] })] })] }), _jsx("div", { className: "h-1.5 bg-white rounded-full mt-1.5 overflow-hidden", children: _jsx("div", { className: "h-full rounded-full", style: { width: `${pct}%`, background: COLORS[i % COLORS.length] } }) })] }, i));
                        }) })] })), full && _jsx("h4", { className: "font-bold text-base pt-3", children: "Checklist" }), (full || tab === 2) && (_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex items-center justify-between text-xs text-muted", children: [_jsx("span", { children: "Task Progress" }), _jsxs("b", { className: "text-ink", children: [doneCount, " of ", plan.checklist.length, " completed"] })] }), _jsx("ul", { className: "space-y-2", children: plan.checklist.map((c, i) => (_jsx("li", { className: "p-2.5 rounded-xl bg-bg border border-line/70 hover:border-primary/30 transition", children: _jsxs("label", { className: "flex gap-3 items-center cursor-pointer text-sm", children: [_jsx("input", { type: "checkbox", checked: c.done, onChange: () => toggle(i), className: "w-4 h-4 accent-primary rounded" }), _jsx("span", { className: c.done ? "line-through text-muted" : "text-ink", children: c.task })] }) }, i))) })] })), full && _jsx("h4", { className: "font-bold text-base pt-3", children: "Risk Analysis" }), (full || tab === 3) && (_jsxs("div", { className: "space-y-3", children: [plan.risks.map((r, i) => (_jsxs("div", { className: "border border-line rounded-xl p-3.5 bg-bg/50", children: [_jsx("span", { className: `text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${SEV[r.severity] ?? SEV.low}`, children: r.severity }), _jsx("p", { className: "font-semibold text-sm text-ink mt-1.5", children: r.risk }), _jsxs("p", { className: "text-xs text-muted mt-0.5", children: ["Recommended fix: ", r.fix] })] }, i))), _jsxs("div", { className: "bg-ok/10 border border-ok/20 text-ok rounded-xl p-3.5 text-sm font-medium", children: ["Devil's Advocate verdict: ", plan.verdict] })] })), full && _jsx("h4", { className: "font-bold text-base pt-3", children: "Agent Reports" }), (full || tab === 4) && (_jsx("div", { className: "grid md:grid-cols-3 gap-3", children: [orch.agents.mastermind, orch.agents.workhorse, orch.agents.advocate].map(a => (_jsxs("div", { className: "p-3.5 rounded-xl bg-bg border border-line space-y-1.5 text-xs", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("b", { className: "text-sm text-ink", children: a.name }), _jsxs("span", { className: "inline-flex items-center gap-1 text-muted", children: [a.status === "COMPLETED" && _jsx(CheckCircle2, { size: 13, className: "text-ok" }), a.status] })] }), _jsx("p", { className: "text-muted", children: a.role }), _jsxs("p", { className: "text-ink/80", children: [_jsx("b", { children: "Summary:" }), " ", a.currentTask] }), _jsxs("p", { className: "text-muted", children: ["Revisions: ", a.revisions, a.durationMs !== null ? ` · ${(a.durationMs / 1000).toFixed(2)}s` : ""] })] }, a.id))) })), _jsxs("div", { className: "rounded-2xl bg-ok/10 border border-ok/20 text-ok p-4 text-center print:hidden", children: [_jsx(ShieldCheck, { className: "mx-auto", size: 26 }), _jsx("b", { className: "block mt-1", children: "All Set!" }), _jsx("span", { className: "text-xs text-muted", children: "Your event plan has been verified by the Devil's Advocate and saved to your account." })] })] }));
}
function MyPlansView({ plans, search, onOpen }) {
    if (!plans.length) {
        return (_jsx("div", { className: "card p-10 text-center text-muted", children: search.trim() ? `No saved plans matching "${search.trim()}".` : "No saved plans yet. Click Save Plan on any generated plan to bookmark it here." }));
    }
    return (_jsx(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, className: "grid md:grid-cols-2 gap-4", children: plans.map(p => {
            const done = p.checklist?.filter(c => c.done).length ?? 0;
            const total = p.checklist?.length ?? 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const highRisks = p.risks?.filter(r => r.severity === "high").length ?? 0;
            return (_jsxs("div", { className: "card p-5 flex flex-col gap-3 hover:shadow-md transition", children: [_jsxs("div", { className: "flex items-start justify-between gap-2", children: [_jsxs("div", { children: [_jsx("b", { className: "text-lg text-ink", children: p.eventType }), _jsxs("p", { className: "text-xs text-muted mt-0.5 flex items-center gap-2", children: [_jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(CalendarDays, { size: 12 }), p.date] }), _jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(Users, { size: 12 }), p.guests, " guests"] }), _jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(Wallet, { size: 12 }), "\u20B9", p.budget.toLocaleString("en-IN")] })] })] }), highRisks > 0 && (_jsxs("span", { className: "text-[11px] font-semibold px-2 py-0.5 rounded-full bg-danger/10 text-danger border border-danger/20", children: [highRisks, " high risk"] }))] }), _jsxs("div", { children: [_jsxs("div", { className: "flex justify-between text-xs text-muted mb-1", children: [_jsx("span", { children: "Checklist Progress" }), _jsxs("b", { className: "text-ink", children: [done, "/", total, " (", pct, "%)"] })] }), _jsx("div", { className: "h-1.5 bg-bg rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-primary rounded-full transition-all", style: { width: `${pct}%` } }) })] }), _jsxs("div", { className: "flex items-center justify-between pt-2 border-t border-line gap-2", children: [_jsxs("button", { type: "button", onClick: () => onOpen(p), className: "text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1", children: ["Open Plan ", _jsx(ArrowRight, { size: 13 })] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx("button", { type: "button", onClick: () => exportPlanCsv(p), "aria-label": "Export CSV", className: "p-1.5 rounded-lg text-muted hover:bg-bg hover:text-ink transition", children: _jsx(Download, { size: 15 }) }), _jsx("button", { type: "button", "aria-label": "Delete plan", onClick: () => confirm("Delete this plan?") && deleteDoc(doc(db, "plans", p.id)), className: "p-1.5 rounded-lg text-danger hover:bg-danger/10 transition", children: _jsx(Trash2, { size: 15 }) })] })] })] }, p.id));
        }) }));
}
function HistoryView({ plans, search, onOpen }) {
    if (!plans.length) {
        return (_jsx("div", { className: "card p-10 text-center text-muted", children: search.trim() ? `No history matching "${search.trim()}".` : "No generation history yet." }));
    }
    return (_jsxs(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, className: "card p-5 space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between border-b border-line pb-3", children: [_jsxs("div", { children: [_jsx("h3", { className: "font-bold text-base text-ink", children: "Generation History" }), _jsx("p", { className: "text-xs text-muted", children: "Chronological log of your generated event plans and Devil's Advocate verdicts." })] }), _jsxs("span", { className: "text-xs font-semibold text-muted bg-bg px-2.5 py-1 rounded-full border border-line", children: [plans.length, " runs"] })] }), _jsx("div", { className: "space-y-3", children: plans.map(p => (_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-bg border border-line/70", children: [_jsxs("div", { className: "space-y-1 min-w-0", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx("span", { className: "font-mono text-[11px] text-muted bg-white px-2 py-0.5 rounded border border-line", children: new Date(p.createdAt).toLocaleString() }), _jsx("b", { className: "text-sm text-ink", children: p.eventType }), _jsxs("span", { className: "text-xs text-muted", children: ["\u00B7 ", p.date, " \u00B7 \u20B9", p.budget.toLocaleString("en-IN")] })] }), p.verdict && _jsxs("p", { className: "text-xs text-muted truncate", children: ["Verdict: ", p.verdict] })] }), _jsx("button", { type: "button", onClick: () => onOpen(p), className: "shrink-0 text-xs font-semibold bg-white border border-line hover:border-primary/40 text-primary px-3 py-1.5 rounded-lg transition self-start sm:self-center", children: "View Plan" })] }, p.id))) })] }));
}
function About() {
    return (_jsxs(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, className: "card p-6 space-y-3 max-w-2xl", children: [_jsx("h2", { className: "text-xl font-bold text-ink", children: "About The Agent Trio" }), _jsxs("p", { className: "text-sm text-ink/85 leading-relaxed", children: [_jsx("b", { children: "Mastermind" }), " breaks your event into tasks. ", _jsx("b", { children: "Workhorse" }), " turns them into a schedule, budget, and checklist. ", _jsx("b", { children: "Devil's Advocate" }), " reviews the result for budget overruns, conflicts, and risks, requesting revisions when needed."] }), _jsx("p", { className: "text-sm text-muted", children: "Plans are saved to your account. Guests keep their plans on this device until they sign in with Google." })] }));
}
