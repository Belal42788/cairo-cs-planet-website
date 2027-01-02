#!/usr/bin/env python3
"""Auto-sync Drive subject folders -> site, no API key/secret.

Reads assets/data/material.js for each subject's public Drive folder,
walks it through Drive's embedded folder view (works for anyone-with-link
folders, which is how the organised Drive is shared), and writes
drive-live.json:
  {"subjects": {"<code>": [{"name","url","path"}, ...]}}
"path" is the sub-folder trail inside the subject folder (محاضرات/…),
so organising Drive organises the site. Files only, folders are walked
(depth <= 3, visited-set against shortcut loops).

Run hourly by .github/workflows/sync-auto.yml; the file is rewritten
only when content changes (no change = no commit = no Pages build).

Safety guards: a subject whose folder fails keeps its previous entry;
if more than half the subjects fail, abort and touch nothing, so a
Drive outage/block can never empty the site.
"""
import concurrent.futures
import html
import json
import os
import pathlib
import re
import sys
import tempfile
import urllib.request

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "drive-live.json"
MATERIAL_JS = HERE / "assets" / "data" / "material.js"
MAX_DEPTH = 3
MAX_FILES_PER_SUBJECT = 400
WORKERS = 6
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"

ENTRY_RE = re.compile(
    r'<a href="(?P<url>https://drive\.google\.com/[^"]+)"[^>]*>.*?'
    r'<div class="flip-entry-title">(?P<title>.*?)</div>',
    re.S,
)
FOLDER_ID_RE = re.compile(r"/drive/folders/([A-Za-z0-9_-]+)")


def fetch_folder(folder_id):
    url = f"https://drive.google.com/embeddedfolderview?id={folder_id}#list"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as resp:
        page = resp.read().decode("utf-8", "replace")
    entries = []
    for m in ENTRY_RE.finditer(page):
        title = html.unescape(re.sub(r"<[^>]+>", "", m.group("title"))).strip()
        entries.append((title, html.unescape(m.group("url"))))
    return entries


def walk(folder_id, trail, depth, visited, out):
    if depth > MAX_DEPTH or folder_id in visited or len(out) >= MAX_FILES_PER_SUBJECT:
        return
    visited.add(folder_id)
    try:
        entries = fetch_folder(folder_id)
    except Exception as exc:
        if depth == 0:
            raise
        # one dead/private sub-folder must not lose the whole subject
        print(f"warn: sub-folder {folder_id} ({' / '.join(trail)}) failed: {exc}")
        return
    for title, url in entries:
        fm = FOLDER_ID_RE.search(url)
        if fm:
            walk(fm.group(1), trail + [title], depth + 1, visited, out)
        elif title:
            out.append({"name": title, "url": url, "path": " / ".join(trail)})
            if len(out) >= MAX_FILES_PER_SUBJECT:
                return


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


def subjects():
    raw = MATERIAL_JS.read_text(encoding="utf-8")
    material = json.loads(raw.split("=", 1)[1].strip().rstrip(";"))
    out = []
    for s in material:
        folder = s.get("drive_subject_folder") or ""
        m = FOLDER_ID_RE.search(folder)
        if m and s.get("code"):
            out.append((s["code"], m.group(1)))
    return out


def sync_subject(code_folder):
    code, folder_id = code_folder
    files = []
    walk(folder_id, [], 0, set(), files)
    # de-duplicate identical name+url+path, keep order
    seen, uniq = set(), []
    for f in files:
        k = (f["name"], f["url"], f["path"])
        if k not in seen:
            seen.add(k)
            uniq.append(f)
    return code, uniq


def main():
    subs = subjects()
    if len(subs) < 20:
        sys.exit(f"ABORT: only {len(subs)} subjects with Drive folders; nothing touched.")
    old = load_json(OUT, {}).get("subjects", {})
    result, failed = {}, []
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futs = {pool.submit(sync_subject, s): s[0] for s in subs}
        for fut in concurrent.futures.as_completed(futs):
            code = futs[fut]
            try:
                _, files = fut.result()
                result[code] = files
            except Exception as exc:
                failed.append(code)
                print(f"warn: subject {code} failed: {exc}")
                if code in old:
                    result[code] = old[code]
    if len(failed) > len(subs) // 2:
        sys.exit(f"ABORT: {len(failed)}/{len(subs)} subjects failed; nothing touched.")
    # stable order = material order
    ordered = {code: result[code] for code, _ in subs if code in result}
    write_if_changed(OUT, {"subjects": ordered})
    total = sum(len(v) for v in ordered.values())
    print(f"subjects: {len(ordered)}, files: {total}, failed kept-old: {len(failed)}")


if __name__ == "__main__":
    main()
