import {useState} from "react";
import {X, RotateCcw} from "lucide-react";
import {AgentId, OrchestrationState} from "../agents";
import AgentLogo, {AGENT_META} from "./AgentLogo";

function Connector({active, color}: {active: boolean; color: string}) {
  return (
    <div className="hidden sm:flex items-center justify-center w-8 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 36 16" className="w-8 h-4 overflow-visible">
        <line x1="2" y1="8" x2="28" y2="8" stroke={active ? color : "#cbd5e1"} strokeWidth="2.2" strokeLinecap="round"/>
        <polyline points="24,4 30,8 24,12" fill="none" stroke={active ? color : "#cbd5e1"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
        {active && (
          <circle r="3" fill={color}>
            <animateMotion dur="1.1s" repeatCount="indefinite" path="M2,8 L29,8"/>
          </circle>
        )}
      </svg>
    </div>
  );
}

export default function AgentWorkflow({orch}: {orch: OrchestrationState}) {
  const [selected, setSelected] = useState<AgentId | null>(null);
  const {mastermind, workhorse, advocate} = orch.agents;

  const allCompleted =
    !orch.running &&
    mastermind.status === "COMPLETED" &&
    workhorse.status === "COMPLETED" &&
    advocate.status === "COMPLETED";

  const link1Active = mastermind.status === "COMPLETED" && (workhorse.status === "WORKING" || workhorse.status === "NEEDS REVISION");
  const link2Active = workhorse.status === "COMPLETED" && advocate.status === "WORKING";

  const revisingTarget: AgentId | null =
    mastermind.status === "NEEDS REVISION"
      ? "mastermind"
      : workhorse.status === "NEEDS REVISION"
      ? "workhorse"
      : advocate.status === "NEEDS REVISION"
      ? orch.revisionHistory[orch.revisionHistory.length - 1]?.target ?? "workhorse"
      : null;

  const picked = selected ? orch.agents[selected] : null;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-1">
        <AgentLogo
          agentId="mastermind"
          status={mastermind.status}
          isWorkflowRunning={orch.running}
          isApproved={allCompleted}
          onClick={() => setSelected(s => (s === "mastermind" ? null : "mastermind"))}
        />
        <Connector active={link1Active} color="#22A66A"/>
        <AgentLogo
          agentId="workhorse"
          status={workhorse.status}
          isWorkflowRunning={orch.running}
          isApproved={allCompleted}
          onClick={() => setSelected(s => (s === "workhorse" ? null : "workhorse"))}
        />
        <Connector active={link2Active} color="#F2A43A"/>
        <AgentLogo
          agentId="advocate"
          status={advocate.status}
          isWorkflowRunning={orch.running}
          isApproved={allCompleted}
          onClick={() => setSelected(s => (s === "advocate" ? null : "advocate"))}
        />
      </div>

      {/* Animated feedback loop indicator when Devil's Advocate requests revision */}
      {revisingTarget && (
        <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-warn/15 px-3 py-1 rounded-full animate-pulse">
          <RotateCcw size={13}/>
          <span>Devil's Advocate → Feedback sent to {AGENT_META[revisingTarget].name} for revision</span>
        </div>
      )}

      {/* Click detail panel */}
      {picked && (
        <div className="w-full max-w-md bg-white border border-primary/15 rounded-xl p-3 text-xs shadow-sm space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{background: AGENT_META[picked.id].color}}/>
              <b className="text-sm text-ink">{picked.name}</b>
              <span className="text-ink/50">· {picked.status}</span>
            </div>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close agent details" className="text-ink/40 hover:text-ink">
              <X size={14}/>
            </button>
          </div>
          <p className="text-ink/70">{AGENT_META[picked.id].roleDesc}</p>
          <div className="flex flex-wrap gap-3 pt-1 text-ink/80">
            <span><b>Activity:</b> {picked.activity}</span>
            {picked.durationMs !== null && <span><b>Time:</b> {(picked.durationMs / 1000).toFixed(2)}s</span>}
            <span><b>Revisions:</b> {picked.revisions}</span>
          </div>
          <p className="text-ink/60 truncate"><b>Latest:</b> {picked.currentTask}</p>
        </div>
      )}
    </div>
  );
}
