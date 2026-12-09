import {useState} from "react";
import {Bot, Clock, RefreshCw, Activity, ChevronDown, ChevronUp} from "lucide-react";
import {motion} from "framer-motion";
import {AgentId, AgentStatus, OrchestrationState} from "./agents";
import AgentWorkflow from "./components/AgentWorkflow";

const STATUS_STYLE: Record<AgentStatus, string> = {
  WAITING: "bg-slate-100 text-muted border border-line",
  WORKING: "bg-lavender text-primary border border-primary/20 animate-pulse",
  COMPLETED: "bg-ok/10 text-ok border border-ok/20",
  "NEEDS REVISION": "bg-warn/15 text-amber-800 border border-warn/30",
  FAILED: "bg-danger/10 text-danger border border-danger/20",
};

const AGENT_COLORS: Record<AgentId, string> = {
  mastermind: "#6941C6",
  workhorse: "#16A36A",
  advocate: "#EAA23B",
};

export default function ControlCenter({orch}: {orch: OrchestrationState}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const cards = [orch.agents.mastermind, orch.agents.workhorse, orch.agents.advocate];

  const toggle = (id: string) => setExpanded(prev => ({...prev, [id]: !prev[id]}));

  return (
    <motion.div initial={{opacity: 0, y: 6}} animate={{opacity: 1, y: 0}} className="space-y-5">
      <div className="card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2 text-ink">
            <span className="w-9 h-9 rounded-xl bg-lavender text-primary grid place-items-center"><Activity size={20}/></span>
            Agent Control Center
          </h2>
          <p className="text-sm text-muted mt-0.5">Live multi-agent execution, revision loop status, and activity timeline.</p>
        </div>
        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${orch.running ? "bg-lavender text-primary border border-primary/20" : "bg-slate-100 text-muted border border-line"}`}>
          {orch.running ? "WORKFLOW RUNNING" : "IDLE / READY"}
        </span>
      </div>

      {/* Live Workflow Visualization */}
      <div className="card p-5 bg-saas-hero">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Live Collaboration Pipeline</div>
        <AgentWorkflow orch={orch}/>
      </div>

      {/* Three Agent Cards */}
      <div className="grid lg:grid-cols-3 gap-4">
        {cards.map(a => {
          const isOpen = Boolean(expanded[a.id]);
          return (
            <div key={a.id} className="card p-5 flex flex-col gap-3 border-t-4 transition-shadow hover:shadow-md" style={{borderTopColor: AGENT_COLORS[a.id]}}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-lg flex items-center gap-2 text-ink">
                    <Bot size={20} style={{color: AGENT_COLORS[a.id]}}/>
                    {a.name}
                  </h3>
                  <p className="text-xs text-muted">{a.role}</p>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${STATUS_STYLE[a.status]}`}>
                  {a.status}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-muted text-[11px] font-semibold uppercase tracking-wide block">Current Activity</span>
                  <p className="font-medium text-ink">{a.activity}</p>
                </div>
                <div>
                  <span className="text-muted text-[11px] font-semibold uppercase tracking-wide block">Current Task</span>
                  <p className="text-muted text-xs leading-relaxed">{a.currentTask}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line text-xs">
                <div className="bg-bg rounded-xl p-2.5 border border-line/60">
                  <span className="text-muted flex items-center gap-1"><Clock size={12}/>Execution Time</span>
                  <b className="text-sm text-ink block mt-0.5">{a.durationMs !== null ? `${(a.durationMs / 1000).toFixed(2)}s` : "—"}</b>
                </div>
                <div className="bg-bg rounded-xl p-2.5 border border-line/60">
                  <span className="text-muted flex items-center gap-1"><RefreshCw size={12}/>Revisions</span>
                  <b className="text-sm text-ink block mt-0.5">{a.revisions}</b>
                </div>
              </div>

              <div className="mt-auto pt-1">
                <button
                  type="button"
                  onClick={() => toggle(a.id)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-primary hover:bg-lavender/60 px-2.5 py-1.5 rounded-lg transition"
                >
                  <span>Latest Output</span>
                  {isOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                </button>
                {isOpen && (
                  <pre className="mt-2 bg-bg border border-line rounded-xl p-3 text-[11px] overflow-auto max-h-48 text-ink/80">
                    {a.latestOutput ? JSON.stringify(a.latestOutput, null, 2) : "No output yet."}
                  </pre>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Activity Timeline */}
      <div className="card p-5 space-y-3">
        <h3 className="font-bold text-lg text-ink">Activity Timeline</h3>
        {orch.timeline.length === 0 ? (
          <p className="text-sm text-muted">No activity yet. Generate a plan from Home to watch the agents collaborate in real time.</p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {orch.timeline.map((t, i) => (
              <motion.li
                key={i}
                initial={{opacity: 0, x: -6}}
                animate={{opacity: 1, x: 0}}
                className="flex flex-wrap gap-2.5 items-baseline border-b border-line pb-2 last:border-0"
              >
                <span className="font-mono text-xs text-muted shrink-0 bg-bg px-2 py-0.5 rounded-md border border-line">{t.time}</span>
                <b className="text-primary shrink-0">{t.agent}</b>
                <span className="text-ink/85">{t.message}</span>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}
