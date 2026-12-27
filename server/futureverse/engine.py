"""Local Futureverse simulation engine.

Numerical results come from recorded inputs, student-set controls, and the
formulas in this file. Nothing here calls an external AI service.
Workload pressure is a planning index, not a medical measurement.
"""

import json
import sys
from datetime import datetime, timedelta

import numpy as np
import pandas as pd

TYPE_WEIGHT = {
    "exam": 5,
    "viva": 4,
    "project": 3,
    "lab": 2,
    "assignment": 1,
}

ALLOWED_TYPES = set(TYPE_WEIGHT)
HORIZONS = {7, 15, 30}

DEMO_SLEEP = [5, 4.5, 5, 5.5, 5, 4.5, 5, 5.5]
DEMO_STRESS = [7, 7, 8, 8, 8, 8, 9, 9]
DEMO_MOOD = ["Stressed", "Stressed", "Sad", "Neutral", "Stressed"]
DEMO_WATER = [4, 5, 4, 4, 5]


def clamp(value, low, high):
    return float(max(low, min(high, value)))


def round1(value):
    return round(float(value), 1)


def as_float(value, default):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return default
    if np.isnan(number):
        return default
    return number


def as_int(value, default):
    return int(round(as_float(value, default)))


def parse_day(value):
    text = str(value)[:10]
    return datetime.strptime(text, "%Y-%m-%d").date()


def clean_controls(raw):
    raw = raw or {}
    return {
        "sleep_hours": round1(clamp(as_float(raw.get("sleep_hours"), 7), 1, 10)),
        "study_hours": round1(clamp(as_float(raw.get("study_hours"), 4), 1, 10)),
        "breaks": int(clamp(as_int(raw.get("breaks"), 3), 0, 8)),
        "exercise_minutes": int(clamp(as_int(raw.get("exercise_minutes"), 20), 0, 120)),
    }


def demo_records(today):
    sleep = []
    stress = []
    for offset, hours in enumerate(DEMO_SLEEP):
        day = today - timedelta(days=len(DEMO_SLEEP) - 1 - offset)
        sleep.append({"hours": hours, "created_at": day.isoformat()})
    for offset, level in enumerate(DEMO_STRESS):
        day = today - timedelta(days=len(DEMO_STRESS) - 1 - offset)
        stress.append({"level": level, "created_at": day.isoformat()})
    mood = []
    for offset, label in enumerate(DEMO_MOOD):
        day = today - timedelta(days=len(DEMO_MOOD) - 1 - offset)
        mood.append({"mood": label, "created_at": day.isoformat()})
    water = []
    for offset, amount in enumerate(DEMO_WATER):
        day = today - timedelta(days=len(DEMO_WATER) - 1 - offset)
        water.append({"amount": amount, "created_at": day.isoformat()})
    return {"sleep": sleep, "stress": stress, "mood": mood, "water": water}


def demo_items(today):
    specs = [
        ("Engineering Mathematics internals", "exam", 2, 8),
        ("Data Structures internals", "exam", 2, 8),
        ("Digital Logic internals", "exam", 3, 7),
        ("Thermodynamics assignment", "assignment", 3, 6),
        ("Computer Networks assignment", "assignment", 7, 5),
        ("Mini project submission", "project", 14, 12),
    ]
    items = []
    for title, kind, days, hours in specs:
        items.append(
            {
                "title": title,
                "item_type": kind,
                "due_date": (today + timedelta(days=days)).isoformat(),
                "estimated_hours": hours,
                "completed_hours": 0,
            }
        )
    return items


def _dated_frame(rows):
    frame = pd.DataFrame(rows)
    if frame.empty:
        return frame
    frame["created_at"] = pd.to_datetime(frame["created_at"], errors="coerce", utc=True)
    frame = frame.dropna(subset=["created_at"])
    if frame.empty:
        return frame
    frame["day"] = frame["created_at"].dt.date
    return frame


