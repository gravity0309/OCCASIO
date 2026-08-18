import json
import os
from typing import Any, Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ValidationError

load_dotenv()

app = FastAPI(title="OCCASIO API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173","https://occasio-rq2p.onrender.com",],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class EventInput(BaseModel):
    name: str
    type: str
    participants: int = Field(gt=0)
    teams: int = Field(gt=0)
    budget: int = Field(gt=0)
    duration: str
    venue: str
    volunteers: int = Field(ge=0)
    judges: int = Field(ge=0)
    goals: str
    requirements: str


class ScheduleItem(BaseModel):
    time: str
    activity: str
    duration: str
    owner: str
    notes: str


class BudgetItem(BaseModel):
    category: str
    amount: int
    reason: str


class TaskItem(BaseModel):
    task: str
    priority: Literal["High", "Medium", "Low"] | str
    owner: str
    status: str


class RiskItem(BaseModel):
    risk: str
    severity: Literal["Critical", "High", "Medium", "Low"] | str
    mitigation: str


class EventPlan(BaseModel):
    event_summary: str
    event_type: str
    objectives: list[str]
    schedule: list[ScheduleItem]
    budget: list[BudgetItem]
    resources: list[str]
    tasks: list[TaskItem]
    risks: list[RiskItem]
    success_metrics: list[str]
    using_fallback: bool = False


class CrisisRequest(BaseModel):
    crisis: str
    event: EventInput
    current_plan: EventPlan


class CrisisImpact(BaseModel):
    schedule: str
    budget: str
    resources: str
    participants: str
    operations: str


class CrisisResponse(BaseModel):
    crisis: str
    severity: str
    impact: CrisisImpact
    immediate_actions: list[str]
    recommended_decisions: list[str]
    budget_change: int
    time_change_minutes: int
    updated_schedule: list[ScheduleItem]
    new_risks: list[RiskItem]
    reasoning_summary: str
    using_fallback: bool = False


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "occasio-api"}


@app.post("/api/events/plan", response_model=EventPlan)
async def plan_event(event: EventInput) -> EventPlan:
    prompt = (
        "You are OCCASIO, an expert event operations manager. Create a realistic operations plan that respects "
        "budget, time, staffing, venue, resources and event goals. Return only valid JSON matching this schema: "
        "{event_summary:string,event_type:string,objectives:string[],schedule:[{time,activity,duration,owner,notes}],"
        "budget:[{category,amount,reason}],resources:string[],tasks:[{task,priority,owner,status}],"
        "risks:[{risk,severity,mitigation}],success_metrics:string[]}. "
        f"Event input: {event.model_dump_json()}"
    )
    try:
        data = await groq_json(prompt)
        return EventPlan.model_validate(data)
    except Exception:
        return fallback_plan(event)


@app.post("/api/events/crisis", response_model=CrisisResponse)
async def handle_crisis(request: CrisisRequest) -> CrisisResponse:
    prompt = (
        "You are OCCASIO, an expert event operations crisis manager. Analyze the crisis and replan with practical "
        "decisions, not generic description. Priority order: safety, continuity, participant experience, budget, schedule. "
        "Return only valid JSON matching this schema: "
        "{crisis:string,severity:string,impact:{schedule,budget,resources,participants,operations},"
        "immediate_actions:string[],recommended_decisions:string[],budget_change:number,time_change_minutes:number,"
        "updated_schedule:[{time,activity,duration,owner,notes}],new_risks:[{risk,severity,mitigation}],reasoning_summary:string}. "
        f"Crisis: {request.crisis}. Event: {request.event.model_dump_json()}. Current plan: {request.current_plan.model_dump_json()}"
    )
    try:
        data = await groq_json(prompt)
        return CrisisResponse.model_validate(data)
    except Exception:
        return fallback_crisis(request)


async def groq_json(prompt: str) -> dict[str, Any]:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GROQ_API_KEY")
    model = os.getenv("GROQ_MODEL", "llama-3.1-70b-versatile")
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "Return strict JSON only. No markdown, no prose outside JSON."},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.35,
        "response_format": {"type": "json_object"},
    }
    async with httpx.AsyncClient(timeout=25) as client:
        response = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json=payload,
        )
        response.raise_for_status()
    content = response.json()["choices"][0]["message"]["content"]
    return json.loads(content)


