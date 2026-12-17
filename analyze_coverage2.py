import json, sys, re
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
p = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\report_assets_v97_coverage.txt")
b = p.read_bytes(); j = json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8"))
keys = sorted(set(v.get("key") for v in j["events"].values() if v.get("key")))
print("unique event keys", len(keys))
print(keys)
print("options", len(j["options"]))
# selected distribution
sel = [v for v in j["options"].values() if v.get("selected", 0) == 0]
print("options never selected", len(sel))
for v in sel[:50]:
    print(v["event"], v.get("key"), v.get("label"), "seen", v.get("seen"))
# endings
cat = {}
for r in j["runSummary"]:
    cat.setdefault(r["ending"], []).append(r["run"])
print("endings", {k: len(v) for k, v in cat.items()})