def summarize_records(records, demo):
    notes = []
    origin = "demo_sample" if demo else "recorded"

    sleep_df = _dated_frame(records.get("sleep") or [])
    avg_sleep = None
    sleep_std = None
    sleep_series = []
    if not sleep_df.empty and "hours" in sleep_df.columns:
        sleep_df["hours"] = pd.to_numeric(sleep_df["hours"], errors="coerce")
        sleep_df = sleep_df.dropna(subset=["hours"])
        if not sleep_df.empty:
            daily = (
                sleep_df.groupby("day", as_index=False)
                .agg(hours=("hours", "mean"), created_at=("created_at", "min"))
                .sort_values("created_at")
            )
            values = daily["hours"].to_numpy(dtype=float)
            avg_sleep = float(np.mean(values))
            sleep_std = float(np.std(values)) if len(values) > 1 else 0.0
            sleep_series = [
                {
                    "date": row.day.isoformat(),
                    "hours": round1(row.hours),
                    "origin": origin,
                }
                for row in daily.itertuples(index=False)
            ]

    stress_df = _dated_frame(records.get("stress") or [])
    avg_stress = None
    stress_slope = None
    stress_direction = None
    stress_series = []
    if not stress_df.empty and "level" in stress_df.columns:
        stress_df["level"] = pd.to_numeric(stress_df["level"], errors="coerce")
        stress_df = stress_df.dropna(subset=["level"])
        if not stress_df.empty:
            daily = (
                stress_df.groupby("day", as_index=False)
                .agg(level=("level", "mean"), created_at=("created_at", "min"))
                .sort_values("created_at")
            )
            values = daily["level"].to_numpy(dtype=float)
            avg_stress = float(np.mean(values))
            stress_series = [
                {
                    "date": row.day.isoformat(),
                    "level": round1(row.level),
                    "origin": origin,
                }
                for row in daily.itertuples(index=False)
            ]
            if len(values) >= 3:
                t0 = daily["created_at"].iloc[0]
                x = (daily["created_at"] - t0).dt.total_seconds().to_numpy() / 86400.0
                if float(np.max(x) - np.min(x)) > 0:
                    stress_slope = float(np.polyfit(x, values, 1)[0])
                else:
                    stress_slope = 0.0
                if stress_slope > 0.15:
                    stress_direction = "increasing"
                elif stress_slope < -0.15:
                    stress_direction = "decreasing"
                else:
                    stress_direction = "steady"

    mood_df = _dated_frame(records.get("mood") or [])
    mood_counts = {}
    recent_moods = []
    if not mood_df.empty and "mood" in mood_df.columns:
        mood_df = mood_df.dropna(subset=["mood"]).sort_values("created_at")
        if not mood_df.empty:
            counts = mood_df["mood"].astype(str).value_counts()
            mood_counts = {str(key): int(value) for key, value in counts.items()}
            recent_moods = [
                {"mood": str(row.mood), "date": row.day.isoformat(), "origin": origin}
                for row in mood_df.tail(7).itertuples(index=False)
            ]

    water_df = _dated_frame(records.get("water") or [])
    avg_water = None
    water_days = 0
    if not water_df.empty and "amount" in water_df.columns:
        water_df["amount"] = pd.to_numeric(water_df["amount"], errors="coerce")
        water_df = water_df.dropna(subset=["amount"])
        if not water_df.empty:
            daily = water_df.groupby("day")["amount"].sum()
            avg_water = float(np.mean(daily.to_numpy(dtype=float)))
            water_days = int(daily.shape[0])

    sleep_days = len(sleep_series)
    stress_days = len(stress_series)
    limited = sleep_days < 3 or stress_days < 3

    if demo:
        notes.append(
            "This simulation uses the labelled sample student. Sample rows stay inside the simulator and are not written to wellness logs."
        )
    if sleep_days == 0:
        notes.append(
            "No sleep records are on file. Sleep hours in the scenarios come from the controls."
        )
    elif sleep_days < 3:
        notes.append(
            "Fewer than 3 sleep days are on file, so the sleep average is only a short snapshot."
        )
    if stress_days == 0:
        notes.append(
            "No self-reported stress records are on file. The planning index uses the schedule only."
        )
    elif stress_days < 3:
        notes.append(
            "Fewer than 3 stress days are on file, so a stress trend is not calculated."
        )

    return {
        "origin": origin,
        "limited": limited,
        "sleep_days": sleep_days,
        "avg_sleep": None if avg_sleep is None else round1(avg_sleep),
        "sleep_std": None if sleep_std is None else round(sleep_std, 2),
        "sleep_series": sleep_series,
        "stress_days": stress_days,
        "avg_stress": None if avg_stress is None else round1(avg_stress),
        "stress_slope_per_day": None if stress_slope is None else round(stress_slope, 3),
        "stress_direction": stress_direction,
        "stress_series": stress_series,
        "mood_count": int(sum(mood_counts.values())),
        "mood_counts": mood_counts,
        "recent_moods": recent_moods,
        "water_days": water_days,
        "avg_water_glasses": None if avg_water is None else round1(avg_water),
        "notes": notes,
    }


