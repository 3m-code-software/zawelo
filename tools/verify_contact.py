import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
old = ["grandkush", "booking@zawelo.com", "201141276822", "1095065630", "01007175214", "@grandkushhub", "61595691232687"]
new = ["01066094050", "+201066094050", "201066094050", "3mcodesoftwaresolutions@gmail.com", "MrMustafaHussin"]
files = ["lib/home-markup.js", "public/contact.js", "public/site.js", "app/layout.js", "config/contact.json"]
for rel in files:
    text = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    leftovers = [(x, text.lower().count(x.lower())) for x in old if x.lower() in text.lower()]
    applied = [(x, text.count(x)) for x in new if x in text]
    print(f"\n{rel}\n  OLD: {leftovers or 'none'}\n  NEW: {applied or 'none'}")
