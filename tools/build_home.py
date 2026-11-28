"""Clean the captured homepage into a React-ready markup module and local CSS."""
import json
import os

from site_content import ROOT, clean_body, load_contact

SRC = os.path.join(ROOT, "reference", "home.html")
STYLES = os.path.join(ROOT, "app", "styles")
LIB = os.path.join(ROOT, "lib")
PUBLIC = os.path.join(ROOT, "public")

os.makedirs(STYLES, exist_ok=True)
os.makedirs(LIB, exist_ok=True)

contact = load_contact()
html = open(SRC, encoding="utf-8").read()
body = clean_body(html, contact)

markup_module = (
    "// Generated from reference/home.html by tools/build_home.py. Do not edit by hand.\n"
    "export const homeMarkup = "
    + json.dumps(body, ensure_ascii=False)
    + ";\n"
)
open(os.path.join(LIB, "home-markup.js"), "w", encoding="utf-8").write(markup_module)

# Contact values for the static browser script (public/site.js).
contact_js = (
    "// Generated from config/contact.json by tools/build_home.py. Do not edit by hand.\n"
    "window.ZAWELO_CONTACT = " + json.dumps(contact, ensure_ascii=False) + ";\n"
)
open(os.path.join(PUBLIC, "contact.js"), "w", encoding="utf-8").write(contact_js)

for name in sorted(os.listdir(os.path.join(PUBLIC, "css"))):
    text = open(os.path.join(PUBLIC, "css", name), encoding="utf-8").read()
    text = text.replace("/_next/static/media/", "/fonts/")
    open(os.path.join(STYLES, name), "w", encoding="utf-8").write(text)

print("markup chars:", len(body))
print("contact:", contact["phoneDisplay"], "|", contact["email"])
print("address:", contact["addressDisplay"])
print("styles:", sorted(os.listdir(STYLES)))
