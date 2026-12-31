#!/usr/bin/env python3
"""Fetch public playlists of Cairo CS Planet with yt-dlp (no API key/secret).

Reads the channel's public playlists tab, writes playlists-live.json next
to index.html in the shape the site expects:
  {"pid", "playlist", "subject", "count", "img"}

- Video counts for known playlists are preserved from the existing
  playlists-live.json; only brand-new playlists get one extra flat
  extraction to count their videos.
- Safety guard: if YouTube returns suspiciously few playlists (<50),
  abort without touching the file, so a blocked/partial response can
  never wipe the site's data.
- Local VM note: pass --no-check-certificate only where a TLS-intercepting
  proxy breaks verification; CI must not use it.
"""
import json
import os
import pathlib
import re
import sys
import tempfile

from yt_dlp import YoutubeDL

CHANNEL_PLAYLISTS = "https://www.youtube.com/@CairoscienceComputerscience/playlists"
HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "playlists-live.json"
MIN_EXPECTED = 50


def extract(url, no_check_cert):
    opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "skip_download": True,
        "nocheckcertificate": no_check_cert,
    }
    with YoutubeDL(opts) as ydl:
        return ydl.extract_info(url, download=False)


PID_RE = re.compile(r"^[A-Za-z0-9_-]{10,64}$")
THUMB_RE = re.compile(r"^https://i\.ytimg\.com/[A-Za-z0-9_./-]+$")


def clean_thumb(entry):
    thumbs = entry.get("thumbnails") or []
    url = thumbs[-1].get("url", "") if thumbs else ""
    url = url.split("?")[0]  # drop sqp/rs tracking params -> plain hqdefault
    return url if THUMB_RE.match(url) else ""


def write_atomic(path, text):
    fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(text)
        os.replace(tmp, path)
    except BaseException:
        pathlib.Path(tmp).unlink(missing_ok=True)
        raise


def main():
    no_check_cert = "--no-check-certificate" in sys.argv[1:]

    old = {}
    if OUT.exists():
        try:
            old = {x["pid"]: x for x in json.loads(OUT.read_text(encoding="utf-8"))}
        except Exception:
            old = {}

    info = extract(CHANNEL_PLAYLISTS, no_check_cert)
    entries = [e for e in (info.get("entries") or []) if e and e.get("id")]
    if len(entries) < MIN_EXPECTED:
        sys.exit(
            f"ABORT: only {len(entries)} playlists returned "
            f"(expected >= {MIN_EXPECTED}); playlists-live.json untouched."
        )

    out = []
    seen = set()
    for e in entries:
        pid = e["id"]
        if not PID_RE.match(pid) or pid in seen:
            print(f"warn: skipping suspicious/duplicate playlist id {pid!r}")
            continue
        seen.add(pid)
        title = e.get("title") or pid
        if pid in old:
            count = old[pid].get("count", 0)
        else:
            # New playlist: one extra flat extraction just to count videos.
            try:
                pl = extract(
                    f"https://www.youtube.com/playlist?list={pid}", no_check_cert
                )
                count = len([v for v in (pl.get("entries") or []) if v])
            except Exception as exc:  # keep the playlist even if count fails
                print(f"warn: count failed for new playlist {pid}: {exc}")
                count = 0
            print(f"new playlist: {pid} {title!r} ({count} videos)")
        img = clean_thumb(e)
        # Custom square playlist thumbs (/pl_c/) crop badly in 16:9 cards;
        # keep the previous video thumbnail for known playlists.
        if "/pl_c/" in img and old.get(pid, {}).get("img"):
            img = old[pid]["img"]
        out.append(
            {
                "pid": pid,
                "playlist": title,
                "subject": title,
                "count": count,
                "img": img,
            }
        )

    if len(out) < MIN_EXPECTED:
        sys.exit("ABORT: too few valid playlists after validation; file untouched.")
    write_atomic(OUT, json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(f"public playlists: {len(out)} -> {OUT}")


if __name__ == "__main__":
    main()
