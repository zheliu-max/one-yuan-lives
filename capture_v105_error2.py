import json, sys, time
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
from cdp import CDP
c = CDP()
c.send("Runtime.enable")
c.send("Log.enable")
c.send("Page.enable")
c.send("Page.navigate", url="http://127.0.0.1:8124/?debug=1&t=v105err2")
time.sleep(4)
c.send("Runtime.evaluate", expression="({oyl:typeof __oyl,sim:typeof __sim})")
for ev in c.events:
    m = ev.get("method","")
    if m in ("Runtime.exceptionThrown", "Log.entryAdded", "Runtime.consoleAPICalled"):
        print("===", m)
        print(json.dumps(ev.get("params"), ensure_ascii=False)[:4000])
print("total events", len(c.events))
