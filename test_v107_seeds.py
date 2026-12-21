import json, sys, time
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
from cdp import CDP

c = CDP()
out = []
for bday in (3, 5, 6, 11):
    c.send("Page.navigate", url="https://one-yuan-lives.poteto.best/?debug=1&t=v107seed%d" % bday)
    time.sleep(3.5)
    expr = """(function(){
      const O=window.__oyl;
      O.debugSetTop({gender:'female',partnerGender:'any',romanceIntent:'open',grade:'freshman',school:'seu',major:'stem',birthday:%d,budget:2500,amount:10,habit:3,fast:null,profile:{breakfast:5,lunch:12,dinner:10,transport:0,social:50}});
      const r=O.auto(84);
      const s=O.snapshot ? O.snapshot() : null;
      return {birthday:%d,romance:r.romance,log2:r.log2,log:r.log.filter(x=>['meet','pursued','crush-confess','love-graduation','after-grad'].includes(x.key)).map(x=>({m:x.m,key:x.key,chose:x.chose})),path:O.path(),snapshot:s};
    })()""" % (bday, bday)
    res = c.eval(expr)
    out.append(res)
    print("SEED", bday, json.dumps(res.get("romance") if isinstance(res, dict) else res, ensure_ascii=False)[:500])
print(json.dumps(out, ensure_ascii=False, indent=2))
