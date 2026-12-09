import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { X, RotateCcw } from "lucide-react";
import AgentLogo, { AGENT_META } from "./AgentLogo";
function Connector({ active, color }) {
    return (_jsx("div", { className: "hidden sm:flex items-center justify-center w-8 shrink-0", "aria-hidden": "true", children: _jsxs("svg", { viewBox: "0 0 36 16", className: "w-8 h-4 overflow-visible", children: [_jsx("line", { x1: "2", y1: "8", x2: "28", y2: "8", stroke: active ? color : "#cbd5e1", strokeWidth: "2.2", strokeLinecap: "round" }), _jsx("polyline", { points: "24,4 30,8 24,12", fill: "none", stroke: active ? color : "#cbd5e1", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round" }), active && (_jsx("circle", { r: "3", fill: color, children: _jsx("animateMotion", { dur: "1.1s", repeatCount: "indefinite", path: "M2,8 L29,8" }) }))] }) }));
}
export default function AgentWorkflow({ orch }) {
    const [selected, setSelected] = useState(null);
    const { mastermind, workhorse, advocate } = orch.agents;
    const allCompleted = !orch.running &&
        mastermind.status === "COMPLETED" &&
        workhorse.status === "COMPLETED" &&
        advocate.status === "COMPLETED";
    const link1Active = mastermind.status === "COMPLETED" && (workhorse.status === "WORKING" || workhorse.status === "NEEDS REVISION");
    const link2Active = workhorse.status === "COMPLETED" && advocate.status === "WORKING";
    const revisingTarget = mastermind.status === "NEEDS REVISION"
        ? "mastermind"
        : workhorse.status === "NEEDS REVISION"
            ? "workhorse"
            : advocate.status === "NEEDS REVISION"
                ? orch.revisionHistory[orch.revisionHistory.length - 1]?.target ?? "workhorse"
                : null;
    const picked = selected ? orch.agents[selected] : null;
    return (_jsxs("div", { className: "flex flex-col items-center gap-2", children: [_jsxs("div", { className: "flex flex-wrap justify-center items-center gap-2 sm:gap-1", children: [_jsx(AgentLogo, { agentId: "mastermind", status: mastermind.status, isWorkflowRunning: orch.running, isApproved: allCompleted, onClick: () => setSelected(s => (s === "mastermind" ? null : "mastermind")) }), _jsx(Connector, { active: link1Active, color: "#22A66A" }), _jsx(AgentLogo, { agentId: "workhorse", status: workhorse.status, isWorkflowRunning: orch.running, isApproved: allCompleted, onClick: () => setSelected(s => (s === "workhorse" ? null : "workhorse")) }), _jsx(Connector, { active: link2Active, color: "#F2A43A" }), _jsx(AgentLogo, { agentId: "advocate", status: advocate.status, isWorkflowRunning: orch.running, isApproved: allCompleted, onClick: () => setSelected(s => (s === "advocate" ? null : "advocate")) })] }), revisingTarget && (_jsxs("div", { className: "flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-warn/15 px-3 py-1 rounded-full animate-pulse", children: [_jsx(RotateCcw, { size: 13 }), _jsxs("span", { children: ["Devil's Advocate \u2192 Feedback sent to ", AGENT_META[revisingTarget].name, " for revision"] })] })), picked && (_jsxs("div", { className: "w-full max-w-md bg-white border border-primary/15 rounded-xl p-3 text-xs shadow-sm space-y-1.5", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "w-2.5 h-2.5 rounded-full", style: { background: AGENT_META[picked.id].color } }), _jsx("b", { className: "text-sm text-ink", children: picked.name }), _jsxs("span", { className: "text-ink/50", children: ["\u00B7 ", picked.status] })] }), _jsx("button", { type: "button", onClick: () => setSelected(null), "aria-label": "Close agent details", className: "text-ink/40 hover:text-ink", children: _jsx(X, { size: 14 }) })] }), _jsx("p", { className: "text-ink/70", children: AGENT_META[picked.id].roleDesc }), _jsxs("div", { className: "flex flex-wrap gap-3 pt-1 text-ink/80", children: [_jsxs("span", { children: [_jsx("b", { children: "Activity:" }), " ", picked.activity] }), picked.durationMs !== null && _jsxs("span", { children: [_jsx("b", { children: "Time:" }), " ", (picked.durationMs / 1000).toFixed(2), "s"] }), _jsxs("span", { children: [_jsx("b", { children: "Revisions:" }), " ", picked.revisions] })] }), _jsxs("p", { className: "text-ink/60 truncate", children: [_jsx("b", { children: "Latest:" }), " ", picked.currentTask] })] }))] }));
}
