#!/usr/bin/env python3
"""Auto-sync NEW Telegram channel posts -> site (bot polling, hourly).

The bot @CairoCSPlanetMaterialBot is admin in the subject channels, so
Telegram queues every new channel post for it. This script polls
getUpdates (offset kept in telegram-live.json), maps each post's channel
to a subject code via assets/data/material.js telegram links, and appends
it to telegram-live.json:
  {"offset": N, "subjects": {"<code>": [{"url","text","date"}, ...]},
   "unmapped": [{"chat","title","url","text","date"}, ...]}
Unmapped posts (private channel whose id/title we cannot match to a
subject yet) are the review queue: map them once in material.js and
they join automatically next time. Old posts are NOT reachable this way
(Telegram gives bots no channel history); the old material was already
inventoried by hand and stays in the site data.

Needs the bot token as the GitHub Actions secret TELEGRAM_BOT_TOKEN
(repo Settings -> Secrets and variables -> Actions). The token must
never be committed. Without the secret this script exits 0 and changes
nothing, so the hourly workflow stays green until Bilal adds it once.

Telegram keeps queued updates ~24h, so hourly polling loses nothing;
if the workflow is paused for more than a day, posts in the gap are
missed and must be added by hand.
"""
import json
import os
import pathlib
import re
import sys
import tempfile
import urllib.request

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "telegram-live.json"
MATERIAL_JS = HERE / "assets" / "data" / "material.js"
MAX_PER_SUBJECT = 50
MAX_UNMAPPED = 100


def load_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def write_if_changed(path, obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == text:
        print(f"unchanged: {path.name}")
        return
    fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(text)
        os.replace(tmp, path)
    except BaseException:
        pathlib.Path(tmp).unlink(missing_ok=True)
        raise
    print(f"updated: {path.name}")


def channel_map():
    """public username (lowercase) -> subject code, from material.js."""
    raw = MATERIAL_JS.read_text(encoding="utf-8")
    material = json.loads(raw.split("=", 1)[1].strip().rstrip(";"))
    mapping = {}
    for s in material:
        for t in s.get("telegram") or []:
            m = re.match(r"https://t\.me/([A-Za-z0-9_]{4,})$", t.get("url", ""))
            if m:
                mapping[m.group(1).lower()] = s["code"]
    return mapping


def post_text(msg):
    text = (msg.get("text") or msg.get("caption") or "").strip()
    if not text:
        doc = msg.get("document") or {}
        text = (doc.get("file_name") or "").strip()
    if not text and msg.get("photo"):
        text = "صورة"
    if not text and msg.get("video"):
        text = "فيديو"
    return text[:200]


def main():
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not token:
        print("TELEGRAM_BOT_TOKEN secret not set; telegram sync skipped (no-op).")
        return
    state = load_json(OUT, {"offset": 0, "subjects": {}, "unmapped": []})
    offset = int(state.get("offset") or 0)
    subjects = state.get("subjects") or {}
    unmapped = state.get("unmapped") or []
    mapping = channel_map()

    added = 0
    while True:
        url = (
            f"https://api.telegram.org/bot{token}/getUpdates"
            f"?offset={offset}&limit=100&timeout=0"
            "&allowed_updates=%5B%22channel_post%22%2C%22edited_channel_post%22%5D"
        )
        with urllib.request.urlopen(url, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        if not data.get("ok"):
            sys.exit(f"ABORT: Telegram getUpdates not ok: {data.get('description')}")
        updates = data.get("result") or []
        if not updates:
            break
        for upd in updates:
            offset = max(offset, int(upd["update_id"]) + 1)
            msg = upd.get("channel_post") or upd.get("edited_channel_post")
            if not msg:
                continue
            chat = msg.get("chat") or {}
            username = (chat.get("username") or "").lower()
            text = post_text(msg)
            if username:
                link = f"https://t.me/{chat['username']}/{msg['message_id']}"
            else:
                cid = str(chat.get("id", "")).removeprefix("-100")
                link = f"https://t.me/c/{cid}/{msg['message_id']}"
            entry = {"url": link, "text": text, "date": msg.get("date") or 0}
            code = mapping.get(username)
            if code:
                lst = subjects.setdefault(code, [])
                if not any(x["url"] == link for x in lst):
                    lst.append(entry)
                    lst.sort(key=lambda x: x["date"])
                    del lst[:-MAX_PER_SUBJECT]
                    added += 1
            else:
                if not any(x["url"] == link for x in unmapped):
                    unmapped.append({"chat": chat.get("id"), "title": chat.get("title", ""),
                                     **entry})
                    del unmapped[:-MAX_UNMAPPED]
                    added += 1
        if len(updates) < 100:
            break

    write_if_changed(OUT, {"offset": offset, "subjects": subjects, "unmapped": unmapped})
    print(f"telegram: {added} new post(s), offset {offset}")


if __name__ == "__main__":
    main()
