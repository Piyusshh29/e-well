"""Read an academic calendar locally. No external AI service is used."""

import csv
import io
import json
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path

MONTHS = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}

HOURS = {"exam": 6, "viva": 3, "project": 8, "lab": 3, "assignment": 4}


def parse_day(value):
    return datetime.strptime(value, "%Y-%m-%d").date()


def classify(title):
    text = title.lower()
    if "viva" in text:
        return "viva"
    if "lab" in text or "practical" in text:
        return "lab"
    if "project" in text or "submission" in text:
        return "project"
    if any(word in text for word in ("exam", "internal", "midterm", "semester", "test")):
        return "exam"
    return "assignment"


def clean_title(title):
    title = title.replace("\ufeff", "")
    title = re.sub(r"\s+", " ", title).strip(" -–:|")
    title = re.sub(r"^(event|deadline|due)\s*[:\-]\s*", "", title, flags=re.I)
    return title[:200].strip()


def add_item(found, title, due, today):
    title = clean_title(title)
    if len(title) < 3 or due is None:
        return
    if due < today - timedelta(days=14) or due > today + timedelta(days=370):
        return
    kind = classify(title)
    key = (title.lower(), due.isoformat())
    if key in found:
        return
    found[key] = {
        "title": title,
        "item_type": kind,
        "due_date": due.isoformat(),
        "estimated_hours": HOURS[kind],
        "completed_hours": 0,
    }


def ics_date(raw):
    if not raw:
        return None
    match = re.search(r"(\d{8})", raw)
    if not match:
        return None
    try:
        return datetime.strptime(match.group(1), "%Y%m%d").date()
    except ValueError:
        return None


def parse_ics(text, today):
    found = {}
    unfolded = re.sub(r"\r?\n[ \t]", "", text)
    for block in re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", unfolded, flags=re.I | re.S):
        summary = re.search(r"^SUMMARY(?:;[^:]*)?:(.*)$", block, flags=re.I | re.M)
        due_match = re.search(r"^(?:DUE|DTSTART|DTEND)(?:;[^:]*)?:(.*)$", block, flags=re.I | re.M)
        title = summary.group(1).strip() if summary else ""
        due = ics_date(due_match.group(1) if due_match else "")
        add_item(found, title, due, today)
    return list(found.values())


def find_date(line, today):
    iso = re.search(r"(\d{4})-(\d{2})-(\d{2})", line)
    if iso:
        try:
            return datetime(int(iso.group(1)), int(iso.group(2)), int(iso.group(3))).date()
        except ValueError:
            return None
    numeric = re.search(r"\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b", line)
    if numeric:
        day, month, year = (int(numeric.group(1)), int(numeric.group(2)), int(numeric.group(3)))
        try:
            return datetime(year, month, day).date()
        except ValueError:
            try:
                return datetime(year, day, month).date()
            except ValueError:
                return None
    named = re.search(r"\b(\d{1,2})\s+([A-Za-z]{3,9})\.?\s*(\d{4})?\b", line)
    if named and named.group(2).lower() in MONTHS:
        year = int(named.group(3) or today.year)
        try:
            due = datetime(year, MONTHS[named.group(2).lower()], int(named.group(1))).date()
        except ValueError:
            return None
        if not named.group(3) and due < today - timedelta(days=14):
            due = due.replace(year=today.year + 1)
        return due
    named = re.search(r"\b([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s*(\d{4})?\b", line)
    if named and named.group(1).lower() in MONTHS:
        year = int(named.group(3) or today.year)
        try:
            due = datetime(year, MONTHS[named.group(1).lower()], int(named.group(2))).date()
        except ValueError:
            return None
        if not named.group(3) and due < today - timedelta(days=14):
            due = due.replace(year=today.year + 1)
        return due
    return None


def strip_date(line, due):
    cleaned = line
    cleaned = re.sub(r"\d{4}-\d{2}-\d{2}", " ", cleaned)
    cleaned = re.sub(r"\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b", " ", cleaned)
    if due:
        cleaned = re.sub(
            rf"\b0?{due.day}\s+[A-Za-z]{{3,9}}\.?\s*{due.year}\b",
            " ",
            cleaned,
            flags=re.I,
        )
        cleaned = re.sub(
            rf"\b[A-Za-z]{{3,9}}\.?\s+0?{due.day},?\s*{due.year}\b",
            " ",
            cleaned,
            flags=re.I,
        )
    return clean_title(cleaned)


def parse_text(text, today):
    found = {}
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if len(line) < 6 or line.startswith("#"):
            continue
        due = find_date(line, today)
        if not due:
            continue
        title = strip_date(line, due)
        add_item(found, title, due, today)
    return list(found.values())


def parse_csv(text, today):
    sample = text.splitlines()[0] if text.strip() else ""
    if "," not in sample and ";" not in sample:
        return parse_text(text, today)
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        return parse_text(text, today)
    fields = {name.lower().strip(): name for name in reader.fieldnames}
    title_key = next((fields[name] for name in fields if name in ("title", "event", "subject", "name", "summary")), None)
    date_key = next((fields[name] for name in fields if name in ("date", "due", "due_date", "deadline", "day")), None)
    if not title_key or not date_key:
        return parse_text(text, today)
    found = {}
    for row in reader:
        title = row.get(title_key) or ""
        due = find_date(str(row.get(date_key) or ""), today)
        add_item(found, title, due, today)
    return list(found.values())


def read_pdf(path):
    from pypdf import PdfReader

    reader = PdfReader(str(path))
    return "\n".join((page.extract_text() or "") for page in reader.pages)


def parse_file(path, today):
    file_path = Path(path)
    suffix = file_path.suffix.lower()
    try:
        if suffix == ".pdf":
            text = read_pdf(file_path)
            items = parse_text(text, today)
        else:
            text = file_path.read_text(encoding="utf-8", errors="ignore")
            if suffix == ".ics" or "BEGIN:VCALENDAR" in text.upper():
                items = parse_ics(text, today)
            elif suffix == ".csv":
                items = parse_csv(text, today)
            else:
                items = parse_text(text, today)
    except Exception as exc:
        return {"ok": False, "items": [], "message": f"The calendar could not be read. {exc}"}

    items.sort(key=lambda item: item["due_date"])
    if not items:
        return {
            "ok": False,
            "items": [],
            "message": "No dated events were found. Use a PDF, ICS, CSV, or TXT file with an event name and a date on each line.",
        }
    return {"ok": True, "items": items[:40], "message": f"Found {min(len(items), 40)} dates."}


def main():
    today = parse_day(sys.argv[2]) if len(sys.argv) > 2 else datetime.now().date()
    result = parse_file(sys.argv[1], today)
    sys.stdout.write(json.dumps(result))


if __name__ == "__main__":
    main()
