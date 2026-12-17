import json, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
p = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\report_assets_v97_coverage.txt")
b = p.read_bytes()
t = b.decode("utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8")
j = json.loads(t)
print({k: j[k] for k in ["runs", "totalMonths", "errors", "eventVariants", "optionCount", "accidentVariants"]})
print("events", len(j["events"]), "options", len(j["options"]), "acc", len(j["accidents"]))
for i, v in sorted(j["events"].items(), key=lambda kv: (kv[1].get("key") or "", kv[1].get("title") or "")):
    print(f"{i}: {v.get('key')} | {v.get('title')} | {len(v.get('options', []))} opts | seen {v.get('seen', 0)}")
print("--- accidents ---")
for i, v in j["accidents"].items():
    print(f"{i}: {v.get('key')} | {v.get('title')} | {len(v.get('options', []))}")
print("--- endings ---")
from collections import Counter
print(Counter(r.get("ending") for r in j["runSummary"]))
print("--- run summary ---")
for r in j["runSummary"][:10]:
    print(r)
