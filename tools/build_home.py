"""Clean the captured homepage into a React-ready markup module and local CSS."""
import json
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "reference", "home.html")
STYLES = os.path.join(ROOT, "app", "styles")
LIB = os.path.join(ROOT, "lib")

os.makedirs(STYLES, exist_ok=True)
os.makedirs(LIB, exist_ok=True)

html = open(SRC, encoding="utf-8").read()
body = re.search(r"<body[^>]*>([\s\S]*?)<\/body>", html).group(1)
body = re.sub(r"<script\b[^>]*>[\s\S]*?<\/script>", "", body, flags=re.I)
body = re.sub(r"<next-route-announcer[\s\S]*?<\/next-route-announcer>", "", body, flags=re.I)
body = re.sub(r"<!--[\s\S]*?-->", "", body)

replacements = [
    ("فندق جراند كوش", "زاولو"),
    ("جراند كوش", "زاولو"),
    ("Grand Kush", "Zawelo"),
    ("KUSH HOTEL", "ZAWELO"),
    ("booking@grandkush-eg.com", "booking@zawelo.com"),
    ("روح نوبية، وإطلالة على الأهرامات، وعلى بعد خطوات من المتحف المصري الكبير.",
     "زاولو — احجز مكانك بسهولة."),
]
for old, new in replacements:
    body = body.replace(old, new)

# The inline SVG logo uses two <text> nodes; keep the Nubian visual but rename it.
body = re.sub(r"(<text[^>]*>)كوش(</text>)", r"\1زاولو\2", body)

markup_module = (
    "// Generated from reference/home.html by tools/build_home.py. Do not edit by hand.\n"
    "export const homeMarkup = "
    + json.dumps(body, ensure_ascii=False)
    + ";\n"
)
open(os.path.join(LIB, "home-markup.js"), "w", encoding="utf-8").write(markup_module)

for name in sorted(os.listdir(os.path.join(ROOT, "public", "css"))):
    text = open(os.path.join(ROOT, "public", "css", name), encoding="utf-8").read()
    text = text.replace("/_next/static/media/", "/fonts/")
    open(os.path.join(STYLES, name), "w", encoding="utf-8").write(text)

print("markup chars:", len(body))
print("styles:", sorted(os.listdir(STYLES)))
print("preview:", body[:400].replace("\n", " "))
