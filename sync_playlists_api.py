#!/usr/bin/env python3
"""Fetch public playlists of Cairo CS Planet via YouTube Data API v3.

Needs env YOUTUBE_API_KEY (public-data API key, stored as a hosting/CI
secret, never in the page). Writes playlists-live.json next to index.html.
Quota: playlists.list = 1 unit/page, ~3 pages for this channel.
"""
import json, os, pathlib, urllib.parse, urllib.request

CHANNEL_ID = "UCRxmQAHn0fiKmPWk-5xVsfg"
KEY = os.environ["YOUTUBE_API_KEY"]
out, tok = [], None
while True:
    q = {"part": "snippet,contentDetails,status", "channelId": CHANNEL_ID,
         "maxResults": 50, "key": KEY}
    if tok:
        q["pageToken"] = tok
    url = "https://www.googleapis.com/youtube/v3/playlists?" + urllib.parse.urlencode(q)
    with urllib.request.urlopen(url, timeout=30) as r:
        d = json.load(r)
    for x in d.get("items", []):
        if x.get("status", {}).get("privacyStatus") != "public":
            continue
        th = x["snippet"].get("thumbnails", {})
        img = (th.get("high") or th.get("medium") or th.get("default") or {}).get("url", "")
        out.append({"pid": x["id"], "playlist": x["snippet"]["title"],
                    "subject": x["snippet"]["title"],
                    "count": x["contentDetails"]["itemCount"], "img": img})
    tok = d.get("nextPageToken")
    if not tok:
        break
path = pathlib.Path(__file__).with_name("playlists-live.json")
path.write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"public playlists: {len(out)} -> {path}")
