"""Fetch all localized reference pages and generate the locale content modules."""
import html as html_lib
import json
import os
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from page_copy import apply_body, description_for, title_for
from site_content import (ADDRESSES, BOOKING_LABELS, CAL_LABELS, DIRS,
                          HEADINGS, LOCALES, LOC_INFO_MIN, NIGHT_LABELS, ROOT,
                          TAGLINES, TRIP_TIMELINE_MIN, WA_MESSAGES, clean_body,
                          load_contact, replacement_list)

BASE = "https://grandkush-eg.com"
ROUTES = [
    "", "rooms", "trips", "programs", "offers", "gallery", "about", "contact",
    "booking", "account/login", "my-booking", "faq", "privacy", "terms",
    "cancellation-policy",
]
DETAILS = {
    "rooms": ["tutankhamun", "hatshepsut", "khufu", "nefertari", "kandaka", "kashta",
              "nefertiti", "taharqa", "alara", "family-a", "family-b", "family-suite"],
    "trips": ["giza-pyramids", "grand-egyptian-museum", "sunset-camel-ride",
              "saqqara-memphis-dahshur", "nile-dinner-cruise", "sound-and-light-show",
              "old-cairo-khan-el-khalili", "airport-transfer", "port-said-day-trip",
              "alexandria-day-trip", "fayoum-full-day-experience"],
    "programs": ["discover-egypt-3-days"],
}
KEYS = list(ROUTES) + [f"{s}/{slug}" for s, slugs in DETAILS.items() for slug in slugs]
REF = os.path.join(ROOT, "reference", "locales")
LIB = os.path.join(ROOT, "lib", "locales")
PUBLIC = os.path.join(ROOT, "public")
ALLOWED = re.compile(r"^/(uploads|videos|brand|fonts|favicon|icons)/")
ATTR_RE = re.compile(r'(?:src|poster|href|srcSet)="([^"]+)"')

contact = load_contact()
rules = replacement_list(contact)


def apply_rules(text):
    for old, new in rules:
        text = text.replace(old, new)
    return text


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 ZaweloBuilder/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()


def build_countries():
    """Read the reference's libphonenumber metadata for the login dial-code picker."""
    login = fetch(BASE + "/en/account/login").decode("utf-8", "replace")
    chunks = re.findall(r'<script[^>]+src="([^"]+)"', login)
    for src in chunks:
        url = src if src.startswith("http") else BASE + src
        text = fetch(url).decode("utf-8", "replace")
        block = re.search(r"country_calling_codes:\{([^}]*)\}", text)
        if not block:
            continue
        countries = []
        for dial, members in re.findall(r"(\d+):\[([^\]]+)\]", block.group(1)):
            for code in re.findall(r'"([A-Z]{2})"', members):
                countries.append({"c": code, "d": dial})
        countries.sort(key=lambda item: item["c"])
        if countries:
            return countries
    raise RuntimeError("country calling codes not found in reference chunks")


def source_for(locale, key):
    if locale == "ar":
        if key == "":
            return os.path.join(ROOT, "reference", "home.html")
        parts = key.split("/")
        if len(parts) == 1:
            return os.path.join(ROOT, "reference", "pages", key + ".html")
        return os.path.join(ROOT, "reference", "pages", parts[0], parts[1] + ".html")
    return os.path.join(REF, locale, (key or "home") + ".html")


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


def build_locale(locale):
    out_dir = os.path.join(REF, locale)
    os.makedirs(out_dir, exist_ok=True)
    pages = {}
    assets = set()

    for key in KEYS:
        if locale == "ar":
            source = source_for(locale, key)
            if not os.path.exists(source):
                html = fetch(BASE + "/ar" + ("/" + key if key else "")).decode("utf-8", "replace")
                os.makedirs(os.path.dirname(source), exist_ok=True)
                with open(source, "w", encoding="utf-8") as f:
                    f.write(html)
            else:
                html = open(source, encoding="utf-8").read()
        else:
            path = f"/{locale}" + ("/" + key if key else "")
            html = fetch(BASE + path).decode("utf-8", "replace")
            target = os.path.join(out_dir, (key or "home") + ".html")
            os.makedirs(os.path.dirname(target), exist_ok=True)
            open(target, "w", encoding="utf-8").write(html)

        tagline = TAGLINES[locale]
        brand = "زاولو" if locale == "ar" else "Zawelo"
        raw_title = (re.search(r"<title>([^<]*)</title>", html) or [None, tagline])[1]
        raw_desc = re.search(r'<meta[^>]+name="description"[^>]+content="([^"]*)"', html)
        title = apply_rules(html_lib.unescape(raw_title)).strip()
        if brand not in title:
            title += f" — {brand}"
        description = apply_rules(html_lib.unescape(raw_desc.group(1))) if raw_desc else tagline
        if key == "":
            title = description = tagline
        else:
            title = title_for(locale, key, title)
            description = description_for(locale, key, description)
        pages[key] = {
            "markup": apply_body(clean_body(html, contact, locale), locale, key),
            "title": title,
            "description": description,
        }
        assets |= asset_paths(html)

    module = (
        "// Generated from reference/locales/ by tools/build_locales.py. Do not edit by hand.\n"
        "export default " + json.dumps(pages, ensure_ascii=False) + ";\n"
    )
    os.makedirs(LIB, exist_ok=True)
    open(os.path.join(LIB, locale + ".js"), "w", encoding="utf-8").write(module)
    print(f"{locale}: {len(pages)} pages, {len(assets)} assets, dir={DIRS[locale]}")
    return assets