def prepare_items(raw_items, today, horizon):
    end = today + timedelta(days=horizon - 1)
    prepared = []
    outside = []
    skipped = 0
    for raw in raw_items or []:
        try:
            kind = str(raw.get("item_type", "")).lower().strip()
            title = str(raw.get("title", "")).strip()[:200]
            if kind not in ALLOWED_TYPES or not title:
                skipped += 1
                continue
            due = parse_day(raw.get("due_date"))
            estimated = as_float(raw.get("estimated_hours"), -1)
            completed = as_float(raw.get("completed_hours"), 0)
            if estimated <= 0 or estimated > 80 or completed < 0 or completed > estimated:
                skipped += 1
                continue
            remaining = round(estimated - completed, 2)
            if remaining <= 0.05:
                continue
            entry = {
                "title": title,
                "item_type": kind,
                "due_date": due.isoformat(),
                "due": due,
                "remaining": remaining,
                "weight": TYPE_WEIGHT[kind],
            }
            if due < today:
                entry["overdue"] = True
                entry["due_index"] = 0
                prepared.append(entry)
            elif due > end:
                outside.append(
                    {
                        "title": title,
                        "item_type": kind,
                        "due_date": due.isoformat(),
                        "remaining_hours": remaining,
                    }
                )
            else:
                entry["overdue"] = False
                entry["due_index"] = (due - today).days
                prepared.append(entry)
        except (TypeError, ValueError, AttributeError):
            skipped += 1
    return prepared, outside, skipped


def _add_session(day, title, kind, amount):
    for session in day["sessions"]:
        if session["title"] == title and session["item_type"] == kind:
            session["hours"] = round(session["hours"] + amount, 2)
            return
    day["sessions"].append(
        {"title": title, "item_type": kind, "hours": round(amount, 2)}
    )


def _place(hours, window, capacity, front):
    remaining = round(float(hours), 2)
    placed = []
    if front:
        for index in window:
            if remaining <= 0.05:
                break
            amount = round(min(capacity[index], remaining), 2)
            if amount <= 0:
                continue
            capacity[index] = round(capacity[index] - amount, 2)
            remaining = round(remaining - amount, 2)
            placed.append((index, amount))
        return placed, remaining

    guard = 0
    while remaining > 0.05 and guard < 40:
        guard += 1
        open_days = [index for index in window if capacity[index] > 0.05]
        if not open_days:
            break
        share = remaining / len(open_days)
        progressed = False
        for index in open_days:
            if remaining <= 0.05:
                break
            amount = round(min(capacity[index], share, remaining), 2)
            if amount <= 0:
                continue
            capacity[index] = round(capacity[index] - amount, 2)
            remaining = round(remaining - amount, 2)
            placed.append((index, amount))
            progressed = True
        if not progressed:
            break
    return placed, remaining


