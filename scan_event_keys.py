import re, json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
t = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\oyl\app.js").read_text(encoding="utf-8")
keys = {}
for m in re.finditer(r"key:\s*'([^']+)'\s*,\s*tag:\s*'", t):
    line = t.count("\n", 0, m.start()) + 1
    keys.setdefault(m.group(1), []).append(line)
# dynamic keys
print("event key literals", len(keys))
for k, lines in sorted(keys.items()):
    print(k, lines[:6])
# coverage
b = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\report_assets_v97_coverage.txt").read_bytes()
j = json.loads(b.decode("utf-16"))
seen = set(v.get("key") for v in j["events"].values())
print("coverage unique", len(seen))
print("literal keys not seen", sorted(set(keys) - seen))
