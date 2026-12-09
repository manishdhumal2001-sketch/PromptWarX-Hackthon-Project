import { clampBudget } from "./budget.js";
export const MAX_REVISIONS = 2;
export function createInitialOrchestrationState() {
    return {
        running: false,
        agents: {
            mastermind: {
                id: "mastermind",
                name: "Mastermind",
                role: "Event Planning Strategist",
                status: "WAITING",
                activity: "Idle",
                currentTask: "Waiting for event brief",
                durationMs: null,
                revisions: 0,
                latestOutput: null,
            },
            workhorse: {
                id: "workhorse",
                name: "Workhorse",
                role: "Schedule, Budget & Checklist Builder",
                status: "WAITING",
                activity: "Idle",
                currentTask: "Waiting for task breakdown",
                durationMs: null,
                revisions: 0,
                latestOutput: null,
            },
            advocate: {
                id: "advocate",
                name: "Devil's Advocate",
                role: "Independent Reviewer & Risk Analyst",
                status: "WAITING",
                activity: "Idle",
                currentTask: "Waiting for deliverable to review",
                durationMs: null,
                revisions: 0,
                latestOutput: null,
            },
        },
        timeline: [],
        revisionHistory: [],
    };
}
function nowTime() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
async function callGeminiAgent(system, userPrompt) {
    const key = import.meta.env.VITE_GEMINI_API_KEY;
    if (!key)
        throw new Error("Missing VITE_GEMINI_API_KEY.");
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: system + " Reply with valid JSON only." }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: { responseMimeType: "application/json" },
        }),
    });
    if (!r.ok) {
        const errText = await r.text().catch(() => "");
        throw new Error(`Gemini API error ${r.status}: ${errText || r.statusText}`);
    }
    const j = await r.json();
    const raw = (j?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/```$/, "");
    return JSON.parse(raw);
}
export async function runMultiAgentWorkflow(briefObj, onUpdate) {
    let state = createInitialOrchestrationState();
    state.running = true;
    const pushTimeline = (agent, message) => {
        state = { ...state, timeline: [...state.timeline, { time: nowTime(), agent, message }] };
        onUpdate(state);
    };
    const setAgent = (id, patch) => {
        state = { ...state, agents: { ...state.agents, [id]: { ...state.agents[id], ...patch } } };
        onUpdate(state);
    };
    const brief = JSON.stringify(briefObj);
    let activeAgent = "mastermind";
    try {
        // 1. MASTERMIND
        activeAgent = "mastermind";
        setAgent("mastermind", { status: "WORKING", activity: "Planning event phases & tasks", currentTask: `Analyzing ${briefObj.eventType} for ${briefObj.guests} guests` });
        pushTimeline("Mastermind", "Started event planning and task breakdown.");
        const t0 = performance.now();
        let plan = await callGeminiAgent("You are Mastermind, an event planning strategist. Break the event into 8-14 concrete tasks grouped by category and outline the day's phases. " +
            'Return {"phases":[string],"tasks":[{"task":string,"category":string}]}.', brief);
        setAgent("mastermind", {
            status: "COMPLETED",
            activity: "Task breakdown complete",
            currentTask: `${Array.isArray(plan.tasks) ? plan.tasks.length : 0} tasks across ${Array.isArray(plan.phases) ? plan.phases.length : 0} phases`,
            durationMs: Math.round(performance.now() - t0),
            latestOutput: plan,
        });
        pushTimeline("Mastermind", "Completed task breakdown.");
        // 2. WORKHORSE
        activeAgent = "workhorse";
        setAgent("workhorse", { status: "WORKING", activity: "Building schedule, budget & checklist", currentTask: `Allocating ₹${briefObj.budget.toLocaleString("en-IN")} budget` });
        pushTimeline("Workhorse", "Started generating schedule, budget, and checklist.");
        const t1 = performance.now();
        let work = await callGeminiAgent("You are Workhorse. Turn the plan into a final deliverable. The total allocated budget amount MUST NOT exceed the user's available budget. " +
            'Return {"schedule":[{"time":"09:00 AM - 10:00 AM","activity":string}],"budget":[{"category":string,"amount":number}],"checklist":[{"task":string}]}.', JSON.stringify({ brief: briefObj, plan }));
        setAgent("workhorse", {
            status: "COMPLETED",
            activity: "Deliverable generated",
            currentTask: `${Array.isArray(work.schedule) ? work.schedule.length : 0} schedule slots, ${Array.isArray(work.checklist) ? work.checklist.length : 0} checklist items`,
            durationMs: Math.round(performance.now() - t1),
            latestOutput: work,
        });
        pushTimeline("Workhorse", "Generated schedule, budget split, and checklist.");
        // 3. DEVIL'S ADVOCATE + REVISION LOOP
        let review = null;
        for (let round = 0; round <= MAX_REVISIONS; round++) {
            activeAgent = "advocate";
            setAgent("advocate", {
                status: "WORKING",
                activity: round === 0 ? "Reviewing full event plan" : `Re-reviewing revised plan (round ${round})`,
                currentTask: "Checking budget overruns, schedule conflicts, capacity & risks",
            });
            pushTimeline("Devil's Advocate", round === 0 ? "Started independent plan review." : `Started revision review #${round}.`);
            const t2 = performance.now();
            const budgetSum = (Array.isArray(work.budget) ? work.budget : []).reduce((s, b) => s + (Number(b.amount) || 0), 0);
            review = await callGeminiAgent("You are Devil's Advocate, an independent reviewer and risk analyst. Review the entire event plan for budget overruns, scheduling conflicts, venue capacity, missing tasks, unrealistic estimates, and risks. " +
                "Set approved=true ONLY if there are no critical budget overruns or severe blocking issues; otherwise set approved=false, specify responsibleAgent ('mastermind' or 'workhorse'), and provide clear actionable feedback. " +
                'Return {"approved":boolean,"responsibleAgent":"mastermind"|"workhorse"|"none","feedback":string,"risks":[{"risk":string,"fix":string,"severity":"low"|"medium"|"high"}],"verdict":string}.', JSON.stringify({ brief: briefObj, plan, work, computedBudgetSum: budgetSum }));
            const budgetExceeded = budgetSum > briefObj.budget;
            const isApproved = Boolean(review.approved) && !budgetExceeded;
            const feedbackMsg = budgetExceeded
                ? `Budget overrun detected (allocated ₹${budgetSum.toLocaleString("en-IN")} > available ₹${briefObj.budget.toLocaleString("en-IN")}). ${review.feedback ?? ""}`.trim()
                : String(review.feedback ?? "Minor improvements needed.");
            if (isApproved || round === MAX_REVISIONS) {
                if (budgetExceeded) {
                    work.budget = clampBudget(work.budget ?? [], briefObj.budget);
                    pushTimeline("System", `Enforced budget cap of ₹${briefObj.budget.toLocaleString("en-IN")} after max revisions.`);
                }
                setAgent("advocate", {
                    status: isApproved ? "COMPLETED" : "NEEDS REVISION",
                    activity: isApproved ? "Final approval granted" : "Revision limit reached; concerns remain",
                    currentTask: isApproved
                        ? `${Array.isArray(review.risks) ? review.risks.length : 0} risks documented`
                        : feedbackMsg,
                    durationMs: Math.round(performance.now() - t2),
                    revisions: round,
                    latestOutput: review,
                });
                pushTimeline("Devil's Advocate", isApproved
                    ? "Approved final event plan."
                    : "Reached the revision limit with unresolved concerns; plan is not approved.");
                break;
            }
            // Needs revision
            const target = review.responsibleAgent === "mastermind" ? "mastermind" : "workhorse";
            setAgent("advocate", {
                status: "NEEDS REVISION",
                activity: `Requested revision from ${target === "mastermind" ? "Mastermind" : "Workhorse"}`,
                currentTask: feedbackMsg,
                durationMs: Math.round(performance.now() - t2),
                revisions: round + 1,
                latestOutput: review,
            });
            state = { ...state, revisionHistory: [...state.revisionHistory, { round: round + 1, target, feedback: feedbackMsg }] };
            onUpdate(state);
            pushTimeline("Devil's Advocate", `Sent revision feedback to ${target === "mastermind" ? "Mastermind" : "Workhorse"}: ${feedbackMsg}`);
            if (target === "mastermind") {
                activeAgent = "mastermind";
                setAgent("mastermind", { status: "NEEDS REVISION", activity: "Revising task breakdown", currentTask: feedbackMsg });
                pushTimeline("Mastermind", `Revising plan (revision #${state.agents.mastermind.revisions + 1}).`);
                const tr = performance.now();
                plan = await callGeminiAgent("You are Mastermind. Revise your event phases and tasks to address the Devil's Advocate feedback. " +
                    'Return {"phases":[string],"tasks":[{"task":string,"category":string}]}.', JSON.stringify({ brief: briefObj, previousPlan: plan, feedback: feedbackMsg }));
                setAgent("mastermind", {
                    status: "COMPLETED",
                    activity: "Revision complete",
                    currentTask: `${Array.isArray(plan.tasks) ? plan.tasks.length : 0} tasks updated`,
                    durationMs: Math.round(performance.now() - tr),
                    revisions: state.agents.mastermind.revisions + 1,
                    latestOutput: plan,
                });
                pushTimeline("Mastermind", "Completed plan revision.");
            }
            // Workhorse updates/revises deliverables
            activeAgent = "workhorse";
            setAgent("workhorse", { status: "NEEDS REVISION", activity: "Revising schedule, budget & checklist", currentTask: feedbackMsg });
            pushTimeline("Workhorse", `Revising deliverables (revision #${state.agents.workhorse.revisions + 1}).`);
            const tw = performance.now();
            work = await callGeminiAgent("You are Workhorse. Revise the schedule, budget, and checklist to fix all feedback. The total budget MUST NOT exceed the user's available budget. " +
                'Return {"schedule":[{"time":"09:00 AM - 10:00 AM","activity":string}],"budget":[{"category":string,"amount":number}],"checklist":[{"task":string}]}.', JSON.stringify({ brief: briefObj, plan, previousWork: work, feedback: feedbackMsg }));
            setAgent("workhorse", {
                status: "COMPLETED",
                activity: "Revision complete",
                currentTask: "Deliverable updated for re-review",
                durationMs: Math.round(performance.now() - tw),
                revisions: state.agents.workhorse.revisions + 1,
                latestOutput: work,
            });
            pushTimeline("Workhorse", "Completed deliverable revision.");
        }
        state = { ...state, running: false };
        onUpdate(state);
        const safeBudget = clampBudget(Array.isArray(work.budget) ? work.budget : [], briefObj.budget);
        return {
            schedule: Array.isArray(work.schedule) ? work.schedule : [],
            budgetSplit: safeBudget,
            checklist: (Array.isArray(work.checklist) ? work.checklist : []).map((c) => ({ task: String(c.task ?? ""), done: false })),
            risks: Array.isArray(review?.risks) ? review.risks : [],
            verdict: String(review?.verdict ?? ""),
        };
    }
    catch (err) {
        setAgent(activeAgent, { status: "FAILED", activity: "Execution failed", currentTask: err?.message ?? "Unknown error" });
        pushTimeline(state.agents[activeAgent].name, `Failed: ${err?.message ?? "Unknown error"}`);
        state = { ...state, running: false };
        onUpdate(state);
        throw err;
    }
}
