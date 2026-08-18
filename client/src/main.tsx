import React from "react";
import ReactDOM from "react-dom/client";
import { AlertTriangle, ArrowRight, CalendarDays, ClipboardCheck, Gauge, IndianRupee, Loader2, RefreshCcw, ShieldAlert, Users } from "lucide-react";
import "./styles.css";

type EventInput = {
  name: string;
  type: string;
  participants: number;
  teams: number;
  budget: number;
  duration: string;
  venue: string;
  volunteers: number;
  judges: number;
  goals: string;
  requirements: string;
};

type ScheduleItem = { time: string; activity: string; duration: string; owner: string; notes: string };
type BudgetItem = { category: string; amount: number; reason: string };
type TaskItem = { task: string; priority: string; owner: string; status: string };
type RiskItem = { risk: string; severity: string; mitigation: string };

type EventPlan = {
  event_summary: string;
  event_type: string;
  objectives: string[];
  schedule: ScheduleItem[];
  budget: BudgetItem[];
  resources: string[];
  tasks: TaskItem[];
  risks: RiskItem[];
  success_metrics: string[];
  using_fallback?: boolean;
};

type CrisisResponse = {
  crisis: string;
  severity: string;
  impact: {
    schedule: string;
    budget: string;
    resources: string;
    participants: string;
    operations: string;
  };
  immediate_actions: string[];
  recommended_decisions: string[];
  budget_change: number;
  time_change_minutes: number;
  updated_schedule: ScheduleItem[];
  new_risks: RiskItem[];
  reasoning_summary: string;
  using_fallback?: boolean;
};

const demoEvent: EventInput = {
  name: "KIET AI Hackathon",
  type: "College Hackathon",
  participants: 200,
  teams: 40,
  budget: 100000,
  duration: "1 day",
  venue: "College Auditorium",
  volunteers: 15,
  judges: 5,
  goals: "Build and showcase innovative AI solutions.",
  requirements: "Food, judging, registration, AV equipment, emergency backup."
};

const crisisOptions = ["Judge Cancelled", "Budget Cut by 20%", "Food Vendor Cancelled", "Venue Unavailable", "Speaker Cancelled", "Power Failure"];
const DEFAULT_API_BASE = import.meta.env.DEV ? "http://localhost:8000" : "https://occasio-backend-fuc1.onrender.com";
const API_BASE = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/$/, "");

