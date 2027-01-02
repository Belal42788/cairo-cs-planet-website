#!/usr/bin/env python3
"""Auto-sync YouTube -> site, no API key/secret (yt-dlp, public data only).

Writes, next to index.html:
  youtube-live.json    {"playlists": [{"pid","title","count","img",
                                        "videos": [[video_id, title], ...]}]}
  playlists-live.json  legacy shape the site already merges
                       [{"pid","playlist","subject","count","img"}]

Run hourly by .github/workflows/sync-auto.yml. Files are rewritten only
when their content actually changes, so an unchanged hour produces no
commit and no Cloudflare Pages build.

Safety guards (a blocked/partial YouTube response must never wipe data):
- fewer than 50 playlists, or fewer than 700 videos in total: abort,
  touch nothing;
- a playlist whose extraction fails keeps its previous entry verbatim;
- more than 15 failed playlists: abort, touch nothing;
- private/deleted placeholder entries are dropped.

--write-baseline also writes youtube-baseline.json: the playlist/video
titles as of the day the curated site data was frozen. The site compares
live titles against this baseline: an unchanged title keeps the curated
site wording (شرح بالعربي additions, د. instead of دكتور), a title Bilal
changes on YouTube differs from the baseline and is shown as-is
(normalised دكتور -> د.). Regenerate the baseline only after re-curating
site titles by hand.
"""
import concurrent.futures
import json
import os
import pathlib
import re
import sys
import tempfile

from yt_dlp import YoutubeDL

CHANNEL_PLAYLISTS = "https://www.youtube.com/@CairoscienceComputerscience/playlists"
HERE = pathlib.Path(__file__).resolve().parent
OUT_LIVE = HERE / "youtube-live.json"
OUT_LEGACY = HERE / "playlists-live.json"
OUT_BASELINE = HERE / "youtube-baseline.json"
MIN_PLAYLISTS = 50
MIN_VIDEOS = 700
MAX_FAILED = 15
WORKERS = 4

PID_RE = re.compile(r"^[A-Za-z0-9_-]{10,64}$")
VID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
THUMB_RE = re.compile(r"^https://i\.ytimg\.com/[A-Za-z0-9_./-]+$")


def extract(url, no_check_cert):
    opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "skip_download": True,
        "nocheckcertificate": no_check_cert,
        "socket_timeout": 30,
        "retries": 2,
    }
    with YoutubeDL(opts) as ydl:
        return ydl.extract_info(url, download=False)


def clean_thumb(entry):
    thumbs = entry.get("thumbnails") or []
    url = (thumbs[-1].get("url", "") if thumbs else "").split("?")[0]
    return url if THUMB_RE.match(url) else ""


def load_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def write_if_changed(path, obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == text:
        print(f"unchanged: {path.name}")
        return False
    fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(text)
        os.replace(tmp, path)
    except BaseException:
        pathlib.Path(tmp).unlink(missing_ok=True)
        raise
    print(f"updated: {path.name}")
    return True


def fetch_playlist(pid, no_check_cert):
    info = extract(f"https://www.youtube.com/playlist?list={pid}", no_check_cert)
    videos = []
    for e in info.get("entries") or []:
        if not e or not e.get("id"):
            continue
        title = (e.get("title") or "").strip()
        if title.startswith("[Private") or title.startswith("[Deleted"):
            continue
        if not VID_RE.match(e["id"]):
            continue
        videos.append([e["id"], title])
    return videos


def main():
    no_check_cert = "--no-check-certificate" in sys.argv[1:]
    write_baseline = "--write-baseline" in sys.argv[1:]

    old_live = {x["pid"]: x for x in load_json(OUT_LIVE, {}).get("playlists", [])}
    old_legacy = {x["pid"]: x for x in load_json(OUT_LEGACY, [])}

    info = extract(CHANNEL_PLAYLISTS, no_check_cert)
    entries = [e for e in (info.get("entries") or []) if e and e.get("id")]
    entries = [e for e in entries if PID_RE.match(e["id"])]
    # de-duplicate, keep channel order
    seen, uniq = set(), []
    for e in entries:
        if e["id"] not in seen:
            seen.add(e["id"])
            uniq.append(e)
    entries = uniq
    if len(entries) < MIN_PLAYLISTS:
        sys.exit(f"ABORT: only {len(entries)} playlists (expected >= {MIN_PLAYLISTS}); nothing touched.")

    results, failed = {}, []
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futs = {pool.submit(fetch_playlist, e["id"], no_check_cert): e["id"] for e in entries}
        for fut in concurrent.futures.as_completed(futs):
            pid = futs[fut]
            try:
                results[pid] = fut.result()
            except Exception as exc:
                failed.append(pid)
                print(f"warn: playlist {pid} failed: {exc}")
    if len(failed) > MAX_FAILED:
        sys.exit(f"ABORT: {len(failed)} playlists failed (max {MAX_FAILED}); nothing touched.")

    playlists, legacy = [], []
    for e in entries:
        pid, title = e["id"], (e.get("title") or e["id"]).strip()
        if pid in results:
            videos = results[pid]
        elif pid in old_live:
            videos = old_live[pid].get("videos", [])
            title = old_live[pid].get("title", title)
        else:
            videos = []
        img = clean_thumb(e)
        # Custom square playlist thumbs (/pl_c/) crop badly in 16:9 cards;
        # keep the previous video thumbnail for known playlists.
        if ("/pl_c/" in img or not img) and old_legacy.get(pid, {}).get("img"):
            img = old_legacy[pid]["img"]
        playlists.append({"pid": pid, "title": title, "count": len(videos),
                          "img": img, "videos": videos})
        legacy.append({"pid": pid, "playlist": title, "subject": title,
                       "count": len(videos), "img": img})

    total_videos = sum(len(p["videos"]) for p in playlists)
    if total_videos < MIN_VIDEOS:
        sys.exit(f"ABORT: only {total_videos} videos (expected >= {MIN_VIDEOS}); nothing touched.")

    write_if_changed(OUT_LIVE, {"playlists": playlists})
    write_if_changed(OUT_LEGACY, legacy)
    if write_baseline:
        baseline = {
            "playlists": {p["pid"]: p["title"] for p in playlists},
            "videos": {v[0]: v[1] for p in playlists for v in p["videos"]},
        }
        write_if_changed(OUT_BASELINE, baseline)
    print(f"playlists: {len(playlists)}, videos: {total_videos}, failed kept-old: {len(failed)}")


if __name__ == "__main__":
    main()
