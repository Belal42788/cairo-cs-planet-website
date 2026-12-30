#!/usr/bin/env python3
"""Replace embedded 640x360 cover thumbnails with the full-quality 1280x720
originals (copied byte-for-byte, no recompression) and doctor photos with
the highest-resolution source crops available. Idempotent; run before publish.
Does not publish anything."""
import json, os, re, shutil
from PIL import Image

ROOT = os.path.expanduser('~/workspace/cairo-cs-planet')
DEPLOY = os.path.join(ROOT, 'website-deploy')
INDEX = os.path.join(DEPLOY, 'index.html')

COVER_SOURCES = [os.path.join(ROOT, 'playlist-covers-v8'),
                 os.path.join(ROOT, 'playlist-covers-extra')]

DOCTORS = {  # name -> (source path, output slug)
    'بلال عبدالناصر': ('~/workspace/user/files/1000658482_6_sgaw.png', 'bilal'),
    'سامح باشا': ('website-plan/doctor-photos-review/01-sameh-basha-cropped.png', 'sameh-basha'),
    'ناصر العزب': ('website-plan/doctor-photos-review/03-nasser-elazab.jpg', 'nasser-elazab'),
    'يسري حسن': ('website-plan/doctor-photos-review/04-youssri-hassan.png', 'youssri-hassan'),
    'حسام حسن': ('website-plan/doctor-photos-review/05-hossam-hassan.png', 'hossam-hassan'),
    'اسلام بدر': ('website-plan/doctor-photos-review/group-search-a/eslam-badr.jpg', 'eslam-badr'),
    'مصطفى عشري': ('website-plan/doctor-photos-review/group-search-c/mustafa-ashry.jpg', 'mustafa-ashry'),
    'محمد الديب': ('website-plan/doctor-photos-review/deep-a/mohamed-saada-el-deeb.jpg', 'mohamed-el-deeb'),
    'يوسف محمد': ('website-plan/doctor-photos-review/deep-a/youssef-mohamed-ahmed.jpg', 'youssef-mohamed'),
    'حامد عبدالرحيم': ('website-plan/doctor-photos-review/deep-a/hamed-abdelrahim-eid.jpg', 'hamed-abdelrahim'),
    'محمد الحلبي': ('website-plan/doctor-photos-review/deep-a/mohamed-hesham-el-halaby.jpg', 'mohamed-el-halaby'),
    'هاني الحسيني': ('website-plan/doctor-photos-review/deep-b/hany-el-husseiny.jpg', 'hany-el-husseiny'),
    'وليد عبدالله': ('website-plan/doctor-photos-review/deep-c/walid-abdallah.jpg', 'walid-abdallah'),
}
WOMAN = ('website-plan/doctor-photos-review/00-woman-faceless-character.jpg', 'woman')
PLACEHOLDER = ('website-plan/doctor-photos-review/media-generation-square-portrait-avatar-matchin-0-7a715f55-6567-4f59-8bf0-2ed470e0dc21.webp', 'placeholder')

def square_crop(im, max_side=800):
    im = im.convert('RGB')
    w, h = im.size
    side = min(w, h)
    x = (w - side) // 2
    y = 0 if h > w else (h - side) // 2  # keep heads in portrait sources
    im = im.crop((x, y, x + side, y + side))
    if side > max_side:
        im = im.resize((max_side, max_side), Image.LANCZOS)
    return im

def main():
    html = open(INDEX, encoding='utf-8').read()
    start = html.index('const DATA=') + len('const DATA=')
    data, end = json.JSONDecoder().raw_decode(html[start:])

    covers_dir = os.path.join(DEPLOY, 'covers')
    os.makedirs(covers_dir, exist_ok=True)
    missing = []
    for d in data:
        src = next((os.path.join(s, d['file']) for s in COVER_SOURCES
                    if os.path.exists(os.path.join(s, d['file']))), None)
        if not src:
            missing.append(d['file']); continue
        dst = os.path.join(covers_dir, d['file'])
        if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(src):
            shutil.copyfile(src, dst)  # original bytes, full quality
        d['img'] = 'covers/' + d['file']
    if missing:
        raise SystemExit(f'missing cover originals: {missing}')
    html = html[:start] + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + html[start+end:]

    doctors_dir = os.path.join(DEPLOY, 'doctors')
    os.makedirs(doctors_dir, exist_ok=True)
    def emit(rel, slug):
        src = os.path.expanduser(rel) if rel.startswith('~') else os.path.join(ROOT, rel)
        out = os.path.join(doctors_dir, slug + '.webp')
        square_crop(Image.open(src)).save(out, 'WEBP', quality=95, method=6)
        return f'doctors/{slug}.webp'
    for name, (rel, slug) in DOCTORS.items():
        path = emit(rel, slug)
        html = re.sub(r'("' + re.escape(name) + r'":\s*")data:image/webp;base64,[^"]+(")',
                      r'\g<1>' + path + r'\g<2>', html)
        html = html.replace(f'"{name}": "doctors/', f'"{name}": "doctors/')  # idempotent no-op
    for var, (rel, slug) in [('WOMAN_PHOTO', WOMAN), ('DOCTOR_PLACEHOLDER', PLACEHOLDER)]:
        path = emit(rel, slug)
        html = re.sub(r'(const ' + var + r'=")data:image/webp;base64,[^"]+(")',
                      r'\g<1>' + path + r'\g<2>', html)
    html = html.replace('width="640" height="360"', 'width="1280" height="720"')
    open(INDEX, 'w', encoding='utf-8').write(html)
    print(f'covers: {len(data)} full-quality originals in covers/')
    print(f'doctors: {len(DOCTORS)+2} photos in doctors/')
    print(f'index.html: {os.path.getsize(INDEX)/1024:.0f} KB')

if __name__ == '__main__':
    main()
