import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
b = (root / "report_assets_v100_coverage.txt").read_bytes()
j = json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8"))
seed = {oid: (1 if v.get("selected", 0) > 0 else 0) for oid, v in j["options"].items()}
(root / "js" / "seed_selected_v100.js").write_text("window.__seedSelected = " + json.dumps(seed, ensure_ascii=False) + ";", encoding="utf-8")
t = (root / "js" / "explore_v97.js").read_text(encoding="utf-8")
t = t.replace("for (let run = 0; run < 42; run++)", "for (let run = 0; run < 60; run++)")
t = t.replace("let seed = 20261217;", "let seed = 20261219;")
t = t.replace("const events = {}, options = {}, accidents = {};", "const events = {}, options = {}, accidents = {};\n  const seedSelected = window.__seedSelected || {};")
t = t.replace("const u = options[oid] ? options[oid].selected : 0;", "const u = (seedSelected[oid] != null) ? seedSelected[oid] : (options[oid] ? options[oid].selected : 0);")
(root / "js" / "explore_v100_more.js").write_text(t, encoding="utf-8")
print(len(seed))