def fallback_plan(event: EventInput) -> EventPlan:
    food = min(36000, int(event.budget * 0.34))
    judging = min(18000, int(event.budget * 0.16))
    av = min(16000, int(event.budget * 0.14))
    operations = min(15000, int(event.budget * 0.13))
    emergency = max(10000, int(event.budget * 0.1))
    prizes = max(0, event.budget - food - judging - av - operations - emergency)
    return EventPlan(
        event_summary=f"{event.name} is a {event.duration} {event.type.lower()} for {event.participants} participants across {event.teams} teams at {event.venue}.",
        event_type=event.type,
        objectives=[
            "Run a safe, on-time AI hackathon with clear registration, building, judging and showcase phases.",
            event.goals,
            "Protect food, judging, AV reliability and emergency backup before optional spend.",
        ],
        schedule=[
            ScheduleItem(time="08:00", activity="Venue readiness and volunteer briefing", duration="45 min", owner="Operations Lead", notes="Check AV, registration desk, emergency contacts and signage."),
            ScheduleItem(time="08:45", activity="Registration and team check-in", duration="75 min", owner="Registration Lead", notes="Split participants across counters and verify team list."),
            ScheduleItem(time="10:00", activity="Opening, rules and problem framing", duration="45 min", owner="Event Director", notes="Confirm judging rubric, safety rules and submission deadline."),
            ScheduleItem(time="10:45", activity="Build sprint", duration="5 hr", owner="Mentor Coordinator", notes="Volunteers rotate through support, food and AV checks."),
            ScheduleItem(time="15:45", activity="Submission freeze and judging prep", duration="30 min", owner="Judging Lead", notes="Lock submissions and assign judge batches."),
            ScheduleItem(time="16:15", activity="Judging rounds", duration="2 hr", owner="Judging Lead", notes=f"{event.judges} judges cover roughly {max(1, event.teams // max(1, event.judges))} teams each."),
            ScheduleItem(time="18:15", activity="Final showcase and awards", duration="60 min", owner="Event Director", notes="Top teams demo and winners are announced."),
            ScheduleItem(time="19:15", activity="Closeout and venue handover", duration="30 min", owner="Operations Lead", notes="Collect feedback, settle vendors and clear equipment."),
        ],
        budget=[
            BudgetItem(category="Food and hydration", amount=food, reason="Meals, snacks and water for participants, judges and volunteers."),
            BudgetItem(category="Judging and mentor support", amount=judging, reason="Judge logistics, hospitality and scoring operations."),
            BudgetItem(category="AV and internet backup", amount=av, reason="Projector, microphones, router support and emergency power coordination."),
            BudgetItem(category="Operations and registration", amount=operations, reason="Badges, signage, print materials, help desk and volunteer supplies."),
            BudgetItem(category="Emergency reserve", amount=emergency, reason="Protected buffer for vendor, venue or power disruptions."),
            BudgetItem(category="Prizes and recognition", amount=prizes, reason="Certificates, awards and winner support after core operations are funded."),
        ],
        resources=[
            f"{event.volunteers} volunteers split across registration, floor support, food, AV and judging coordination.",
            f"{event.judges} judges with one backup evaluator on call.",
            "Registration desk, team list, QR check-in, printed signage and help desk.",
            "Auditorium AV, microphones, projector, extension boards and internet backup.",
            "Food vendor contact, delivery slots, water station and emergency procurement contact.",
        ],
        tasks=[
            TaskItem(task="Confirm venue readiness checklist", priority="High", owner="Operations Lead", status="Open"),
            TaskItem(task="Publish judging rubric and team batches", priority="High", owner="Judging Lead", status="Open"),
            TaskItem(task="Lock food quantities and delivery windows", priority="High", owner="Food Lead", status="Open"),
            TaskItem(task="Assign volunteer rotations", priority="Medium", owner="Volunteer Coordinator", status="Open"),
            TaskItem(task="Prepare emergency communication template", priority="Medium", owner="Event Director", status="Open"),
        ],
        risks=[
            RiskItem(risk="Judge availability drops below required coverage", severity="High", mitigation="Keep backup judge and reduce per-team presentation time if needed."),
            RiskItem(risk="Food vendor delay or cancellation", severity="High", mitigation="Pre-identify alternate nearby vendor and protect food budget."),
            RiskItem(risk="Power or AV failure", severity="Critical", mitigation="Test equipment early and keep backup power, hotspot and offline rubric ready."),
            RiskItem(risk="Registration bottleneck", severity="Medium", mitigation="Use multiple counters and preloaded team lists."),
        ],
        success_metrics=[
            "95% participant check-in completed before opening.",
            "All teams receive judging time with a published rubric.",
            "Final showcase starts within 30 minutes of schedule.",
            "No safety incidents and all critical vendors fulfilled.",
            "At least 80% participant satisfaction in post-event feedback.",
        ],
        using_fallback=True,
    )