def schedule(items, horizon, study_cap, mode):
    capacity = [round(float(study_cap), 2) for _ in range(horizon)]
    days = [
        {"sessions": [], "study_hours": 0.0, "deadline_titles": []}
        for _ in range(horizon)
    ]
    # Earlier deadlines are placed first so a later project cannot consume
    # days that an internal exam still needs. Priority only breaks ties
    # on the same due date. Emergency mode then packs those hours toward
    # the start of each deadline window.
    ordered = sorted(items, key=lambda item: (item["due_index"], -item["weight"], item["title"]))

    unmet = []
    for item in ordered:
        window = list(range(0, min(horizon - 1, item["due_index"]) + 1))
        days[item["due_index"]]["deadline_titles"].append(item["title"])
        placed, left = _place(item["remaining"], window, capacity, mode == "emergency")
        for index, amount in placed:
            _add_session(days[index], item["title"], item["item_type"], amount)
            days[index]["study_hours"] = round(days[index]["study_hours"] + amount, 2)
        if left > 0.05:
            unmet.append(
                {
                    "title": item["title"],
                    "item_type": item["item_type"],
                    "due_date": item["due_date"],
                    "unmet_hours": round(left, 2),
                }
            )
    return days, unmet


def choose_cap(items, horizon, floor, ceiling, mode):
    floor = round(clamp(floor, 1, 10), 2)
    ceiling = round(clamp(ceiling, floor, 10), 2)
    candidates = []
    value = ceiling
    while value >= floor - 0.001:
        candidates.append(round(value, 2))
        value = round(value - 0.5, 2)
    if not candidates:
        candidates = [floor]
    best_cap = candidates[0]
    best_unmet = None
    for cap in sorted(candidates):
        _, unmet = schedule(items, horizon, cap, mode)
        unmet_hours = round(sum(item["unmet_hours"] for item in unmet), 2)
        if best_unmet is None or unmet_hours < best_unmet - 0.05:
            best_unmet = unmet_hours
            best_cap = cap
        elif best_unmet is not None and abs(unmet_hours - best_unmet) <= 0.05 and cap < best_cap:
            best_cap = cap
    return best_cap


def routine_for(mode, controls, items, horizon):
    sleep = controls["sleep_hours"]
    study = controls["study_hours"]
    breaks = controls["breaks"]
    exercise = controls["exercise_minutes"]

    if mode == "current":
        return {
            "sleep_hours": sleep,
            "study_hours": study,
            "breaks": breaks,
            "exercise_minutes": exercise,
            "description": "The future of the hours you set, including sleep as low as 1 hour.",
        }

    if mode == "balanced":
        floor = max(4.0, min(study, 6.0))
        return {
            "sleep_hours": round1(clamp(max(sleep, 7.5), 7.5, 9)),
            "study_hours": choose_cap(items, horizon, floor, 6.0, "balanced"),
            "breaks": max(4, breaks),
            "exercise_minutes": int(clamp(max(30, exercise), 30, 90)),
            "description": "Keeps sleep at 7.5 hours or more, caps study at 6 hours, and reserves breaks and movement.",
        }

    floor = max(6.0, min(study, 8.0))
    return {
        "sleep_hours": round1(clamp(max(sleep, 6.5), 6.5, 8)),
        "study_hours": choose_cap(items, horizon, floor, 8.0, "emergency"),
        "breaks": int(clamp(max(3, min(breaks, 4)), 3, 4)),
        "exercise_minutes": int(clamp(max(20, min(exercise, 30)), 20, 30)),
        "description": "Front-loads urgent academic work. Sleep stays at 6.5 hours or more, and study stays at 8 hours or less.",
    }


def daily_pressure(sleep, study_today, breaks, exercise_min, deadline_today, reported, sleep_std):
    sleep_component = min(40.0, max(0.0, 7.5 - sleep) * 10.0)
    load_component = min(35.0, (float(study_today) / 8.0) * 35.0)
    cluster = 12.0 if deadline_today else 0.0
    consistency = 0.0 if sleep_std is None else min(12.0, float(sleep_std) * 6.0)
    relief = min(18.0, breaks * 2.0 + exercise_min / 15.0)
    schedule_part = sleep_component + load_component + cluster + consistency
    if reported is not None:
        raw = 0.35 * ((reported / 10.0) * 100.0) + 0.65 * schedule_part - relief
    else:
        raw = schedule_part + 15.0 - relief
    return round1(clamp(raw, 0, 100))


