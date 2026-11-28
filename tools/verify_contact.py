import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
old = ["grandkush", "booking@zawelo.com", "201141276822", "1095065630", "01007175214", "@grandkushhub", "61595691232687",
       "مبنى 1", "بشر الخطاب", "Old+Pyramids+Gardens+Giza", "Grand%20Egyptian%20Museum%20Giza", "حدائق الأهرام القديمة"]
new = ["01066094050", "+201066094050", "201066094050", "3mcodesoftwaresolutions@gmail.com", "MrMustafaHussin",
       "محمد سالم", "الطالبية", "29.9976872", "31.1767328", "12553"]

files = ["lib/home-markup.js", "public/contact.js", "public/site.js", "app/layout.js", "config/contact.json"]
for folder in ["lib/pages"]:
    for dirpath, _, names in os.walk(os.path.join(ROOT, folder)):
        for name in names:
            if name.endswith(".js"):
                files.append(os.path.relpath(os.path.join(dirpath, name), ROOT))

problems = 0
for rel in files:
    text = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    leftovers = [(x, text.lower().count(x.lower())) for x in old if x.lower() in text.lower()]
    if leftovers:
        problems += 1
        print(f"OLD in {rel}: {leftovers}")

print(f"checked {len(files)} generated files; files with old data: {problems}")
if problems:
    raise SystemExit(1)
print("contact verification: OK")
