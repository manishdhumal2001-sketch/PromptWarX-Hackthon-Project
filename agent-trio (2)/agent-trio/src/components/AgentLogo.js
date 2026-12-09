import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { CheckCircle2, AlertTriangle } from "lucide-react";
export const AGENT_META = {
    mastermind: {
        name: "Mastermind",
        color: "#6541C8",
        shortDesc: "Plans & breaks tasks",
        roleDesc: "Breaks the event into structured phases and concrete tasks.",
        activeText: "Analyzing requirements...",
    },
    workhorse: {
        name: "Workhorse",
        color: "#22A66A",
        shortDesc: "Executes & creates plan",
        roleDesc: "Builds the timetable, budget allocation, and checklist.",
        activeText: "Building your event plan...",
    },
    advocate: {
        name: "Devil's Advocate",
        color: "#F2A43A",
        shortDesc: "Reviews & finds issues",
        roleDesc: "Audits budget, schedule, and risks—requesting revisions if needed.",
        activeText: "Reviewing for mistakes...",
    },
};
export default function AgentLogo({ agentId, status = "WAITING", isWorkflowRunning = false, isApproved = false, onClick, }) {
    const meta = AGENT_META[agentId];
    const isWorking = status === "WORKING";
    const isCompleted = status === "COMPLETED";
    const isRevision = status === "NEEDS REVISION";
    const isFailed = status === "FAILED";
    const isDimmed = isWorkflowRunning && status === "WAITING";
    const ringClass = isApproved
        ? "ring-2 ring-ok bg-ok/5"
        : isWorking
            ? "ring-2 ring-offset-1 shadow-md bg-white"
            : isRevision
                ? "ring-2 ring-warn bg-warn/5"
                : isFailed
                    ? "ring-2 ring-red-500 bg-red-50"
                    : "bg-white/80";
    return (_jsxs("button", { type: "button", onClick: onClick, title: meta.roleDesc, className: `group relative flex flex-col items-center rounded-2xl p-2.5 transition-all duration-200 hover:scale-105 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/40 w-28 sm:w-32 ${ringClass} ${isDimmed ? "opacity-55" : "opacity-100"}`, style: isWorking ? { boxShadow: `0 6px 20px -4px ${meta.color}40`, borderColor: meta.color } : undefined, children: [isCompleted && (_jsx("span", { className: "absolute -top-1.5 -right-1.5 bg-white rounded-full text-ok shadow-sm", "aria-label": "Completed", children: _jsx(CheckCircle2, { size: 18 }) })), isRevision && (_jsx("span", { className: "absolute -top-1.5 -right-1.5 bg-white rounded-full text-amber-600 shadow-sm p-0.5", "aria-label": "Needs revision", children: _jsx(AlertTriangle, { size: 15 }) })), _jsxs("div", { className: "anim-float relative w-16 h-16", children: [agentId === "mastermind" && _jsx(MastermindSvg, { active: isWorking, color: meta.color }), agentId === "workhorse" && _jsx(WorkhorseSvg, { active: isWorking, color: meta.color }), agentId === "advocate" && _jsx(AdvocateSvg, { active: isWorking, color: meta.color })] }), _jsx("b", { className: "text-xs sm:text-sm mt-1 text-ink", children: meta.name }), _jsxs("span", { className: "text-[11px] leading-tight text-center min-h-[28px] flex items-center justify-center", children: [isWorking ? (_jsx("span", { className: "font-semibold", style: { color: meta.color }, children: meta.activeText })) : isRevision ? (_jsx("span", { className: "font-semibold text-amber-700", children: "Revising plan..." })) : isApproved ? (_jsx("span", { className: "font-semibold text-ok", children: "Approved" })) : (_jsx("span", { className: "text-ink/60 group-hover:hidden", children: meta.shortDesc })), !isWorking && !isRevision && !isApproved && (_jsxs("span", { className: "hidden group-hover:inline text-primary font-medium", children: [meta.shortDesc, " \u00B7 Click"] }))] })] }));
}
function MastermindSvg({ active, color }) {
    return (_jsxs("svg", { viewBox: "0 0 64 64", className: "w-full h-full overflow-visible", "aria-hidden": "true", children: [_jsx("circle", { cx: "32", cy: "34", r: "26", fill: color, fillOpacity: active ? ".18" : ".10", stroke: color, strokeWidth: "1.8" }), _jsx("circle", { cx: "15", cy: "14", r: "2", fill: color, className: "anim-particle" }), _jsx("circle", { cx: "49", cy: "12", r: "2.2", fill: color, className: "anim-particle", style: { animationDelay: "0.7s" } }), _jsx("circle", { cx: "32", cy: "6", r: "1.8", fill: color, className: "anim-particle", style: { animationDelay: "1.3s" } }), _jsx("path", { d: "M24 17c0-4 16-4 16 0", stroke: color, strokeWidth: "2.5", strokeLinecap: "round", fill: "none", className: "anim-brain" }), _jsx("circle", { cx: "32", cy: "13", r: "3", fill: color, className: "anim-brain" }), _jsx("rect", { x: "16", y: "20", width: "32", height: "25", rx: "10", fill: "#1d1b4b" }), _jsx("ellipse", { cx: "26", cy: "32", rx: "3.5", ry: "4", fill: "#c4b5fd", className: "anim-blink" }), _jsx("ellipse", { cx: "38", cy: "32", rx: "3.5", ry: "4", fill: "#c4b5fd", className: "anim-blink" }), _jsx("rect", { x: "11", y: "28", width: "4", height: "9", rx: "2", fill: color }), _jsx("rect", { x: "49", y: "28", width: "4", height: "9", rx: "2", fill: color }), _jsx("path", { d: "M26 40q6 3 12 0", stroke: "#c4b5fd", strokeWidth: "2", strokeLinecap: "round", fill: "none" })] }));
}
function WorkhorseSvg({ active, color }) {
    return (_jsxs("svg", { viewBox: "0 0 64 64", className: "w-full h-full overflow-visible", "aria-hidden": "true", children: [_jsx("circle", { cx: "32", cy: "34", r: "26", fill: color, fillOpacity: active ? ".18" : ".10", stroke: color, strokeWidth: "1.8" }), _jsx("circle", { cx: "51", cy: "16", r: "3.5", fill: color, className: "anim-pulse-dot" }), _jsxs("g", { className: active ? "anim-gear-fast" : "anim-gear", style: { transformOrigin: "17px 14px" }, children: [_jsx("circle", { cx: "17", cy: "14", r: "5", fill: "none", stroke: color, strokeWidth: "2.2", strokeDasharray: "3 2" }), _jsx("circle", { cx: "17", cy: "14", r: "2", fill: color })] }), _jsx("rect", { x: "16", y: "20", width: "32", height: "25", rx: "9", fill: "#1d1b4b" }), _jsx("circle", { cx: "26", cy: "32", r: "3.8", fill: "#6ee7b7", className: "anim-blink" }), _jsx("circle", { cx: "38", cy: "32", r: "3.8", fill: "#6ee7b7", className: "anim-blink" }), _jsx("rect", { x: "26", y: "39", width: "12", height: "2.5", rx: "1.2", fill: "#6ee7b7" }), _jsx("g", { className: active ? "anim-hand-fast" : "anim-hand", children: _jsx("rect", { x: "48", y: "32", width: "7", height: "12", rx: "3.5", fill: color }) })] }));
}
function AdvocateSvg({ active, color }) {
    return (_jsxs("svg", { viewBox: "0 0 64 64", className: "w-full h-full overflow-visible", "aria-hidden": "true", children: [_jsx("circle", { cx: "32", cy: "34", r: "26", fill: color, fillOpacity: active ? ".18" : ".10", stroke: color, strokeWidth: "1.8" }), _jsx("circle", { cx: "14", cy: "16", r: "3.5", fill: color, className: "anim-pulse-dot" }), _jsx("rect", { x: "16", y: "20", width: "32", height: "25", rx: "10", fill: "#1d1b4b" }), _jsx("line", { x1: "20", y1: "32", x2: "44", y2: "32", stroke: color, strokeWidth: "1.6", className: "anim-scan" }), _jsx("circle", { cx: "26", cy: "32", r: "3.6", fill: "#fcd34d", className: "anim-blink" }), _jsx("circle", { cx: "38", cy: "32", r: "3.6", fill: "#fcd34d", className: "anim-blink" }), _jsx("path", { d: "M26 40h12", stroke: "#fcd34d", strokeWidth: "2.2", strokeLinecap: "round" }), _jsxs("g", { className: "anim-lens", children: [_jsx("circle", { cx: "47", cy: "40", r: "6", fill: "#fff7ed", fillOpacity: "0.85", stroke: color, strokeWidth: "2.2" }), _jsx("line", { x1: "51.5", y1: "44.5", x2: "56", y2: "49", stroke: color, strokeWidth: "2.8", strokeLinecap: "round" })] })] }));
}