def balance_score(sleep, study, breaks, exercise_min, unmet_ratio, pressure):
    sleep_part = clamp((sleep - 5.0) / 3.5, 0, 1) * 35
    load_part = clamp(1 - (study / 10.0), 0, 1) * 25
    recovery_part = clamp(breaks / 6.0, 0, 1) * 15 + clamp(exercise_min / 45.0, 0, 1) * 10
    coverage_part = clamp(1 - unmet_ratio, 0, 1) * 15
    score = sleep_part + load_part + recovery_part + coverage_part - max(0.0, pressure - 70) * 0.25
    return round1(clamp(score, 0, 100))


def materialize(days, today, routine, recorded):
    reported = recorded["avg_stress"] if recorded["stress_days"] >= 3 else None
    sleep_std = recorded["sleep_std"] if recorded["sleep_days"] >= 3 else None
    break_hours = round(routine["breaks"] * 0.25, 2)
    exercise_hours = round(routine["exercise_minutes"] / 60, 2)
    recovery = round(break_hours + exercise_hours, 2)
    timeline = []
    for index, day in enumerate(days):
        current = today + timedelta(days=index)
        pressure = daily_pressure(
            routine["sleep_hours"],
            day["study_hours"],
            routine["breaks"],
            routine["exercise_minutes"],
            bool(day["deadline_titles"]),
            reported,
            sleep_std,
        )
        unscheduled = round(
            max(0.0, 24 - routine["sleep_hours"] - day["study_hours"] - recovery),
            2,
        )
        timeline.append(
            {
                "date": current.isoformat(),
                "origin": "simulated",
                "sleep_hours": routine["sleep_hours"],
                "study_hours": round(day["study_hours"], 2),
                "break_count": routine["breaks"],
                "break_hours": break_hours,
                "exercise_minutes": routine["exercise_minutes"],
                "planned_recovery_hours": recovery,
                "unscheduled_hours": unscheduled,
                "sessions": day["sessions"],
                "deadlines": day["deadline_titles"],
                "estimated_workload_pressure": pressure,
            }
        )
    return timeline


def build_scenario(mode, name, controls, items, today, horizon, recorded):
    routine = routine_for(mode, controls, items, horizon)
    days, unmet = schedule(items, horizon, routine["study_hours"], mode)
    timeline = materialize(days, today, routine, recorded)
    frame = pd.DataFrame(timeline)
    total_scheduled = float(frame["study_hours"].sum()) if not frame.empty else 0.0
    avg_pressure = float(frame["estimated_workload_pressure"].mean()) if not frame.empty else 0.0
    avg_recovery = float(frame["planned_recovery_hours"].mean()) if not frame.empty else 0.0
    unmet_hours = round(sum(item["unmet_hours"] for item in unmet), 2)
    total_remaining = round(sum(item["remaining"] for item in items), 2)
    unmet_ratio = (unmet_hours / total_remaining) if total_remaining else 0.0
    balance = balance_score(
        routine["sleep_hours"],
        routine["study_hours"],
        routine["breaks"],
        routine["exercise_minutes"],
        unmet_ratio,
        avg_pressure,
    )
    if total_remaining == 0:
        fit_label = "No deadline hours fall inside this timeline."
    elif unmet_hours <= 0.05:
        fit_label = "Planned hours in this window fit before their deadlines."
    else:
        fit_label = f"{round1(unmet_hours)} planned hours do not fit before their deadlines."

    return {
        "id": mode,
        "name": name,
        "description": routine["description"],
        "sleep_hours": routine["sleep_hours"],
        "study_hours": routine["study_hours"],
        "breaks": routine["breaks"],
        "exercise_minutes": routine["exercise_minutes"],
        "planned_recovery_hours": round1(avg_recovery),
        "total_scheduled_hours": round1(total_scheduled),
        "unmet_hours": round1(unmet_hours),
        "unmet": unmet,
        "avg_pressure": round1(avg_pressure),
        "balance_score": balance,
        "fit_label": fit_label,
        "timeline": timeline,
    }


