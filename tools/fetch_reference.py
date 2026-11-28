"""Fetch the reference homepage and its static assets for the Zawelo rebuild."""
import os
import re
import urllib.request
from urllib.parse import urlparse

BASE = "https://grandkush-eg.com"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "public")
REF = os.path.join(ROOT, "reference")

os.makedirs(PUB, exist_ok=True)
os.makedirs(REF, exist_ok=True)
os.makedirs(os.path.join(PUB, "css"), exist_ok=True)
os.makedirs(os.path.join(PUB, "fonts"), exist_ok=True)


def fetch(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Mozilla/5.0 ZaweloBuilder/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def save(path, data):
    full = os.path.join(ROOT, path.lstrip("/")) if path.startswith("public/") else os.path.join(PUB, path.lstrip("/"))
    if path.startswith("reference/"):
        full = os.path.join(ROOT, path.lstrip("/"))
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "wb") as f:
        f.write(data)
    return full


html = fetch("/ar").decode("utf-8", "replace")
save("reference/home.html", html.encode("utf-8"))

css_paths = sorted(set(re.findall(r'href="(/_next/static/css/[^\"]+\.css)"', html)))
css_texts = []
for p in css_paths:
    raw = fetch(p)
    text = raw.decode("utf-8", "replace")
    name = os.path.basename(urlparse(p).path)
    css_texts.append(text)
    save("public/css/" + name, raw)

joined = "\n".join(css_texts)
font_urls = sorted(set(re.findall(r'url\((/_next/static/media/[^\)]+\.woff2)\)', joined)))
for u in font_urls:
    data = fetch(u)
    save("public/fonts/" + os.path.basename(urlparse(u).path), data)

asset_paths = {
    "/videos/hero/hero-rooftop-v4.mp4",
    "/videos/hero/hero-rooftop-v4-720.mp4",
}
for m in re.findall(r'(?:src|poster|href)="(/[^\"]+)"', html):
    if m.startswith("/_next/static/css/"):
        continue
    if m.startswith("/_next/static/") and not m.endswith(".woff2"):
        continue
    asset_paths.add(m.split("?")[0])
for m in re.findall(r'url\((/[^\)]+)\)', joined):
    if m.startswith("/_next/static/media/"):
        continue
    asset_paths.add(m.split("?")[0])

for p in sorted(asset_paths):
    if not re.match(r'^/(uploads|videos|brand|fonts|favicon|icons)/', p):
        continue
    try:
        data = fetch(p)
    except Exception as exc:
        print("SKIP", p, exc)
        continue
    save("public" + p, data)

print("html bytes:", len(html))
print("css files:", len(css_paths))
print("fonts:", len(font_urls))
print("assets:", len(asset_paths))
print("total public bytes:", sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(PUB) for f in fs))
