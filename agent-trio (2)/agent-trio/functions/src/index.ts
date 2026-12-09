import {onCall, HttpsError} from "firebase-functions/v2/https";
import {defineSecret, defineString} from "firebase-functions/params";
import {initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";

initializeApp();
const KEY = defineSecret("LLM_API_KEY"); // firebase functions:secrets:set LLM_API_KEY
// Provider is configurable: any OpenAI-compatible endpoint.
const BASE = defineString("LLM_BASE_URL", {default: "https://api.openai.com/v1"});
const MODEL = defineString("LLM_MODEL", {default: "gpt-4o-mini"});

async function agent(system: string, user: string): Promise<any> {
  const r = await fetch(`${BASE.value()}/chat/completions`, {
    method: "POST",
    headers: {"Content-Type": "application/json", Authorization: `Bearer ${KEY.value()}`},
    body: JSON.stringify({model: MODEL.value(), response_format: {type: "json_object"},
      messages: [{role: "system", content: system + " Reply with valid JSON only."}, {role: "user", content: user}]}),
  });
  if (!r.ok) throw new HttpsError("internal", `LLM error ${r.status}`);
  const j: any = await r.json();
  return JSON.parse(j.choices[0].message.content);
}

export const generatePlan = onCall({secrets: [KEY], enforceAppCheck: true, timeoutSeconds: 120}, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  const {eventType, date, budget, guests} = req.data ?? {};
  if (!eventType || !date || !(budget > 0) || !(guests > 0)) throw new HttpsError("invalid-argument", "Fill in all fields.");
  const brief = JSON.stringify({eventType, date, budget, guests, currency: "INR"});

  // 1. Mastermind: plans and breaks the event into tasks
  const plan = await agent(
    "You are Mastermind, an event planning strategist. Break the event into 8-14 concrete tasks grouped by category and outline the day's phases. " +
    'Return {"phases":[string],"tasks":[{"task":string,"category":string}]}.', brief);

  // 2. Workhorse: executes the plan into schedule, budget, checklist
  const work = await agent(
    "You are Workhorse. Turn the plan into a final deliverable. Budget amounts must sum to at most the total budget. " +
    'Return {"schedule":[{"time":"09:00 AM - 10:00 AM","activity":string}],"budget":[{"category":string,"amount":number}],"checklist":[{"task":string}]}.',
    JSON.stringify({brief: JSON.parse(brief), plan}));

  // 3. Devil's Advocate: reviews and finds issues
  const review = await agent(
    "You are the Devil's Advocate. Critically review the plan for risks (weather, overruns, safety, timing, crowd). " +
    'Return {"risks":[{"risk":string,"fix":string,"severity":"low"|"medium"|"high"}],"verdict":string}.',
    JSON.stringify({brief: JSON.parse(brief), work}));

  const doc = {uid: req.auth.uid, eventType, date, budget, guests, createdAt: Date.now(),
    schedule: work.schedule ?? [], budgetSplit: work.budget ?? [],
    checklist: (work.checklist ?? []).map((c: any) => ({task: c.task, done: false})),
    risks: review.risks ?? [], verdict: review.verdict ?? ""};
  const ref = await getFirestore().collection("plans").add(doc);
  return {id: ref.id};
});
