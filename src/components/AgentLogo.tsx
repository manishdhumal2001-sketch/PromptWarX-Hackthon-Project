import {CheckCircle2, AlertTriangle} from "lucide-react";
import {AgentId, AgentStatus} from "../agents";

export const AGENT_META: Record<AgentId, {name: string; color: string; shortDesc: string; roleDesc: string; activeText: string}> = {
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

interface AgentLogoProps {
  agentId: AgentId;
  status?: AgentStatus;
  isWorkflowRunning?: boolean;
  isApproved?: boolean;
  onClick?: () => void;
}

export default function AgentLogo({
  agentId,
  status = "WAITING",
  isWorkflowRunning = false,
  isApproved = false,
  onClick,
}: AgentLogoProps) {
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

  return (
    <button
      type="button"
      onClick={onClick}
      title={meta.roleDesc}
      className={`group relative flex flex-col items-center rounded-2xl p-2.5 transition-all duration-200 hover:scale-105 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/40 w-28 sm:w-32 ${ringClass} ${isDimmed ? "opacity-55" : "opacity-100"}`}
      style={isWorking ? {boxShadow: `0 6px 20px -4px ${meta.color}40`, borderColor: meta.color} : undefined}
    >
      {/* Status badge */}
      {isCompleted && (
        <span className="absolute -top-1.5 -right-1.5 bg-white rounded-full text-ok shadow-sm" aria-label="Completed">
          <CheckCircle2 size={18}/>
        </span>
      )}
      {isRevision && (
        <span className="absolute -top-1.5 -right-1.5 bg-white rounded-full text-amber-600 shadow-sm p-0.5" aria-label="Needs revision">
          <AlertTriangle size={15}/>
        </span>
      )}

      {/* Robot SVG */}
      <div className="anim-float relative w-16 h-16">
        {agentId === "mastermind" && <MastermindSvg active={isWorking} color={meta.color}/>}
        {agentId === "workhorse" && <WorkhorseSvg active={isWorking} color={meta.color}/>}
        {agentId === "advocate" && <AdvocateSvg active={isWorking} color={meta.color}/>}
      </div>

      {/* Name & Status */}
      <b className="text-xs sm:text-sm mt-1 text-ink">{meta.name}</b>
      <span className="text-[11px] leading-tight text-center min-h-[28px] flex items-center justify-center">
        {isWorking ? (
          <span className="font-semibold" style={{color: meta.color}}>{meta.activeText}</span>
        ) : isRevision ? (
          <span className="font-semibold text-amber-700">Revising plan...</span>
        ) : isApproved ? (
          <span className="font-semibold text-ok">Approved</span>
        ) : (
          <span className="text-ink/60 group-hover:hidden">{meta.shortDesc}</span>
        )}
        {!isWorking && !isRevision && !isApproved && (
          <span className="hidden group-hover:inline text-primary font-medium">{meta.shortDesc} · Click</span>
        )}
      </span>
    </button>
  );
}

function MastermindSvg({active, color}: {active: boolean; color: string}) {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible" aria-hidden="true">
      <circle cx="32" cy="34" r="26" fill={color} fillOpacity={active ? ".18" : ".10"} stroke={color} strokeWidth="1.8"/>
      {/* Thinking particles */}
      <circle cx="15" cy="14" r="2" fill={color} className="anim-particle"/>
      <circle cx="49" cy="12" r="2.2" fill={color} className="anim-particle" style={{animationDelay: "0.7s"}}/>
      <circle cx="32" cy="6" r="1.8" fill={color} className="anim-particle" style={{animationDelay: "1.3s"}}/>
      {/* Brain indicator */}
      <path d="M24 17c0-4 16-4 16 0" stroke={color} strokeWidth="2.5" strokeLinecap="round" fill="none" className="anim-brain"/>
      <circle cx="32" cy="13" r="3" fill={color} className="anim-brain"/>
      {/* Head */}
      <rect x="16" y="20" width="32" height="25" rx="10" fill="#1d1b4b"/>
      {/* Eyes */}
      <ellipse cx="26" cy="32" rx="3.5" ry="4" fill="#c4b5fd" className="anim-blink"/>
      <ellipse cx="38" cy="32" rx="3.5" ry="4" fill="#c4b5fd" className="anim-blink"/>
      {/* Ears */}
      <rect x="11" y="28" width="4" height="9" rx="2" fill={color}/>
      <rect x="49" y="28" width="4" height="9" rx="2" fill={color}/>
      {/* Smile */}
      <path d="M26 40q6 3 12 0" stroke="#c4b5fd" strokeWidth="2" strokeLinecap="round" fill="none"/>
    </svg>
  );
}

function WorkhorseSvg({active, color}: {active: boolean; color: string}) {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible" aria-hidden="true">
      <circle cx="32" cy="34" r="26" fill={color} fillOpacity={active ? ".18" : ".10"} stroke={color} strokeWidth="1.8"/>
      {/* Status pulse */}
      <circle cx="51" cy="16" r="3.5" fill={color} className="anim-pulse-dot"/>
      {/* Rotating gear */}
      <g className={active ? "anim-gear-fast" : "anim-gear"} style={{transformOrigin: "17px 14px"}}>
        <circle cx="17" cy="14" r="5" fill="none" stroke={color} strokeWidth="2.2" strokeDasharray="3 2"/>
        <circle cx="17" cy="14" r="2" fill={color}/>
      </g>
      {/* Head */}
      <rect x="16" y="20" width="32" height="25" rx="9" fill="#1d1b4b"/>
      <circle cx="26" cy="32" r="3.8" fill="#6ee7b7" className="anim-blink"/>
      <circle cx="38" cy="32" r="3.8" fill="#6ee7b7" className="anim-blink"/>
      <rect x="26" y="39" width="12" height="2.5" rx="1.2" fill="#6ee7b7"/>
      {/* Moving hand */}
      <g className={active ? "anim-hand-fast" : "anim-hand"}>
        <rect x="48" y="32" width="7" height="12" rx="3.5" fill={color}/>
      </g>
    </svg>
  );
}

function AdvocateSvg({active, color}: {active: boolean; color: string}) {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible" aria-hidden="true">
      <circle cx="32" cy="34" r="26" fill={color} fillOpacity={active ? ".18" : ".10"} stroke={color} strokeWidth="1.8"/>
      {/* Status pulse */}
      <circle cx="14" cy="16" r="3.5" fill={color} className="anim-pulse-dot"/>
      {/* Head */}
      <rect x="16" y="20" width="32" height="25" rx="10" fill="#1d1b4b"/>
      {/* Scanning beam */}
      <line x1="20" y1="32" x2="44" y2="32" stroke={color} strokeWidth="1.6" className="anim-scan"/>
      {/* Eyes */}
      <circle cx="26" cy="32" r="3.6" fill="#fcd34d" className="anim-blink"/>
      <circle cx="38" cy="32" r="3.6" fill="#fcd34d" className="anim-blink"/>
      <path d="M26 40h12" stroke="#fcd34d" strokeWidth="2.2" strokeLinecap="round"/>
      {/* Magnifying glass */}
      <g className="anim-lens">
        <circle cx="47" cy="40" r="6" fill="#fff7ed" fillOpacity="0.85" stroke={color} strokeWidth="2.2"/>
        <line x1="51.5" y1="44.5" x2="56" y2="49" stroke={color} strokeWidth="2.8" strokeLinecap="round"/>
      </g>
    </svg>
  );
}
