"""Fetch the remaining reference pages, clean them, and generate Next.js routes."""
import json
import os
import re
import urllib.request

from site_content import ROOT, clean_body, load_contact, replacement_list

BASE = "https://grandkush-eg.com"
ROUTES = {
    "rooms": "الغرف والأجنحة — زاولو",
    "trips": "رحلات وجولات — زاولو",
    "programs": "باقاتنا في مصر — زاولو",
    "offers": "العروض — زاولو",
    "gallery": "المعرض — زاولو",
    "about": "عن زاولو",
    "contact": "تواصل معنا — زاولو",
}
REF = os.path.join(ROOT, "reference", "pages")
LIB = os.path.join(ROOT, "lib", "pages")
APP = os.path.join(ROOT, "app", "ar")
PUBLIC = os.path.join(ROOT, "public")
ALLOWED = re.compile(r"^/(uploads|videos|brand|fonts|favicon|icons)/")
ATTR_RE = re.compile(r'(?:src|poster|href|srcSet)="([^"]+)"')

os.makedirs(REF, exist_ok=True)
os.makedirs(LIB, exist_ok=True)
contact = load_contact()


def fetch(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Mozilla/5.0 ZaweloBuilder/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()


def asset_paths(html):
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


all_assets = set()
for route, title in ROUTES.items():
    html = fetch("/ar/" + route).decode("utf-8", "replace")
    open(os.path.join(REF, route + ".html"), "w", encoding="utf-8").write(html)

    body = clean_body(html, contact)
    module = (
        "// Generated from reference/pages/" + route + ".html by tools/build_pages.py.\n"
        "export const pageMarkup = " + json.dumps(body, ensure_ascii=False) + ";\n"
    )
    open(os.path.join(LIB, route + ".js"), "w", encoding="utf-8").write(module)

    page_dir = os.path.join(APP, route)
    os.makedirs(page_dir, exist_ok=True)
    page = (
        'import { pageMarkup } from "../../../lib/pages/' + route + '";\n\n'
        "export const metadata = {\n"
        '  title: "' + title + '",\n'
        '  description: "زاولو — احجز مكانك بسهولة.",\n'
        "};\n\n"
        "export default function Page() {\n"
        '  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;\n'
        "}\n"
    )
    open(os.path.join(page_dir, "page.js"), "w", encoding="utf-8").write(page)

    assets = asset_paths(html)
    all_assets |= assets
    print(route, "markup:", len(body), "assets:", len(assets))

saved = 0
for path in sorted(all_assets):
    target = os.path.join(PUBLIC, path.lstrip("/"))
    if os.path.exists(target):
        continue
    try:
        data = fetch(path)
    except Exception as exc:
        print("SKIP", path, exc)
        continue
    os.makedirs(os.path.dirname(target), exist_ok=True)
    open(target, "wb").write(data)
    saved += 1

print("pages:", len(ROUTES), "new assets:", saved, "total assets:", len(all_assets))
