import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
def load(name):
    b = (root / name).read_bytes()
    return json.loads(b.decode("utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8"))
a = load("report_assets_v97_coverage.txt")
b = load("report_assets_v97_coverage_more.txt")
# Union events/options by id; selected if either output selected>0? seed complicates but IDs
events = {}; options = {}
for j in (a,b):
    for k,v in j["events"].items(): events.setdefault(k,v)
    for k,v in j["options"].items():
        if k not in options: options[k]=v
        else:
            options[k]["selected"]=options[k].get("selected",0)+v.get("selected",0)
print("events union",len(events),"options union",len(options))
keys=sorted(set(v.get('key') for v in events.values()))
print("event keys union",len(keys))
print(keys)
# unique signatures event key/label/sub
sigs={}
for oid,o in options.items():
    event=o["event"].split(":",1)[1]; key=event.split("|",1)[0]
    sig=(key,o.get("label"),o.get("sub"))
    sigs.setdefault(sig,False)
    if o.get("selected",0)>0: sigs[sig]=True
print("unique signatures",len(sigs),"selected",sum(1 for v in sigs.values() if v))
print("unselected signatures")
for sig,sel in sigs.items():
    if not sel: print(sig)
# selected option instances union
print("selected option instances", sum(1 for v in options.values() if v.get("selected",0)>0))
