# The Agent Trio – AI Event Planner

**Three AI agents. One perfect plan.**  
A multi-agent AI SaaS web application that plans, schedules, budgets, and critically audits events using a structured three-agent collaboration loop.

**Live Deployment:** https://agent-trio-1.web.app

---

## 1. Problem Statement

Planning an event—whether a college fest, workshop, conference, or wedding—requires coordinating multiple interdependent tasks:
- Breaking high-level event goals into concrete, categorized action items.
- Creating a realistic time-slotted schedule and allocating a budget that **never exceeds** the available funds.
- Identifying hidden risks (weather, timing conflicts, venue capacity, safety, and budget overruns) before execution.

Single-prompt AI responses often miss constraints, exceed budgets, or skip critical review steps.

---

## 2. Proposed Solution

**The Agent Trio** solves this with an automated **three-agent collaboration workflow** where each agent has independent instructions, structured JSON output, and an iterative revision loop:
1. **Mastermind (Purple)** – Strategist that breaks the event into phases and 8–14 concrete tasks.
2. **Workhorse (Green)** – Builder that turns the breakdown into a time-slotted schedule, category-wise budget split, and actionable checklist.
3. **Devil's Advocate (Orange)** – Independent reviewer that audits the plan for budget overruns, scheduling conflicts, capacity issues, and risks—sending structured feedback back to the responsible agent for revision (up to `MAX_REVISIONS = 2`) before final approval.

---

## 3. Key Features

- **Multi-Agent Collaboration & Validation Loop**: Automated **Mastermind → Workhorse → Devil's Advocate** pipeline with programmatic budget-cap enforcement (`clampBudget`) and a 2-round maximum revision limit.
- **Animated AI Agent Characters & Workflow**: Custom lightweight SVG/CSS animated robots (`AgentLogo` and `AgentWorkflow`) that reflect real-time execution statuses (`WAITING`, `WORKING`, `COMPLETED`, `NEEDS REVISION`, `FAILED`), complete with hover role hints, click-to-inspect details, and `prefers-reduced-motion` support.
- **Agent Control Center**: Dedicated dashboard displaying live collaboration status, three color-coded agent cards, execution durations, revision counts, expandable JSON outputs, and a timestamped **Activity Timeline**.
- **Interactive Event Plan Dashboard**:
  - **Event Schedule**: Chronological timeline cards tailored to the optional **Time Slot**.
  - **Budget Split**: Interactive `Recharts` donut chart and percentage breakdown cards.
  - **Checklist**: Interactive task list with live Firestore persistence and completion tracking.
  - **Risk Analysis**: Severity-tagged risks (`high`, `medium`, `low`) with recommended fixes and Devil's Advocate verdict.
  - **Agent Reports**: Summary of each agent's execution in the current session.
- **Export & Print**: One-click **Export CSV** and **Print / Save PDF** views, plus **View Full Plan** mode.
- **Saved Plans & Generation History**: Bookmark plans with **Save Plan** to view them in **Saved Plans**, browse all past generations in **History**, and filter via the top search bar.
- **Guest & Google Authentication**: Seamless anonymous guest access with **Sign in with Google** (account linking + Google profile avatar display).
- **Responsive SaaS UI**: Collapsible desktop sidebar and slide-over mobile navigation drawer.

---

## 4. Technology Stack

- **Frontend Framework**: React 18, TypeScript, Vite 5
- **Styling & Animation**: Tailwind CSS 3, Framer Motion, custom CSS/SVG animations
- **Charts & Icons**: Recharts, Lucide React
- **AI Model**: Google Gemini API (`gemini-3.5-flash-lite` via `generativelanguage.googleapis.com` with `responseMimeType: "application/json"`)
- **Firebase (Free Spark Plan)**:
  - **Firebase Hosting** (`https://agent-trio-1.web.app`)
  - **Firebase Authentication** (Anonymous + Google Sign-In)
  - **Cloud Firestore** (real-time `onSnapshot` sync + `firestore.rules`)

---

## 5. Application Architecture & How the Site Was Created

The application was built as a modular client-side React + TypeScript SPA backed by Firebase Spark-plan services:

```text
agent-trio/
├── firestore.rules               # Per-user read/create/update(checklist, saved)/delete rules
├── firebase.json                 # Hosting (dist/) & Firestore configuration
├── tailwind.config.js            # Light SaaS theme tokens (#6941C6, #F8F8FC, #16A36A, #EAA23B)
├── vite.config.ts                # Vite build + manualChunks splitting (firebase, charts, motion)
└── src/
    ├── firebase.ts               # Firebase app, Auth, and Firestore initialization
    ├── agents.ts                 # Multi-agent orchestration, Gemini API calls, budget clamping, revision loop
    ├── ControlCenter.tsx         # Agent Control Center page (cards, JSON outputs, Activity Timeline)
    ├── App.tsx                   # App shell, Auth, Form, Event Plan Dashboard, Saved Plans, History, About
    ├── index.css                 # Tailwind base styles + SVG/CSS keyframes & reduced-motion rules
    └── components/
        ├── AgentLogo.tsx         # Reusable animated SVG characters (Mastermind, Workhorse, Devil's Advocate)
        └── AgentWorkflow.tsx     # Animated pipeline connectors, feedback indicator, and click detail card
```

