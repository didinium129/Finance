"""Ganap for desktop Anki (Qt6). Read the collection, never change cards or scheduling."""
import hashlib
import json
import os
import re
import secrets
import sqlite3
from anki.httpclient import HttpClient
from datetime import datetime
from pathlib import Path

from aqt import gui_hooks, mw
from aqt.qt import (QAction, QDialog, QLineEdit, QLabel, QTimer, QListWidget, QListWidgetItem,
                    QPushButton, Qt, QVBoxLayout)
from aqt.operations import QueryOp
from aqt.utils import showWarning, tooltip

from .summary import build

ROOT = Path(__file__).parent
SCRIPT = (ROOT / "choice.js").read_text(encoding="utf8")
pending = {}
profile = None
selected = set()


def connect():
    db = sqlite3.connect(profile)
    db.execute("create table if not exists picks (rid integer primary key, cid integer, ok integer)")
    db.execute("create table if not exists settings (k text primary key, v text)")
    return db


def setting(name, default=""):
    with connect() as db:
        row = db.execute("select v from settings where k=?", (name,)).fetchone()
        return row[0] if row else default


def save(name, value):
    with connect() as db:
        db.execute("insert or replace into settings values (?,?)", (name, value))


def opened(*args):
    global profile, selected
    base = ROOT / "user_files"
    base.mkdir(mode=0o700, exist_ok=True)
    stamp = hashlib.sha256(os.fsencode(mw.pm.profileFolder())).hexdigest()
    profile = base / (stamp + ".sqlite")
    selected = set(json.loads(setting("decks", "[]")))
    os.chmod(profile, 0o600)
    mark_dirty()
    QTimer.singleShot(3500, sync)


def closed(*args):
    global profile, selected, message
    message = ""
    pending.clear()
    profile, selected = None, set()


def front(text, card, kind):
    if kind != "reviewQuestion":
        return text
    pending.clear()
    if (card.odid or card.did) not in selected or "rounds-front" not in text:
        return text
    token = secrets.token_hex(12)
    pending.update(cid=card.id, token=token)
    return text + "<script>" + SCRIPT.replace("__ATTEMPT__", token) + "</script>"


def receive(handled, message, context):
    if not isinstance(message, str) or not message.startswith("ganap-choice:") or context is not mw.reviewer:
        return handled
    match = re.fullmatch(r"ganap-choice:([0-9a-f]{24}):([A-D]):([A-D])", message)
    if match and pending.get("token") == match[1] and "ok" not in pending:
        pending["ok"] = match[2] == match[3]
    return (True, None)


def answered(reviewer, card, ease):
    try:
        if profile and pending.get("cid") == card.id and "ok" in pending:
            rid = mw.col.db.scalar("select max(id) from revlog where cid=? and ease=?", card.id, ease)
            if rid:
                with connect() as db:
                    db.execute("insert or replace into picks values (?,?,?)", (rid, card.id, pending["ok"]))
    except Exception as exc:
        print("Ganap: could not record choice", type(exc).__name__)
    finally:
        pending.clear()
        if (card.odid or card.did) in selected:
            mark_dirty()


def generate(path, decks, success, failure):
    def run(col):
        if path != profile:
            raise ValueError("Profile changed.")
        with sqlite3.connect(path) as db:
            choices = {(rid, cid): bool(ok) for rid, cid, ok in db.execute("select * from picks")}
        return build(col, decks, choices)
    QueryOp(parent=mw, op=run, success=success
            ).failure(failure).run_in_background()