def deadlines_clustered(items):
    if len(items) < 3:
        return False
    dates = sorted({item["due"] for item in items})
    for start in dates:
        count = sum(1 for item in items if 0 <= (item["due"] - start).days <= 2)
        if count >= 3:
            return True
    return False


def distribution_lines(scenario):
    buckets = {}
    for day in scenario["timeline"]:
        for session in day["sessions"]:
            entry = buckets.setdefault(session["title"], {"hours": 0.0, "dates": []})
            entry["hours"] += session["hours"]
            entry["dates"].append(day["date"])
    lines = []
    for title, entry in buckets.items():
        lines.append(
            f"{title}: {round1(entry['hours'])} hours from {entry['dates'][0]} to {entry['dates'][-1]}."
        )
    return lines


def _limited_prefix(recorded, demo):
    parts = []
    if demo:
        parts.append("This answer uses the labelled sample student.")
    if recorded["limited"]:
        parts.append(
            "History is limited, so treat the numbers as a planning estimate from the records and controls that are actually present."
        )
    return " ".join(parts)


def advisor(recorded, scenarios, items, horizon, demo):
    current = scenarios["current"]
    balanced = scenarios["balanced"]
    emergency = scenarios["emergency"]
    prefix = _limited_prefix(recorded, demo)

    def join(*sentences):
        body = " ".join(sentence for sentence in sentences if sentence)
        if prefix:
            return f"{prefix} {body}"
        return body

    exams = [item for item in items if item["item_type"] in {"exam", "viva", "lab"}]
    exam_bits = [
        f"{item['title']} on {item['due_date']} ({round1(item['remaining'])} hours remaining)"
        for item in exams
    ]

    low_sleep = ""
    if recorded["avg_sleep"] is not None and recorded["avg_sleep"] < 6.5:
        low_sleep = (
            f"Recorded sleep averages {recorded['avg_sleep']} hours across {recorded['sleep_days']} days. "
            f"The balanced plan uses {balanced['sleep_hours']} hours as a more sustainable target."
        )

    heavy_study = ""
    if current["study_hours"] >= 8:
        heavy_study = (
            f"A study cap of {current['study_hours']} hours fills most of the waking day. "
            "The balanced plan keeps study at 6 hours or less so breaks and sleep stay in the schedule."
        )

    cluster = ""
    if deadlines_clustered(items):
        cluster = (
            "Several deadlines fall within the same few days. "
            "Each plan spreads work across the days before a due date, and hours that still do not fit stay listed as unmet."
        )

    rising = ""
    if recorded["stress_direction"] == "increasing":
        rising = (
            f"Self-reported stress is increasing across {recorded['stress_days']} recorded days "
            f"(about {recorded['stress_slope_per_day']} points per day on the 1–10 log). "
            "A practical next step is to keep the breaks in the balanced plan and to ask a friend, mentor, or campus support service for help if the workload feels hard to carry. "
            "That trend is a description of the log, not a diagnosis."
        )

    water = ""
    if recorded["water_days"] >= 3 and recorded["avg_water_glasses"] is not None and recorded["avg_water_glasses"] < 6:
        water = (
            f"Logged water averages {recorded['avg_water_glasses']} glasses a day over {recorded['water_days']} days. "
            "A bottle at the desk is a small routine change that can sit alongside the study plan."
        )

    no_deadlines = ""
    if not items:
        no_deadlines = "No academic deadlines are inside this timeline, so the comparison is about the daily routine only."

    continue_answer = join(
        f"Continuing the current controls means {current['sleep_hours']} hours of sleep, up to {current['study_hours']} study hours, {current['breaks']} breaks, and {current['exercise_minutes']} minutes of movement.",
        f"Over {horizon} days this schedules {current['total_scheduled_hours']} academic hours.",
        current["fit_label"],
        f"The average estimated workload pressure is {current['avg_pressure']} on a 0–100 planning index, with a study-life balance score of {current['balance_score']}.",
        "The planning index describes the schedule. It is not a forecast of stress, burnout, or health.",
        low_sleep,
        heavy_study,
        cluster,
        rising,
        no_deadlines,
    )

    if exam_bits:
        exam_sentence = "Urgent academic dates in this window: " + "; ".join(exam_bits) + "."
    else:
        exam_sentence = "No internal exams, vivas, or lab deadlines are inside this timeline. Assignments and projects are still scheduled by their due dates."

    internals_answer = join(
        exam_sentence,
        f"Emergency Examination Mode uses {emergency['sleep_hours']} hours of sleep and up to {emergency['study_hours']} study hours, with {emergency['breaks']} breaks.",
        "Sleep is held at 6.5 hours or more. The plan does not trade a full night away to clear a deadline.",
        f"It schedules {emergency['total_scheduled_hours']} hours. {emergency['fit_label']}",
        cluster,
        low_sleep,
    )

    ranking = sorted(
        [current, balanced, emergency],
        key=lambda item: (item["balance_score"], -item["unmet_hours"]),
        reverse=True,
    )
    leader = ranking[0]
    sustainable_answer = join(
        f"{leader['name']} has the highest study-life balance score at {leader['balance_score']}.",
        f"Continue My Current Routine scores {current['balance_score']} with {current['unmet_hours']} unmet hours.",
        f"Balanced Student Life scores {balanced['balance_score']} with {balanced['unmet_hours']} unmet hours, {balanced['sleep_hours']} hours of sleep, and a {balanced['study_hours']}-hour study cap.",
        f"Emergency Examination Mode scores {emergency['balance_score']} with {emergency['unmet_hours']} unmet hours and sleep held at {emergency['sleep_hours']} hours.",
        "The higher balance score is the more even routine. Lower unmet hours means more of the planned work fits before the deadline. Those are separate planning facts.",
        heavy_study,
    )

    spread = distribution_lines(balanced)
    if spread:
        spread_text = "Balanced distribution: " + " ".join(spread)
    else:
        spread_text = "There is no deadline work to distribute inside this timeline."
    unmet_text = ""
    if balanced["unmet"]:
        bits = [
            f"{item['title']} still has {item['unmet_hours']} hours past the daily cap"
            for item in balanced["unmet"]
        ]
        unmet_text = "Unmet after the balanced cap: " + "; ".join(bits) + "."
    distribute_answer = join(spread_text, unmet_text, cluster, no_deadlines)

    def shift(label, new_value, old_value, unit):
        diff = round(float(new_value) - float(old_value), 1)
        if abs(diff) < 0.05:
            return f"{label} stays at {new_value}{unit}."
        word = "moves up" if diff > 0 else "moves down"
        return f"{label} {word} from {old_value}{unit} to {new_value}{unit}."

    schedule_answer = join(
        "From the current controls toward the balanced plan:",
        shift("Sleep", balanced["sleep_hours"], current["sleep_hours"], " hours"),
        shift("Study cap", balanced["study_hours"], current["study_hours"], " hours"),
        shift("Breaks", balanced["breaks"], current["breaks"], ""),
        shift("Movement", balanced["exercise_minutes"], current["exercise_minutes"], " minutes"),
        f"Planned recovery in the balanced day is {balanced['planned_recovery_hours']} hours, from breaks and movement.",
        low_sleep,
        heavy_study,
        water,
    )

    questions = [
        {
            "id": "continue",
            "prompt": "What if I continue my current routine?",
            "answer": continue_answer,
        },
        {
            "id": "internals",
            "prompt": "How can I manage my upcoming internals?",
            "answer": internals_answer,
        },
        {
            "id": "sustainable",
            "prompt": "Which scenario is more sustainable?",
            "answer": sustainable_answer,
        },
        {
            "id": "distribute",
            "prompt": "How should I distribute my assignments?",
            "answer": distribute_answer,
        },
        {
            "id": "schedule",
            "prompt": "What should I change in my daily schedule?",
            "answer": schedule_answer,
        },
    ]
    return {"engine": "rule-based", "questions": questions}


