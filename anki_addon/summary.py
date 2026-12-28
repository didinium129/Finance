"""One snapshot of selected decks. No card IDs, questions, answers or user IDs leave Anki."""
import html
import re
from datetime import datetime, time, timedelta, timezone

MANILA = timezone(timedelta(hours=8))


def label(raw):
    return " ".join(html.unescape(re.sub(r"<[^>]*>", " ", raw)).split())[:80]


def build(col, selected, choices, today=None):
    today = today or datetime.now(MANILA).date()
    start = datetime.combine(today - timedelta(days=89), time.min, MANILA)
    decks = {d.id: d.name for d in col.decks.all_names_and_ids(include_filtered=False)
             if d.id in selected}
    if not decks:
        raise ValueError("Select at least one existing deck.")
    # Use original decks when reviewing in a filtered deck. Exclude reschedules.
    rows = col.db.all("""
        SELECT r.id, r.cid, r.ease, CASE WHEN c.odid=0 THEN c.did ELSE c.odid END,
               n.mid, n.flds
        FROM revlog r JOIN cards c ON c.id=r.cid JOIN notes n ON n.id=c.nid
        WHERE r.id>=? AND r.id<? AND r.ease BETWEEN 1 AND 4
          AND (CASE WHEN c.odid=0 THEN c.did ELSE c.odid END) IN (%s)
        ORDER BY r.id
    """ % ",".join("?" for _ in decks), int(start.timestamp()*1000),
        int((start + timedelta(days=90)).timestamp()*1000), *decks)
    fields, first, groups = {}, {}, {}
    for rid, cid, rating, did, mid, content in rows:
        day = datetime.fromtimestamp(rid/1000, MANILA).date().isoformat()
        parts = decks[did].split("::")
        subject = label(parts[0]) or "Other"
        if mid not in fields:
            model = col.models.get(mid) or {}
            fields[mid] = next((f["ord"] for f in model.get("flds", [])
                                if f["name"].casefold() == "topic"), None)
        idx = fields[mid]
        values = content.split("\x1f")
        topic = label(values[idx]) if idx is not None and idx < len(values) else ""
        topic = topic or label(parts[-1]) or subject
        group = groups.setdefault((day, subject, topic), dict(
            day=day, subject=subject, topic=topic, right=0, wrong=0,
            again=0, hard=0, good=0, easy=0, retries=0, repeated=0))
        # Never relabel a previous self-rating based on a later checked retry.
        checked = choices.get((rid, cid))
        failed = not checked if checked is not None else rating == 1
        card_day = (day, cid)
        if card_day in first:
            group["retries"] += 1
            if failed and first[card_day] == 1:
                group["repeated"] += 1
                first[card_day] = 2
            elif failed:
                first[card_day] = 2 if first[card_day] else 1
            continue
        first[card_day] = int(failed)
        if checked is not None:
            group["right" if checked else "wrong"] += 1
        else:
            group[("again", "hard", "good", "easy")[rating-1]] += 1
    return {"format":"ganap-anki-1", "through":today.isoformat(), "rows":list(groups.values())}
