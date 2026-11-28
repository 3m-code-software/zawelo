"""Fetch the 24 reference detail pages and generate their Next.js routes."""
import html as html_lib
import json
import os
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from site_content import ROOT, clean_body, load_contact, replacement_list

BASE = "https://grandkush-eg.com"
SECTIONS = {
    "rooms": ["tutankhamun", "hatshepsut", "khufu", "nefertari", "kandaka", "kashta",
              "nefertiti", "taharqa", "alara", "family-a", "family-b", "family-suite"],
    "trips": ["giza-pyramids", "grand-egyptian-museum", "sunset-camel-ride",
              "saqqara-memphis-dahshur", "nile-dinner-cruise", "sound-and-light-show",
              "old-cairo-khan-el-khalili", "airport-transfer", "port-said-day-trip",
              "alexandria-day-trip", "fayoum-full-day-experience"],
    "programs": ["discover-egypt-3-days"],
}
REF = os.path.join(ROOT, "reference", "pages")
LIB = os.path.join(ROOT, "lib", "pages")
APP = os.path.join(ROOT, "app", "ar")
PUBLIC = os.path.join(ROOT, "public")
ALLOWED = re.compile(r"^/(uploads|videos|brand|fonts|favicon|icons)/")
ATTR_RE = re.compile(r'(?:src|poster|href|srcSet)="([^"]+)"')

contact = load_contact()
rules = replacement_list(contact)


def apply_rules(text):
    for old, new in rules:
        text = text.replace(old, new)
    return text


def fetch(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Mozilla/5.0 ZaweloBuilder/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()


def page_paths(html):
    paths = set()
    for value in ATTR_RE.findall(html):
        for piece in value.split(","):
            url = piece.strip().split(" ")[0]
            if url.startswith(BASE):
                url = url[len(BASE):]
            if not url.startswith("/"):
                continue
            path = url.split("?")[0]
            if ALLOWED.match(path):
                paths.add(path)
    return paths


def build(section, slug):
    path = f"/ar/{section}/{slug}"
    html = fetch(path).decode("utf-8", "replace")

    ref_dir = os.path.join(REF, section)
    os.makedirs(ref_dir, exist_ok=True)
    open(os.path.join(ref_dir, slug + ".html"), "w", encoding="utf-8").write(html)

    raw_title = (re.search(r"<title>([^<]*)</title>", html) or [None, "زاولو"])[1]
    title = apply_rules(html_lib.unescape(raw_title)).strip()
    raw_desc = re.search(r'<meta[^>]+name="description"[^>]+content="([^"]*)"', html)
    desc = apply_rules(html_lib.unescape(raw_desc.group(1))) if raw_desc else "زاولو — احجز مكانك بسهولة."

    body = clean_body(html, contact)
    lib_dir = os.path.join(LIB, section)
    os.makedirs(lib_dir, exist_ok=True)
    module = (
        f"// Generated from reference/pages/{section}/{slug}.html by tools/build_details.py.\n"
        "export const pageMarkup = " + json.dumps(body, ensure_ascii=False) + ";\n"
    )
    open(os.path.join(lib_dir, slug + ".js"), "w", encoding="utf-8").write(module)

    page_dir = os.path.join(APP, section, slug)
    os.makedirs(page_dir, exist_ok=True)
    page = (
        f'import {{ pageMarkup }} from "../../../../lib/pages/{section}/{slug}";\n\n'
        "export const metadata = {\n"
        f"  title: {json.dumps(title, ensure_ascii=False)},\n"
        f"  description: {json.dumps(desc, ensure_ascii=False)},\n"
        "};\n\n"
        "export default function Page() {\n"
        '  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;\n'
        "}\n"
    )
    open(os.path.join(page_dir, "page.js"), "w", encoding="utf-8").write(page)
    print(f"{section}/{slug:28} markup={len(body):6} title={title[:60]!r}")
    return page_paths(html)


items = [(s, slug) for s, slugs in SECTIONS.items() for slug in slugs]
all_assets = set()
with ThreadPoolExecutor(max_workers=6) as pool:
    for paths in pool.map(lambda item: build(*item), items):
        all_assets |= paths


def save_asset(path):
    target = os.path.join(PUBLIC, path.lstrip("/"))
    if os.path.exists(target):
        return False, None
    try:
        data = fetch(path)
    except Exception as exc:
        return False, (path, str(exc))
    os.makedirs(os.path.dirname(target), exist_ok=True)
    open(target, "wb").write(data)
    return True, None


saved = 0
errors = []
with ThreadPoolExecutor(max_workers=8) as pool:
    for ok, err in pool.map(save_asset, sorted(all_assets)):
        saved += int(ok)
        if err:
            errors.append(err)

print("pages:", len(items), "new assets:", saved, "total assets:", len(all_assets))
for err in errors[:20]:
    print("SKIP", err)