def assumptions_for(demo, skipped, recorded):
    lines = [
        "Estimated workload pressure is a 0–100 planning index. Hours of sleep under 7.5 add up to 40 points, scheduled study adds up to 35 points at 8 hours, a deadline day adds 12 points, and uneven sleep adds up to 12 points when at least 3 sleep days exist. Breaks and movement remove up to 18 points.",
        "When at least 3 stress days exist, 35 percent of that index follows the recorded average (level divided by 10, then scaled to 100) and 65 percent follows the schedule terms. With fewer stress days, the index uses the schedule terms plus a flat 15 points.",
        "Continue My Current Routine copies the simulator controls. Balanced Student Life keeps sleep at 7.5 hours or more and study at 6 hours or less. Emergency Examination Mode keeps sleep at 6.5 hours or more and study at 8 hours or less.",
        "Study hours are the routine being simulated. They are not attendance records.",
        "Hours that do not fit before a deadline remain in the unmet list.",
        "Simulated dates are estimates. Recorded sleep, stress, mood, and water keep their own origin label.",
    ]
    if demo:
        lines.append(
            "Demo mode is the sample student: about 5 hours of sleep, self-reported stress around 8/10, three internals, two assignments, and one project. It does not replace saved student rows."
        )
    elif recorded["limited"]:
        lines.append(
            "Personalization is limited until more sleep and stress days are logged. The scenarios still use the controls and any deadlines you saved."
        )
    if skipped:
        lines.append(f"{skipped} academic rows were skipped because the type, date, or hours were invalid.")
    return lines


