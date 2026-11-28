import os

from site_content import LOCALES, TAGLINES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
old = [
    "grandkush", "Grand Kush", "KUSH HOTEL", "جراند كوش", "booking@grandkush-eg.com",
    "201141276822", "1095065630", "01007175214", "@grandkushhub", "61595691232687",
    "مبنى 1", "بشر الخطاب", "حدائق الأهرام القديمة", "Old Pyramids Gardens",
    "Bishr Al-Khattab", "Immeuble 1", "Gebäude 1", "Edificio 1", "Здание 1",
    "Old+Pyramids+Gardens+Giza", "Grand%20Egyptian%20Museum%20Giza",
    "Nubian soul. Pyramid views. Steps from the Grand Egyptian Museum.",
    "L&#x27;âme nubienne. Vue sur les Pyramides.",
    "Nubische Seele. Blick auf die Pyramiden.",
    "Alma nubia. Vistas a las Pirámides.",
    "Anima nubiana. Vista sulle Piramidi.",
    "Нубийская душа. Вид на пирамиды.",
    "努比亚灵魂，金字塔景观",
]
new = [
    "01066094050", "+201066094050", "201066094050",
    "3mcodesoftwaresolutions@gmail.com", "MrMustafaHussin",
    "محمد سالم", "الطالبية", "29.9976872", "31.1767328", "12553",
]

files = [
    "lib/home-markup.js", "lib/content.js", "public/contact.js", "public/site.js",
    "app/[lang]/layout.js", "app/[lang]/[[...slug]]/page.js", "proxy.js",
    "config/contact.json",
]
for folder in ["lib/pages", "lib/locales"]:
    for dirpath, _, names in os.walk(os.path.join(ROOT, folder)):
        for name in names:
            if name.endswith(".js"):
                files.append(os.path.relpath(os.path.join(dirpath, name), ROOT))

problems = 0
for rel in files:
    path = os.path.join(ROOT, rel)
    if not os.path.exists(path):
        print(f"MISSING {rel}")
        problems += 1
        continue
    text = open(path, encoding="utf-8").read()
    leftovers = [(x, text.lower().count(x.lower())) for x in old if x.lower() in text.lower()]
    if leftovers:
        problems += 1
        print(f"OLD in {rel}: {leftovers}")
    missing = [x for x in new if x not in text and rel == "config/contact.json"]
    if missing:
        problems += 1
        print(f"MISSING CONTACT in {rel}: {missing}")

for lang in LOCALES:
    rel = f"lib/locales/{lang}.js"
    text = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    if TAGLINES[lang] not in text:
        problems += 1
        print(f"MISSING TAGLINE in {rel}: {TAGLINES[lang]}")

print(f"checked {len(files)} generated files across {len(LOCALES)} locales; problems: {problems}")
if problems:
    raise SystemExit(1)
print("contact verification: OK")