function money(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

function App() {
  const [event, setEvent] = React.useState<EventInput>(demoEvent);
  const [plan, setPlan] = React.useState<EventPlan | null>(null);
  const [crisis, setCrisis] = React.useState<CrisisResponse | null>(null);
  const [view, setView] = React.useState<"landing" | "create" | "dashboard">("landing");
  const [loadingPlan, setLoadingPlan] = React.useState(false);
  const [loadingCrisis, setLoadingCrisis] = React.useState<string | null>(null);
  const [error, setError] = React.useState("");

  const generatePlan = async () => {
    setLoadingPlan(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/events/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event)
      });
      if (!response.ok) throw new Error("Plan request failed");
      const data = (await response.json()) as EventPlan;
      setPlan(data);
      setCrisis(null);
      setView("dashboard");
    } catch {
      setError("Could not reach the backend. Check the API URL and try again.");
    } finally {
      setLoadingPlan(false);
    }
  };

  const triggerCrisis = async (selected: string) => {
    if (!plan) return;
    setLoadingCrisis(selected);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/events/crisis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crisis: selected, event, current_plan: plan })
      });
      if (!response.ok) throw new Error("Crisis request failed");
      const data = (await response.json()) as CrisisResponse;
      setCrisis(data);
      setPlan({ ...plan, schedule: data.updated_schedule, risks: [...data.new_risks, ...plan.risks.slice(0, 4)] });
    } catch {
      setError("Could not reach the backend for crisis replanning.");
    } finally {
      setLoadingCrisis(null);
    }
  };

  return (
    <main className="min-h-screen bg-paper text-ink">
      {view === "landing" && (
        <section className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 py-8">
          <nav className="flex items-center justify-between border-b border-line pb-5">
            <span className="text-sm font-semibold tracking-[0.18em]">OCCASIO</span>
            <button className="btn subtle" onClick={() => setView("create")}>Create Event</button>
          </nav>
          <div className="grid gap-12 py-16 md:grid-cols-[1.1fr_0.9fr] md:items-end">
            <div>
              <p className="mb-5 text-sm font-semibold tracking-[0.26em] text-accent">AI EVENT OPERATIONS AGENT</p>
              <h1 className="max-w-3xl text-6xl font-semibold leading-[0.96] md:text-8xl">OCCASIO</h1>
              <p className="mt-8 max-w-xl text-xl leading-8 text-neutral-700">Plan the event. Adapt when reality changes.</p>
              <div className="mt-10 flex flex-wrap gap-3">
                <button className="btn primary" onClick={() => setView("create")}>Create Event <ArrowRight size={18} /></button>
                <button className="btn secondary" onClick={() => { setEvent(demoEvent); setView("create"); }}>Try Demo</button>
              </div>
            </div>
            <div className="border border-line bg-mist p-6 shadow-soft">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <span className="text-sm font-semibold">PLAN → ANALYZE → RESPOND → REPLAN</span>
                <ShieldAlert size={18} />
              </div>
              <div className="mt-5 space-y-4 text-sm text-neutral-700">
                <p>Occasio generates operational plans with schedule, budget, resources, tasks, risks, and measurable success criteria.</p>
                <p>When a real-world crisis hits, it calculates impact and returns practical decisions that protect safety, continuity, participant experience, budget, and schedule.</p>
              </div>
            </div>
          </div>
          <div className="h-16 border-t border-line" />
        </section>
      )}

      {view !== "landing" && (
        <section className="mx-auto max-w-7xl px-6 py-6">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <button className="text-sm font-semibold tracking-[0.18em]" onClick={() => setView("landing")}>OCCASIO</button>
            <div className="flex gap-2">
              <button className="btn subtle" onClick={() => setView("create")}>Create Event</button>
              {plan && <button className="btn subtle" onClick={() => setView("dashboard")}>Dashboard</button>}
            </div>
          </header>

          {view === "create" && (
            <div className="grid gap-8 py-8 lg:grid-cols-[0.75fr_1.25fr]">
              <aside className="pt-2">
                <p className="text-sm font-semibold tracking-[0.22em] text-accent">EVENT INTAKE</p>
                <h2 className="mt-4 text-4xl font-semibold">Build the operating plan.</h2>
                <p className="mt-4 max-w-md text-neutral-700">Give Occasio the operational constraints. The AI returns structured JSON and the backend validates every required field before the dashboard loads.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <button className="btn secondary" onClick={() => setEvent(demoEvent)}>Load Demo</button>
                  <button className="btn primary" onClick={generatePlan} disabled={loadingPlan}>
                    {loadingPlan ? <Loader2 className="animate-spin" size={18} /> : <Gauge size={18} />}
                    Generate Event Plan
                  </button>
                </div>
                {error && <p className="mt-4 border border-line bg-mist p-3 text-sm text-neutral-800">{error}</p>}
              </aside>
              <EventForm event={event} setEvent={setEvent} />
            </div>
          )}

          {view === "dashboard" && plan && (
            <Dashboard event={event} plan={plan} crisis={crisis} loadingCrisis={loadingCrisis} onCrisis={triggerCrisis} />
          )}
        </section>
      )}
    </main>
  );
}

function EventForm({ event, setEvent }: { event: EventInput; setEvent: React.Dispatch<React.SetStateAction<EventInput>> }) {
  const set = (key: keyof EventInput, value: string) => {
    const numeric = ["participants", "teams", "budget", "volunteers", "judges"].includes(key);
    setEvent((prev) => ({ ...prev, [key]: numeric ? Number(value) : value }));
  };

  const fields: Array<[keyof EventInput, string, string]> = [
    ["name", "Name", "text"], ["type", "Type", "text"], ["participants", "Participants", "number"], ["teams", "Teams", "number"],
    ["budget", "Budget", "number"], ["duration", "Duration", "text"], ["venue", "Venue", "text"], ["volunteers", "Volunteers", "number"], ["judges", "Judges", "number"]
  ];

  return (
    <form className="grid gap-4 border border-line bg-white p-5 shadow-soft">
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map(([key, label, type]) => (
          <label key={key} className="field">
            <span>{label}</span>
            <input type={type} value={event[key]} onChange={(e) => set(key, e.target.value)} />
          </label>
        ))}
      </div>
      <label className="field">
        <span>Goals</span>
        <textarea value={event.goals} onChange={(e) => set("goals", e.target.value)} rows={3} />
      </label>
      <label className="field">
        <span>Requirements</span>
        <textarea value={event.requirements} onChange={(e) => set("requirements", e.target.value)} rows={3} />
      </label>
    </form>
  );
}

