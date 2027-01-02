#!/usr/bin/env python3
"""Regenerate sitemap.xml from the site's own data (playlists + videos + doctors).
Run after playlists-live.json / videos-data.js change:
    python3 generate_sitemap.py
"""
import json
import re
from urllib.parse import quote
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).parent
BASE = "https://cairo-cs-planet.pages.dev"

urls = ["/", "/playlists", "/doctors", "/videos", "/material", "/contact"]

app01 = (ROOT / "assets" / "app-01.js").read_text(encoding="utf-8")
m = re.search(r"const DATA=(\[.*?\]);\n", app01, re.S)
for d in json.loads(m.group(1)):
    if d.get("pid"):
        urls.append("/playlist/" + d["pid"])

# doctor pages: every DOCMAP key = doctors named in DATA + CONTACTS keys
doctor_keys = []
for d in json.loads(m.group(1)):
    for n in d.get("doctors") or []:
        k = re.sub(r"^د\.\s*", "", n).replace(" وآخرين", "").strip()
        if k and k != "عملي":
            doctor_keys.append(k)
cm = re.search(r"const CONTACTS=(\{.*?\});\n", app01, re.S)
doctor_keys += list(json.loads(cm.group(1)).keys())
for k in doctor_keys:
    urls.append("/doctor/" + quote(k))

videos = (ROOT / "videos-data.js").read_text(encoding="utf-8")
m = re.search(r"window\.VIDEOS=(\[.*?\]);\s*window\.VIDEO_DESC=", videos, re.S)
for v in json.loads(m.group(1)):
    urls.append("/video/" + v["v"])

seen, out = set(), []
for u in urls:
    if u not in seen:
        seen.add(u)
        out.append(u)

lines = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for u in out:
    lines.append(f"  <url><loc>{escape(BASE + u)}</loc></url>")
lines.append("</urlset>")
(ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"sitemap.xml: {len(out)} urls")