### How It Works
1. **User Input**: On **Home**, the user enters `Event Type`, `Event Date`, optional `Time Slot`, `Total Budget (₹)`, `Number of Guests`, and optional `Venue / Theme / Notes`.
2. **Orchestration (`src/agents.ts`)**:
   - **Mastermind** generates `{ phases, tasks }`.
   - **Workhorse** produces `{ schedule, budget, checklist }` constrained to the user's budget.
   - **Devil's Advocate** audits the plan and budget sum; if issues or budget overruns are found, it sends structured feedback to the responsible agent to revise (up to 2 rounds), then enforces the budget cap before approval.
3. **Persistence & Live UI**: The approved plan is saved to Firestore (`plans` collection) with the user's `uid` and synced live to the dashboard via `onSnapshot`.

---

## 6. Key Prompts Used During Development

PROJECT NAME: THE AGENT TRIO
TAGLINE: Three AI Agents. One Perfect Plan.

PROJECT TYPE:
Full-stack AI-powered Event Planner Web Application.

OBJECTIVE:
Build a complete, functional, responsive AI Event Planner
web application powered by three collaborating AI agents.

The application should help users plan college festivals,
workshops, birthday parties, conferences, and other events.

IMPORTANT:
This must be a working application, not just a UI prototype.
All buttons, forms, navigation, database operations,
and AI agent workflows must function correctly.


==================================================
1. TECHNOLOGY STACK
==================================================

FRONTEND:
- React.js
- TypeScript
- Vite
- Tailwind CSS
- Lucide React icons
- Recharts for charts
- Framer Motion for subtle animations

BACKEND:
- Firebase Authentication
- Cloud Firestore
- Firebase Cloud Functions
- Firebase App Check
- Firebase Hosting

AI INTEGRATION:
- Use an LLM API through secure server-side functions.
- Keep AI API keys in Firebase Secret Manager.
- Never expose API keys in frontend code.
- Make the AI provider configurable.

All three agents must work through a coordinated
backend workflow.


==================================================
2. UI/UX DESIGN
==================================================

Design a beautiful, minimal, professional dashboard.

DESIGN REFERENCE:
Use a clean, light-themed interface.

COLOR PALETTE:
- Primary: Soft Purple (#6541C8)
- Background: #F8F7FC
- Cards: #FFFFFF
- Success: #22A66A
- Warning: #F2A43A
- Information: #3985E8
- Text: #191735

DESIGN PRINCIPLES:
- Minimal

### Agent System Prompts (`src/agents.ts`)
- **Mastermind**: *"You are Mastermind, an event planning strategist. Break the event into 8-14 concrete tasks grouped by category and outline the day's phases."*
- **Workhorse**: *"You are Workhorse. Turn the plan into a final deliverable. The total allocated budget amount MUST NOT exceed the user's available budget."*
- **Devil's Advocate**: *"You are Devil's Advocate, an independent reviewer and risk analyst. Review the entire event plan for budget overruns, scheduling conflicts, venue capacity, missing tasks, unrealistic estimates, and risks."*

### Key Build & Redesign Prompts
- **Multi-Agent Collaboration & Control Center**: Implementing the iterative validation/feedback loop with a maximum revision limit, strict budget cap, and the **Agent Control Center** with live statuses and timeline.
- **Animated AI Agent Logos**: Designing reusable `AgentLogo` and `AgentWorkflow` components with idle, active, completed, and feedback animations tied to live agent execution states.
- **Frontend SaaS Redesign**: Upgrading the UI to a light SaaS dashboard with collapsible sidebar, mobile drawer, top search bar, CSV/PDF export, **Saved Plans** bookmarking, and **History** log while keeping all Firebase backend logic intact.

---

## 7. Setup and Installation

### Prerequisites
- Node.js 18+ and npm
- A Firebase project (Spark free plan) with **Authentication** (Anonymous + Google), **Cloud Firestore**, and **Hosting** enabled
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Steps
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your Firebase web config and Gemini API key:
   ```env
   VITE_FB_API_KEY=your_firebase_api_key
   VITE_FB_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FB_PROJECT_ID=your-project-id
   VITE_FB_APP_ID=your_firebase_app_id
   VITE_RECAPTCHA_KEY=
   VITE_GEMINI_API_KEY=your_gemini_api_key
   ```
3. **Run locally**:
   ```bash
   npm run dev
   ```
4. **Build and deploy to Firebase**:
   ```bash
   npm run build
   firebase deploy --only firestore:rules,hosting
   ```

---

## 8. Deployment URL

- **Production Site**: https://agent-trio-1.web.app
