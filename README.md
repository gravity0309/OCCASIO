# OCCASIO

OCCASIO is an AI Event Operations Agent built as a hackathon MVP. It helps an organizer create an event plan, monitor operations, simulate real-world crises, and dynamically replan when conditions change.

## Problem

Most event tools help with static planning: schedules, budgets, checklists, and logistics. Real events rarely stay static. Judges cancel, budgets get cut, vendors fail, venues become unavailable, and power issues disrupt the day.

OCCASIO focuses on event operations under pressure: what changed, what is affected, what decisions matter now, and how the plan should adapt.

## Dynamic Crisis Replanning

OCCASIO follows a simple operating loop:

```text
PLAN -> ANALYZE -> RESPOND -> REPLAN
```

The user creates an event, the AI generates a structured operations plan, then the user triggers a crisis. OCCASIO analyzes schedule, budget, resources, participants, and operations impact, then returns practical decisions and an updated plan.

The crisis response priority is:

```text
safety -> continuity -> participant experience -> budget -> schedule
```

## Features

- Landing page for OCCASIO: AI Event Operations Agent.
- Event creation form with demo defaults for KIET AI Hackathon.
- AI-generated structured event plan with event summary, objectives, schedule, budget, resources, tasks, risks, and success metrics.
- Operations dashboard with event status, KPI cards, timeline, budget, tasks, risks, resources, and success metrics.
- Crisis Simulator with Judge Cancelled, Budget Cut by 20%, Food Vendor Cancelled, Venue Unavailable, Speaker Cancelled, and Power Failure.
- Crisis response view showing CRISIS DETECTED, severity, impact, AI recommendations, budget and schedule change, and updated plan.
- Deterministic fallback responses when Groq is unavailable, the API key is missing, the model times out, or invalid JSON is returned.

## Tech Stack

- Frontend: React, Vite, TypeScript, Tailwind CSS
- Backend: FastAPI, Python, Pydantic
- AI Provider: Groq API
- Testing: Playwright smoke test for the complete demo flow

## Architecture

```text
client/
  React + Vite app
  Event intake, dashboard, crisis simulator
  Calls backend API using VITE_API_BASE_URL

server/
  FastAPI app
  Validates event and crisis JSON with Pydantic
  Calls Groq using GROQ_API_KEY and GROQ_MODEL
  Falls back to deterministic demo responses on any AI failure
```

API routes:

```text
GET  /api/health
POST /api/events/plan
POST /api/events/crisis
```

## Local Setup

Create a `.env` file from `.env.example` and set your Groq credentials if you want live AI responses.

```env
GROQ_API_KEY=
GROQ_MODEL=llama-3.1-70b-versatile
VITE_API_BASE_URL=http://localhost:8000
```

Do not commit `.env`.

Backend:

```bash
cd server
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd client
npm install
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

## Demo Flow

1. Open the landing page.
2. Click `Create Event`.
3. Click `Load Demo`.
4. Click `Generate Event Plan`.
5. Review the operations dashboard.
6. Trigger `Judge Cancelled`.
7. Review the AI replan.
8. Trigger `Budget Cut by 20%`.
9. Review the second AI replan.

If `GROQ_API_KEY` is missing or Groq fails, OCCASIO still completes the demo with deterministic fallback plans and displays `Using demo fallback plan.`

## Verification

Run the frontend build:

```bash
cd client
npm run build
```

Run the browser smoke test while the frontend and backend are running:

```bash
cd client
npx playwright test tests/demo-flow.spec.ts --reporter=line
```
