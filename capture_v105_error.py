import json, sys, time
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
from cdp import CDP
c = CDP()
c.send("Runtime.enable")
c.send("Page.enable")
c.send("Page.navigate", url="http://127.0.0.1:8124/?debug=1&t=v105err")
time.sleep(3)
c.send("Runtime.evaluate", expression="1")
for ev in c.events:
    if ev.get("method") in ("Runtime.exceptionThrown", "Log.entryAdded"):
        print(ev.get("method"), json.dumps(ev.get("params"), ensure_ascii=False)[:3000])
print("events", len(c.events))
