import json, sys, re
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
root=Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
def load(n):
    b=(root/n).read_bytes(); return json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe",b"\xfe\xff") else "utf-8"))
a=load("report_assets_v100_coverage.txt"); b=load("report_assets_v100_coverage_more.txt")
events={}; options={}
for j in (a,b):
    for k,v in j["events"].items(): events.setdefault(k,v)
    for k,v in j["options"].items():
        if k not in options: options[k]=dict(v)
        else: options[k]["selected"]=options[k].get("selected",0)+v.get("selected",0)
print("union events",len(events),"options",len(options),"selected instances",sum(1 for v in options.values() if v.get("selected",0)>0))
seen=set(v["key"] for v in events.values()); print("keys",len(seen)); print(sorted(seen))
t=(root/"oyl"/"app.js").read_text(encoding="utf-8")
literal=set(m.group(1) for m in re.finditer(r"key:\s*'([^']+)'\s*,\s*tag:\s*'",t))
print("missing literal", sorted(literal-seen))
sigs={}
for oid,o in options.items():
    event=o["event"].split(":",1)[1]; key=event.split("|",1)[0]
    sig=(key,o.get("label"),o.get("sub")); sigs.setdefault(sig,False)
    if o.get("selected",0)>0: sigs[sig]=True
print("unique sigs",len(sigs),"selected",sum(1 for v in sigs.values() if v),"unselected",sum(1 for v in sigs.values() if not v))
for k in ["dating","dating-anniv","club","scholar","xw-talk","focus","love-graduation","pg-work","pg-grad","pg-exam","scholar-apply","roommate-borrow","sports-meet","hiking","autumn","qingming"]:
    vs=[v for v in events.values() if v["key"]==k]
    print(k, "variants",len(vs), "seen", [v.get("seen") for v in vs])
