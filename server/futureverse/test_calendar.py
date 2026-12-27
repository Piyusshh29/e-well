import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from parse_calendar import parse_ics, parse_text, parse_csv

TODAY = date(2026, 11, 23)


def test_ics_and_text():
    ics = """BEGIN:VCALENDAR
BEGIN:VEVENT
SUMMARY:Engineering Mathematics internals
DTSTART;VALUE=DATE:20261125
END:VEVENT
BEGIN:VEVENT
SUMMARY:Mini project submission
DUE:20261207T180000Z
END:VEVENT
END:VCALENDAR
"""
    items = parse_ics(ics, TODAY)
    titles = {item["title"] for item in items}
    assert "Engineering Mathematics internals" in titles
    assert any(item["item_type"] == "exam" for item in items)
    assert any(item["item_type"] == "project" for item in items)

    text = "\n".join([
        "25 Nov 2026 Data Structures internals",
        "Lab record due 28/11/2026",
        "no date on this line",
    ])
    parsed = parse_text(text, TODAY)
    kinds = {item["title"]: item["item_type"] for item in parsed}
    assert kinds["Data Structures internals"] == "exam"
    assert kinds["Lab record due"] == "lab" or any(item["item_type"] == "lab" for item in parsed)

    csv_text = "title,date\nNetworks assignment,2026-12-01\n"
    csv_items = parse_csv(csv_text, TODAY)
    assert csv_items[0]["item_type"] == "assignment"
    assert csv_items[0]["due_date"] == "2026-12-01"
    print("calendar parser passed")


if __name__ == "__main__":
    test_ics_and_text()