all_assets = set()
with ThreadPoolExecutor(max_workers=4) as pool:
    for assets in pool.map(build_locale, LOCALES):
        all_assets |= assets


def save_asset(path):
    target = os.path.join(PUBLIC, path.lstrip("/"))
    if os.path.exists(target):
        return False, None
    try:
        data = fetch(BASE + path)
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

print("locales:", len(LOCALES), "pages/locale:", len(KEYS), "new assets:", saved, "total assets:", len(all_assets))
for err in errors[:20]:
    print("SKIP", err)

# Generate the routing/metadata module so it never drifts from the generators.
content_lines = [
    "// Generated by tools/build_locales.py. Do not edit by hand.",
]
for locale in LOCALES:
    content_lines.append(f'import {locale} from "./locales/{locale}.js";')
content_lines.extend([
    "",
    "export const LOCALES = " + json.dumps(LOCALES, ensure_ascii=False) + ";",
    "export const DIRS = " + json.dumps(DIRS, ensure_ascii=False) + ";",
    "export const TAGLINES = " + json.dumps(TAGLINES, ensure_ascii=False) + ";",
    "export const ADDRESSES = " + json.dumps(
        {locale: ADDRESSES[locale][1] for locale in LOCALES if locale in ADDRESSES},
        ensure_ascii=False,
    ) + ";",
    "export const SLUGS = " + json.dumps(KEYS, ensure_ascii=False) + ";",
    "const PAGES = { " + ", ".join(LOCALES) + " };",
    "",
    "export function isLocale(lang) {",
    "  return Object.prototype.hasOwnProperty.call(PAGES, lang);",
    "}",
    "",
    "export function getPageData(lang, key) {",
    "  return PAGES[lang]?.[key] ?? null;",
    "}",
])
with open(os.path.join(ROOT, "lib", "content.js"), "w", encoding="utf-8") as f:
    f.write("\n".join(content_lines) + "\n")
print("content module: lib/content.js")

# Browser contact data and the reference CSS belong to every locale.
contact_js = (
    "// Generated from config/contact.json by tools/build_locales.py. Do not edit by hand.\n"
    "window.ZAWELO_CONTACT = " + json.dumps(contact, ensure_ascii=False) + ";\n"
)
with open(os.path.join(PUBLIC, "contact.js"), "w", encoding="utf-8") as f:
    f.write(contact_js)

styles_dir = os.path.join(ROOT, "app", "styles")
os.makedirs(styles_dir, exist_ok=True)
for name in sorted(os.listdir(os.path.join(PUBLIC, "css"))):
    text = open(os.path.join(PUBLIC, "css", name), encoding="utf-8").read()
    text = text.replace("/_next/static/media/", "/fonts/")
    with open(os.path.join(styles_dir, name), "w", encoding="utf-8") as f:
        f.write(text)
# The required Zawelo tagline and address are shorter than the reference copy;
# reserve their original slots so footer and location geometry stay identical.
css_lines = [
    "/* Generated by tools/build_locales.py. Do not edit by hand. */",
    ".ftr-brand > p{min-height:2lh}",
]
for locale, pages in LOC_INFO_MIN.items():
    for page, height in pages.items():
        scope = ".zw-home" if page == "home" else '.zw-page[data-page="' + page + '"]'
        css_lines.append(f'html[lang="{locale}"] {scope} .loc-info{{min-height:{height}px}}')
for locale, height in TRIP_TIMELINE_MIN.items():
    css_lines.append(
        f'html[lang="{locale}"] .zw-page[data-page^="trips/"] '
        f'.timeline li:first-child p{{min-height:{height}px}}'
    )
with open(os.path.join(styles_dir, "zz-zawelo.css"), "w", encoding="utf-8") as f:
    f.write("\n".join(css_lines) + "\n")
print("contact.js and styles refreshed")

# Client-only bits the reference renders after hydration: booking summary nights
# and the country dial-code picker. Localized names come from Intl.DisplayNames.
dynamic = {
    "countries": build_countries(),
    "nights": NIGHT_LABELS,
    "booking": BOOKING_LABELS,
    "calendar": CAL_LABELS,
}
dynamic_js = (
    "// Generated from the reference by tools/build_locales.py. Do not edit by hand.\n"
    "window.ZAWELO_DYNAMIC = " + json.dumps(dynamic, ensure_ascii=False) + ";\n"
)
with open(os.path.join(PUBLIC, "dynamic.js"), "w", encoding="utf-8") as f:
    f.write(dynamic_js)
print("dynamic.js:", len(dynamic["countries"]), "countries")

# Booking UI catalogue and authoritative USD prices are derived from the pages
# above, so they can never drift away from the visible room/trip names.
from build_booking_data import build as build_booking_catalogue

build_booking_catalogue()