def public_items(items):
    return [
        {
            "title": item["title"],
            "item_type": item["item_type"],
            "due_date": item["due_date"],
            "remaining_hours": item["remaining"],
            "overdue": item["overdue"],
        }
        for item in items
    ]


def simulate(payload):
    payload = payload or {}
    try:
        today = parse_day(payload.get("today")) if payload.get("today") else datetime.now().date()
    except ValueError:
        today = datetime.now().date()

    horizon = as_int(payload.get("horizon_days"), 7)
    if horizon not in HORIZONS:
        horizon = 7

    demo = bool(payload.get("demo"))
    controls = clean_controls(payload.get("controls"))
    if demo:
        records = demo_records(today)
        raw_items = demo_items(today)
    else:
        records = payload.get("records") or {}
        raw_items = payload.get("academic_items") or []

    recorded = summarize_records(records, demo)
    items, outside, skipped = prepare_items(raw_items, today, horizon)
    if not items and not demo:
        recorded["notes"].append(
            "No academic deadlines are inside this timeline. Add exams, assignments, labs, vivas, or projects to simulate workload."
        )

    scenarios = {
        "current": build_scenario(
            "current",
            "Continue My Current Routine",
            controls,
            items,
            today,
            horizon,
            recorded,
        ),
        "balanced": build_scenario(
            "balanced",
            "Balanced Student Life",
            controls,
            items,
            today,
            horizon,
            recorded,
        ),
        "emergency": build_scenario(
            "emergency",
            "Emergency Examination Mode",
            controls,
            items,
            today,
            horizon,
            recorded,
        ),
    }

    return {
        "ok": True,
        "source": "demo" if demo else "records",
        "limited": recorded["limited"],
        "today": today.isoformat(),
        "horizon_days": horizon,
        "controls": controls,
        "recorded": recorded,
        "academic_window": public_items(items),
        "outside_horizon": outside,
        "assumptions": assumptions_for(demo, skipped, recorded),
        "scenarios": scenarios,
        "advisor": advisor(recorded, scenarios, items, horizon, demo),
    }


def main():
    for line in sys.stdin:
        text = line.strip()
        if not text:
            continue
        try:
            payload = json.loads(text)
            if payload.get("ping"):
                result = {"ok": True, "pong": True}
            else:
                result = simulate(payload)
        except Exception as exc:
            result = {"ok": False, "error": str(exc)}
        sys.stdout.write(json.dumps(result, allow_nan=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