def fallback_crisis(request: CrisisRequest) -> CrisisResponse:
    crisis = request.crisis
    event = request.event
    schedule = [item.model_copy() for item in request.current_plan.schedule]
    impact = CrisisImpact(
        schedule="Minor delay while the operating team absorbs the disruption.",
        budget="Emergency reserve may be used for continuity.",
        resources="Volunteer leads need temporary reassignment.",
        participants="Participants should receive one clear update and no operational ambiguity.",
        operations="Command desk should track decisions, owners and revised timing.",
    )
    severity = "High"
    budget_change = 3000
    time_change = 15
    actions = ["Open command desk log and assign one decision owner.", "Notify volunteers with the revised operating instruction.", "Send a short participant update once the fix is confirmed."]
    decisions = ["Protect safety-critical and participant-facing services first.", "Use emergency reserve only for continuity gaps.", "Update the public timeline after owners accept the revised plan."]
    risks = [RiskItem(risk="Participant confusion after replanning", severity="Medium", mitigation="Use one announcement channel and repeat the new schedule at help desk.")]
    summary = "Occasio preserved core event continuity by reallocating staff, protecting critical spend and limiting schedule movement."

    if crisis == "Judge Cancelled":
        impact = CrisisImpact(
            schedule="Judging expands by 30 minutes unless presentations are shortened.",
            budget="Approximately ₹5000 may be used for backup judge travel or honorarium.",
            resources="One backup judge joins; volunteers redistribute teams into balanced judging queues.",
            participants="Teams keep judging access, with slightly tighter demo timing.",
            operations="Judging lead must update batches, rubric owners and announcement timing.",
        )
        budget_change = 5000
        time_change = 30
        actions = ["Call backup judge immediately.", "Redistribute teams across remaining judges by batch size.", "Notify volunteers and teams of revised judging windows."]
        decisions = ["Use backup judge to preserve fairness.", "Shorten setup transitions before shortening team demos.", "Move awards by 30 minutes instead of compressing judging quality."]
        risks = [RiskItem(risk="Uneven judging load", severity="High", mitigation="Rebalance teams per judge and keep rubric scoring centralized.")]
        summary = "A backup judge and redistributed team batches preserve judging quality with a controlled 30 minute delay and about ₹5000 contingency impact."
    elif crisis == "Budget Cut by 20%":
        severity = "Medium"
        budget_change = -int(event.budget * 0.2)
        time_change = 0
        impact.budget = "Total available budget drops by 20%; non-essential spend must be reduced."
        actions = ["Freeze discretionary purchases.", "Protect food, judging, safety and AV backup.", "Renegotiate prizes, branding and optional hospitality."]
        decisions = ["Reduce prizes and decor before operational essentials.", "Keep food quantities intact for participant experience.", "Preserve emergency reserve at a smaller but usable level."]
        risks = [RiskItem(risk="Lower perceived production value", severity="Medium", mitigation="Set expectations and preserve the core judging and showcase experience.")]
        summary = "The revised plan absorbs the cut by reducing non-essential spending while protecting judging, food, safety and continuity."
    elif crisis == "Food Vendor Cancelled":
        budget_change = 8000
        time_change = 20
        impact.budget = "Alternate vendor likely costs more on short notice."
        impact.resources = "Food lead and two volunteers move to procurement and delivery coordination."
        actions = ["Activate alternate vendor list.", "Buy water and shelf-stable snacks immediately.", "Move lunch window by 20 minutes if delivery slips."]
        decisions = ["Use emergency reserve for alternate vendor premium.", "Serve snacks first if full meal is delayed.", "Keep build sprint running during staggered food service."]
        risks = [RiskItem(risk="Participant fatigue from delayed meals", severity="High", mitigation="Distribute snacks and water before the alternate meal arrives.")]
        summary = "Food continuity is restored through alternate procurement, immediate hydration and a staggered service model."
    elif crisis == "Venue Unavailable":
        severity = "Critical"
        budget_change = 12000
        time_change = 60
        impact.schedule = "Opening is delayed while teams move to backup rooms."
        impact.resources = "Operations must split AV, registration and signage into the backup venue."
        actions = ["Trigger backup venue protocol.", "Move registration to the nearest available hall.", "Send wayfinding update to all participants."]
        decisions = ["Prioritize safe relocation over preserving the original opening time.", "Use classrooms as team zones and reserve one hall for judging.", "Move showcase later by 60 minutes."]
        risks = [RiskItem(risk="Crowd flow and wayfinding failure", severity="Critical", mitigation="Post volunteers at every route change and update maps in the announcement channel.")]
        summary = "The event continues in a backup venue with a safety-first relocation and a one-hour timeline adjustment."
    elif crisis == "Speaker Cancelled":
        severity = "Medium"
        budget_change = 0
        time_change = -15
        impact.schedule = "Opening can become shorter and move teams into build time earlier."
        actions = ["Replace talk with rules, rubric and mentor intro.", "Move build sprint earlier.", "Announce speaker cancellation without overexplaining."]
        decisions = ["Do not spend emergency reserve on a non-critical replacement.", "Use the saved time for team formation and technical setup."]
        risks = [RiskItem(risk="Lower opening energy", severity="Low", mitigation="Use a concise mentor panel and start building sooner.")]
        summary = "The cancellation becomes a schedule advantage by moving participants into the core hackathon work earlier."
    elif crisis == "Power Failure":
        severity = "Critical"
        budget_change = 10000
        time_change = 45
        impact.schedule = "Build and judging may pause while power is stabilized."
        impact.operations = "Safety check, backup power and offline scoring become immediate priorities."
        actions = ["Pause high-load equipment and run a safety check.", "Start backup power for registration, Wi-Fi and judging desk.", "Move teams to daylight or powered zones where possible."]
        decisions = ["Protect safety before schedule recovery.", "Run offline submissions if internet is unstable.", "Delay judging by 45 minutes if power is restored in phases."]
        risks = [RiskItem(risk="Data loss or inaccessible submissions", severity="Critical", mitigation="Use local backups, offline submission collection and timestamped manual logs.")]
        summary = "Safety and continuity are protected by pausing unsafe operations, shifting to backup power and using offline judging workflows."

    updated_schedule = apply_schedule_change(schedule, crisis, time_change)
    return CrisisResponse(
        crisis=crisis,
        severity=severity,
        impact=impact,
        immediate_actions=actions,
        recommended_decisions=decisions,
        budget_change=budget_change,
        time_change_minutes=time_change,
        updated_schedule=updated_schedule,
        new_risks=risks,
        reasoning_summary=summary,
        using_fallback=True,
    )


def apply_schedule_change(schedule: list[ScheduleItem], crisis: str, minutes: int) -> list[ScheduleItem]:
    note = f"Replanned after {crisis}; schedule change {minutes:+} minutes."
    if not schedule:
        return [ScheduleItem(time="Now", activity=f"Replan for {crisis}", duration=f"{abs(minutes)} min", owner="Operations Lead", notes=note)]
    updated = []
    inserted = False
    for item in schedule:
        clone = item.model_copy()
        if not inserted and ("Judging" in item.activity or "Build" in item.activity or "Opening" in item.activity):
            updated.append(ScheduleItem(time=clone.time, activity=f"Crisis response: {crisis}", duration="15 min", owner="Operations Lead", notes=note))
            inserted = True
        if inserted and minutes > 0 and ("Judging" in clone.activity or "showcase" in clone.activity.lower() or "awards" in clone.activity.lower()):
            clone.notes = f"{clone.notes} Adjusted for {minutes} minute delay."
        updated.append(clone)
    if not inserted:
        updated.insert(0, ScheduleItem(time="Now", activity=f"Crisis response: {crisis}", duration="15 min", owner="Operations Lead", notes=note))
    return updated
