import json, sys, re
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
root=Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
def load(name):
    b=(root/name).read_bytes(); return json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe",b"\xfe\xff") else "utf-8"))
j=load("report_assets_v100_coverage.txt")
seen=set(v.get("key") for v in j["events"].values())
print("keys",len(seen),"variants",len(j["events"]),"options",len(j["options"]))
print(sorted(seen))
t=(root/"oyl"/"app.js").read_text(encoding="utf-8")
literal=set(m.group(1) for m in re.finditer(r"key:\s*'([^']+)'\s*,\s*tag:\s*'",t))
print("literal missing", sorted(literal-seen))
# selected count
print("selected", sum(1 for v in j["options"].values() if v.get("selected",0)>0))
# new keys vs v97
b=(root/"report_assets_v97_coverage.txt").read_bytes(); old=json.loads(b.decode("utf-16")); oldseen=set(v.get("key") for v in old["events"].values())
print("new vs v97", sorted(seen-oldseen))
# specific events
for k in ["dating","dating-anniv","love-graduation","focus","qingming","autumn","hiking","club","sports-meet","roommate-borrow","scholar-apply","callback-path","pg-work","pg-grad","pg-exam","scholar","callback-warn","xw-talk","th-exp-low"]:
    evs=[v for v in j["events"].values() if v.get("key")==k]
    print(k, len(evs), [e.get("seen") for e in evs])
# unique option signatures unselected
sigs={}
for oid,o in j["options"].items():
    ev=o["event"].split(":",1)[1]; key=ev.split("|",1)[0]
    sig=(key,o.get("label"),o.get("sub")); sigs.setdefault(sig,False)
    if o.get("selected",0)>0: sigs[sig]=True
print("unique sigs",len(sigs),"selected",sum(1 for v in sigs.values() if v),"unselected",sum(1 for v in sigs.values() if not v))
# endings
from collections import Counter
print(Counter(r.get("ending") for r in j["runSummary"]))
