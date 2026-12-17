import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
p = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\report_assets_v97_coverage.txt")
b = p.read_bytes(); j = json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8"))
by = {}
for eid, ev in j["events"].items():
    by.setdefault(ev.get("key"), []).append((eid, ev))
for key in sorted(by, key=lambda x: x or ""):
    print("\n" + "=" * 80)
    print("KEY:", key)
    for eid, ev in by[key]:
        print("  EVENT:", eid, "|", ev.get("title"), "| seen", ev.get("seen"))
        print("  TEXT:", (ev.get("text") or "").replace("\n", " "))
        seen = set()
        for oid in ev.get("options", []):
            o = j["options"].get(oid, {})
            sig = (o.get("key"), o.get("label"), o.get("sub"))
            if sig in seen: continue
            seen.add(sig)
            print("    -", o.get("key"), "|", o.get("label"), "|", o.get("sub"))
