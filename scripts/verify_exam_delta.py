"""Development-only independent schedule and calendar oracle; JSON on stdin."""

import json
import sys
from datetime import UTC, date, datetime
from uuid import NAMESPACE_URL, UUID, uuid5

from icalendar import Calendar

from unipulse.models import Event, Principal, ScheduleWindow
from unipulse.schedule import detect_conflicts, expand_events


def main() -> None:
    payload = json.load(sys.stdin)
    principal = Principal(
        subject=UUID(int=100),
        role="student",
        branch="CSE_AIML",
        semester=3,
        jti=UUID(int=101),
        expires_at=datetime(2035, 1, 1, tzinfo=UTC),
    )
    answers = []
    for case in payload.get("cases", []):
        events = []
        keys = {}
        for item in case["items"]:
            v = item["values"]
            if v["sections"] != "*" and case["section"] not in v["sections"].split("|"):
                continue
            if v["branch"] != "CSE_AIML" or v["semester"] != "3":
                continue
            uid = uuid5(NAMESPACE_URL, "exam-delta:" + item["key"])
            keys[uid] = item["key"]
            events.append(
                Event.model_validate(
                    dict(
                        event_id=uid,
                        branch="CSE_AIML",
                        semester=3,
                        kind=item["kind"],
                        title=v["title"],
                        provenance="synthetic",
                        allowed_roles=["student"],
                        starts_at=f"{v['date']}T{v['start']}:00+05:30",
                        ends_at=f"{v.get('end_date') or v['date']}T{v['end']}:00+05:30",
                    )
                )
            )
        window = ScheduleWindow.from_dates(date(2027, 1, 1), date(2027, 1, 10))
        clashes = detect_conflicts(expand_events(events, window, principal=principal))
        answers.append(
            [
                dict(
                    key=json.dumps(sorted(keys[e] for e in c.event_ids), separators=(",", ":")),
                    start=int(c.starts_at.timestamp() * 1000),
                    end=int(c.ends_at.timestamp() * 1000),
                    minutes=(c.ends_at - c.starts_at).total_seconds() / 60,
                    type=c.type,
                    section=case["section"],
                )
                for c in clashes
            ]
        )
    calendars = []
    for content in payload.get("calendars", []):
        parsed = Calendar.from_ical(content.encode())
        calendars.append(
            [
                dict(
                    uid=str(e["UID"]),
                    sequence=int(str(e["SEQUENCE"])),
                    start=e.decoded("DTSTART").isoformat(),
                    end=e.decoded("DTEND").isoformat(),
                    location=str(e["LOCATION"]),
                )
                for e in parsed.walk("VEVENT")
            ]
        )
    sys.stdout.write(json.dumps(dict(cases=answers, calendars=calendars)))


if __name__ == "__main__":
    main()