function Dashboard({ event, plan, crisis, loadingCrisis, onCrisis }: { event: EventInput; plan: EventPlan; crisis: CrisisResponse | null; loadingCrisis: string | null; onCrisis: (value: string) => void }) {
  const totalBudget = plan.budget.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="py-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-sm font-semibold tracking-[0.22em] text-accent">OPERATIONS DASHBOARD</p>
          <h2 className="mt-2 text-4xl font-semibold">{event.name}</h2>
          <p className="mt-2 max-w-3xl text-neutral-700">{plan.event_summary}</p>
          {plan.using_fallback && <p className="mt-3 inline-block border border-line bg-mist px-3 py-2 text-sm font-medium">Using demo fallback plan.</p>}
        </div>
        <span className="border border-line px-3 py-2 text-sm font-semibold">Status: Active Plan</span>
      </div>

      <section className="grid gap-4 py-6 md:grid-cols-4">
        <Kpi icon={<Users size={18} />} label="Participants" value={event.participants.toString()} />
        <Kpi icon={<ClipboardCheck size={18} />} label="Teams" value={event.teams.toString()} />
        <Kpi icon={<IndianRupee size={18} />} label="Budget" value={money(totalBudget)} />
        <Kpi icon={<CalendarDays size={18} />} label="Duration" value={event.duration} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <Panel title="Timeline">
          <div className="space-y-3">
            {plan.schedule.map((item, index) => <Timeline item={item} key={`${item.time}-${index}`} />)}
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Crisis Simulator">
            <div className="grid gap-2 sm:grid-cols-2">
              {crisisOptions.map((option) => (
                <button key={option} className="crisis-btn" onClick={() => onCrisis(option)} disabled={!!loadingCrisis}>
                  {loadingCrisis === option ? <Loader2 className="animate-spin" size={16} /> : <AlertTriangle size={16} />}
                  {option}
                </button>
              ))}
            </div>
          </Panel>

          {crisis && (
            <Panel title="CRISIS DETECTED">
              <div className="space-y-4">
                {crisis.using_fallback && <p className="border border-line bg-mist p-3 text-sm font-medium">Using demo fallback plan.</p>}
                <div className="flex items-center justify-between border border-line p-3">
                  <span className="font-semibold">{crisis.crisis}</span>
                  <span className="text-sm font-semibold text-accent">{crisis.severity}</span>
                </div>
                <Impact crisis={crisis} />
                <List title="AI Recommendations" items={crisis.recommended_decisions} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Kpi icon={<IndianRupee size={18} />} label="Budget Change" value={money(crisis.budget_change)} />
                  <Kpi icon={<RefreshCcw size={18} />} label="Schedule Change" value={`${crisis.time_change_minutes} min`} />
                </div>
                <p className="text-sm leading-6 text-neutral-700">{crisis.reasoning_summary}</p>
              </div>
            </Panel>
          )}
        </div>
      </section>

      <section className="grid gap-6 py-6 lg:grid-cols-3">
        <Panel title="Budget Breakdown">
          <div className="space-y-3">{plan.budget.map((item) => <Row key={item.category} left={item.category} right={money(item.amount)} note={item.reason} />)}</div>
        </Panel>
        <Panel title="Tasks">
          <div className="space-y-3">{plan.tasks.map((item) => <Row key={item.task} left={item.task} right={item.priority} note={`${item.owner} · ${item.status}`} />)}</div>
        </Panel>
        <Panel title="Risks">
          <div className="space-y-3">{plan.risks.map((item) => <Row key={item.risk} left={item.risk} right={item.severity} note={item.mitigation} />)}</div>
        </Panel>
      </section>

      <section className="grid gap-6 pb-8 lg:grid-cols-2">
        <Panel title="Resources"><List items={plan.resources} /></Panel>
        <Panel title="Success Metrics"><List items={plan.success_metrics} /></Panel>
      </section>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border border-line bg-white p-5 shadow-soft"><h3 className="mb-4 text-sm font-semibold tracking-[0.16em]">{title}</h3>{children}</section>;
}

function Kpi({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="border border-line bg-mist p-4"><div className="flex items-center gap-2 text-sm text-neutral-600">{icon}{label}</div><div className="mt-3 text-2xl font-semibold">{value}</div></div>;
}

function Timeline({ item }: { item: ScheduleItem }) {
  return <div className="grid gap-3 border border-line p-3 sm:grid-cols-[90px_1fr]"><span className="text-sm font-semibold">{item.time}</span><div><p className="font-semibold">{item.activity}</p><p className="mt-1 text-sm text-neutral-700">{item.duration} · {item.owner} · {item.notes}</p></div></div>;
}

function Row({ left, right, note }: { left: string; right: string; note: string }) {
  return <div className="border-b border-line pb-3 last:border-b-0"><div className="flex gap-3 justify-between"><span className="font-medium">{left}</span><span className="text-sm font-semibold text-accent">{right}</span></div><p className="mt-1 text-sm leading-5 text-neutral-700">{note}</p></div>;
}

function List({ title, items }: { title?: string; items: string[] }) {
  return <div>{title && <h4 className="mb-2 font-semibold">{title}</h4>}<ul className="space-y-2">{items.map((item) => <li className="border-b border-line pb-2 text-sm leading-6 text-neutral-700 last:border-0" key={item}>{item}</li>)}</ul></div>;
}

function Impact({ crisis }: { crisis: CrisisResponse }) {
  return <div className="grid gap-2 text-sm">{Object.entries(crisis.impact).map(([key, value]) => <div className="border border-line p-3" key={key}><span className="font-semibold capitalize">{key}: </span><span className="text-neutral-700">{value}</span></div>)}</div>;
}

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
