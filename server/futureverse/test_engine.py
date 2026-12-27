import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from engine import simulate


TODAY = "2026-11-23"
BASE_CONTROLS = {
    "sleep_hours": 5,
    "study_hours": 5,
    "breaks": 2,
    "exercise_minutes": 15,
}


def demo(controls=None, horizon=15):
    return simulate(
        {
            "today": TODAY,
            "horizon_days": horizon,
            "demo": True,
            "controls": controls or BASE_CONTROLS,
            "records": {
                "sleep": [{"hours": 9, "created_at": "2026-11-01"}],
                "stress": [],
                "mood": [],
                "water": [],
            },
            "academic_items": [],
        }
    )


def test_demo_uses_sample_not_caller_records():
    result = demo()
    assert result["ok"] is True
    assert result["source"] == "demo"
    assert result["recorded"]["origin"] == "demo_sample"
    assert abs(result["recorded"]["avg_sleep"] - 5) < 0.05
    assert abs(result["recorded"]["avg_stress"] - 8) < 0.05
    titles = {item["title"] for item in result["academic_window"]}
    assert "Engineering Mathematics internals" in titles
    assert "Mini project submission" in titles
    assert len([item for item in result["academic_window"] if item["item_type"] == "exam"]) == 3
    assert len([item for item in result["academic_window"] if item["item_type"] == "assignment"]) == 2


def test_three_scenarios_and_sleep_floors():
    result = demo()
    current = result["scenarios"]["current"]
    balanced = result["scenarios"]["balanced"]
    emergency = result["scenarios"]["emergency"]
    assert current["sleep_hours"] == 5
    assert current["study_hours"] == 5
    assert balanced["sleep_hours"] >= 7.5
    assert balanced["study_hours"] <= 6
    assert emergency["sleep_hours"] >= 6.5
    assert emergency["study_hours"] <= 8
    assert current["unmet_hours"] > balanced["unmet_hours"] > emergency["unmet_hours"]
    assert emergency["study_hours"] > balanced["study_hours"]
    for scenario in (current, balanced, emergency):
        assert len(scenario["timeline"]) == 15
        assert all(day["origin"] == "simulated" for day in scenario["timeline"])
        assert all(day["sleep_hours"] >= 6.5 for day in emergency["timeline"])


def test_more_sleep_lowers_pressure():
    short = demo()
    longer = demo(
        {
            "sleep_hours": 7.5,
            "study_hours": 5,
            "breaks": 2,
            "exercise_minutes": 15,
        }
    )
    short_pressure = short["scenarios"]["current"]["avg_pressure"]
    long_pressure = longer["scenarios"]["current"]["avg_pressure"]
    assert long_pressure < short_pressure - 5


def test_empty_records_are_not_filled_with_sample_stats():
    result = simulate(
        {
            "today": TODAY,
            "horizon_days": 7,
            "demo": False,
            "controls": {
                "sleep_hours": 6,
                "study_hours": 4,
                "breaks": 2,
                "exercise_minutes": 10,
            },
            "records": {"sleep": [], "stress": [], "mood": [], "water": []},
            "academic_items": [],
        }
    )
    assert result["source"] == "records"
    assert result["limited"] is True
    assert result["recorded"]["avg_sleep"] is None
    assert result["recorded"]["avg_stress"] is None
    assert result["scenarios"]["current"]["sleep_hours"] == 6
    assert result["scenarios"]["current"]["unmet_hours"] == 0
    assert any("limited" in note.lower() or "No sleep" in note for note in result["recorded"]["notes"])


def test_real_sleep_average_is_preserved():
    result = simulate(
        {
            "today": TODAY,
            "horizon_days": 7,
            "demo": False,
            "controls": {
                "sleep_hours": 7,
                "study_hours": 3,
                "breaks": 3,
                "exercise_minutes": 20,
            },
            "records": {
                "sleep": [
                    {"hours": 8, "created_at": "2026-11-20"},
                    {"hours": 9, "created_at": "2026-11-21"},
                    {"hours": 7, "created_at": "2026-11-22"},
                ],
                "stress": [
                    {"level": 4, "created_at": "2026-11-20"},
                    {"level": 5, "created_at": "2026-11-21"},
                    {"level": 4, "created_at": "2026-11-22"},
                ],
                "mood": [{"mood": "Good", "created_at": "2026-11-22"}],
                "water": [],
            },
            "academic_items": [
                {
                    "title": "Lab record",
                    "item_type": "lab",
                    "due_date": "2026-11-26",
                    "estimated_hours": 4,
                    "completed_hours": 1,
                }
            ],
        }
    )
    assert result["recorded"]["avg_sleep"] == 8
    assert result["recorded"]["origin"] == "recorded"
    assert result["scenarios"]["current"]["sleep_hours"] == 7
    assert result["academic_window"][0]["remaining_hours"] == 3
    assert result["scenarios"]["current"]["total_scheduled_hours"] == 3
    prompts = [item["prompt"] for item in result["advisor"]["questions"]]
    assert "What if I continue my current routine?" in prompts
    assert all("diagnosis" not in item["answer"].lower() or "not a diagnosis" in item["answer"].lower() or "not a forecast" in item["answer"].lower() for item in result["advisor"]["questions"])


def test_horizons_and_advisor_rules():
    result = demo(horizon=7)
    assert result["horizon_days"] == 7
    assert len(result["scenarios"]["current"]["timeline"]) == 7
    assert any(item["title"] == "Mini project submission" for item in result["outside_horizon"])
    answers = {item["id"]: item["answer"] for item in result["advisor"]["questions"]}
    assert "sample student" in answers["continue"].lower()
    assert "6.5" in answers["internals"]
    assert "Balanced Student Life" in answers["sustainable"]
    assert result["recorded"]["stress_direction"] == "increasing"


def main():
    tests = [
        test_demo_uses_sample_not_caller_records,
        test_three_scenarios_and_sleep_floors,
        test_more_sleep_lowers_pressure,
        test_empty_records_are_not_filled_with_sample_stats,
        test_real_sleep_average_is_preserved,
        test_horizons_and_advisor_rules,
    ]
    failed = 0
    for test in tests:
        try:
            test()
            print(f"PASS {test.__name__}")
        except Exception as exc:
            failed += 1
            print(f"FAIL {test.__name__}: {exc}")
    if failed:
        sys.exit(1)
    print(f"{len(tests)} tests passed")


if __name__ == "__main__":
    main()
