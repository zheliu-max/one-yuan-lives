import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
def load(name):
    b = (root / name).read_bytes()
    return json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8"))
a = load("report_assets_v97_coverage.txt")
b = load("report_assets_v97_coverage_more.txt")
ka = set(v.get("key") for v in a["events"].values())
kb = set(v.get("key") for v in b["events"].values())
print("new event variants", len(b["events"]), "new keys", sorted(kb - ka))
print("new options", len(b["options"]))
sel = [v for v in b["options"].values() if v.get("selected", 0) > 0]
print("new options selected", len(sel))
# all options selected in more
print("selected keys:", sorted(set(v.get("event") for v in sel))[:50])
# union events/options
print("union event variants", len(set(a["events"]) | set(b["events"])))
print("union option instances", len(set(a["options"]) | set(b["options"])))
# Missing literal keys from more
print("keys in more", sorted(kb))