def settings(*args):
    if not mw.col or not profile:
        return
    box = QDialog(mw)
    box.setWindowTitle("Ganap • Anki")
    box.resize(480, 490)
    layout = QVBoxLayout(box)
    def hint(text):
        label = QLabel(text)
        label.setWordWrap(True)
        layout.addWidget(label)
        return label
    def button(title, fn):
        b = QPushButton(title)
        b.clicked.connect(lambda checked=False: fn())
        layout.addWidget(b)
        return b
    hint("Check each deck and subdeck to include. Ganap uses deck and topic names plus daily counts for the last 90 days. Keep sensitive decks unchecked.")
    listing = QListWidget()
    layout.addWidget(listing)
    items = []
    for deck in mw.col.decks.all_names_and_ids(include_filtered=False):
        item = QListWidgetItem(deck.name, listing)
        item.setCheckState(Qt.CheckState.Checked if deck.id in selected else Qt.CheckState.Unchecked)
        items.append((item, deck.id))

    def store():
        ids = {i for item, i in items if item.checkState() == Qt.CheckState.Checked}
        if not ids:
            showWarning("Check a deck with cards first.", parent=box)
            return False
        save("decks", json.dumps(sorted(ids)))
        selected.clear()
        selected.update(ids)
        return True

    hint(status())
    code = QLineEdit()
    code.setEchoMode(QLineEdit.EchoMode.Password)
    code.setPlaceholderText("Paste pairing code from Ganap" if not setting("code") else "Already paired • paste only to replace")
    layout.addWidget(code)
    hint("On your Mac, use Check choice before rating an Autumn MCQ. Other reviews use your self-rating. Sync sends summaries only to Ganap.")
    def pair():
        key = code.text().strip() or setting("code")
        if not re.fullmatch("[0-9a-f]{64}", key):
            return showWarning("Open Compre → Progress → Anki, then copy your pairing code.", parent=box)
        if not store():
            return
        save("code", key)
        save("last", "")
        box.accept()
        mark_dirty()
        sync(True)

    def stop():
        save("code", "")
        save("last", "")
        selected.clear()
        save("decks", "[]")
        box.accept()
        tooltip("Stopped on this Mac. Remove the connection in Ganap to erase the cloud summary.")

    button("Save & sync now", pair)
    if setting("code"):
        button("Stop syncing on this Mac", stop)
    box.exec()


ENDPOINT = "https://goeupzaxjipbbgzjhzli.supabase.co/rest/v1/rpc/ganap_anki_upload"
PUBLISHABLE = "sb_publishable_Y5VV_7wvmkwPkOOYlZacWA_BeXBwzVp"
dirty = busy = False
message = ""


def status():
    return message or setting("last") or "Connect in Ganap → Compre → Progress → Anki."


def mark_dirty(*args):
    global dirty
    dirty = True


def upload(code, data):
    # Suppress redirects to avoid sending a revocable pairing code to another origin.
    with HttpClient() as client:
        r = client.session.post(ENDPOINT, json={"code":code,"payload":data},
                                headers={"apikey":PUBLISHABLE}, timeout=(5, 18), allow_redirects=False)
        r.raise_for_status()
        return r.json() is True


def sync(manual=False):
    global busy, dirty, message
    if not profile or busy or not selected or not dirty or not mw.col:
        return
    code = setting("code")
    if not code:
        return
    path = profile
    busy, dirty, message = True, False, "Syncing…"

    def finish(msg, retry=False):
        global busy, dirty, message
        busy = False
        if profile != path or code != setting("code"):
            return
        dirty = dirty or retry
        message = msg
        if manual:
            tooltip(msg)

    def failed(exc):
        finish("Sync failed. Check your connection and deck selection. Will retry.", True)

    def send(data):
        if profile != path or code != setting("code"):
            finish("Settings changed")
            return
        if len(data["rows"]) > 10000 or len(json.dumps(data).encode()) > 1950000:
            finish("Summary too large. Select fewer decks in Tools → Ganap.")
            return
        fingerprint = hashlib.sha256(json.dumps(data, ensure_ascii=False).encode()).hexdigest()
        if not manual and fingerprint == setting("sent") and setting("last"):
            finish(setting("last"))
            return

        def done(ok):
            if profile != path or code != setting("code"):
                finish("Settings changed")
                return
            if not ok:
                finish("Code revoked. Pair again in Ganap.")
                save("code", "")
                save("last", "")
                return
            save("sent", fingerprint)
            save("last", datetime.now().strftime("Synced %b %d at %H:%M"))
            finish(setting("last"))
        QueryOp(parent=mw, op=lambda _: upload(code, data), success=done
                ).without_collection().failure(failed).run_in_background()

    generate(path, selected.copy(), send, failed)


action = QAction("Ganap • Anki…", mw)
action.triggered.connect(settings)
mw.form.menuTools.addAction(action)
gui_hooks.profile_did_open.append(opened)
gui_hooks.profile_will_close.append(closed)
gui_hooks.card_will_show.append(front)
gui_hooks.webview_did_receive_js_message.append(receive)
gui_hooks.reviewer_did_answer_card.append(answered)

gui_hooks.sync_did_finish.append(mark_dirty)
poll = QTimer(mw)
poll.timeout.connect(sync)
poll.start(30000)
# Reconcile undo, deck edits and day boundaries even when no reviews are incoming.
recheck = QTimer(mw)
recheck.timeout.connect(mark_dirty)
recheck.start(300000)
