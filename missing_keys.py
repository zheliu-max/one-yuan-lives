import json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
def load(name):
    b=(root/name).read_bytes(); return json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe",b"\xfe\xff") else "utf-8"))
a=load("report_assets_v97_coverage.txt"); b=load("report_assets_v97_coverage_more.txt")
seen=set()
for j in (a,b):
    seen |= {v.get("key") for v in j["events"].values()}
t=(root/"oyl"/"app.js").read_text(encoding="utf-8")
keys=set(m.group(1) for m in re.finditer(r"key:\s*'([^']+)'\s*,\s*tag:\s*'", t))
print(len(keys), len(seen))
print(sorted(keys-seen))
