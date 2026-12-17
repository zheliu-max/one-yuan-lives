import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
b = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\report_assets_v97_coverage.txt").read_bytes()
j = json.loads(b.decode("utf-16"))
seen_sigs = {}
for oid, o in j["options"].items():
    event = o["event"].split(":",1)[1]
    key = event.split("|",1)[0]
    sig = (key, o.get("label"), o.get("sub"))
    seen_sigs.setdefault(sig, {"selected": False, "count": 0, "ids": []})
    if o.get("selected", 0) > 0:
        seen_sigs[sig]["selected"] = True
    seen_sigs[sig]["count"] += o.get("selected", 0)
    seen_sigs[sig]["ids"].append(oid)
print("unique option signatures", len(seen_sigs))
print("unselected signatures", sum(1 for v in seen_sigs.values() if not v["selected"]))
for sig, v in seen_sigs.items():
    if not v["selected"]:
        print(sig, v["ids"][:3])
