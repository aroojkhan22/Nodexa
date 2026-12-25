"""Start the loopback-only Django UI and the worker together."""

import os, subprocess, sys, time, webbrowser
from pathlib import Path
from urllib.request import urlopen

os.chdir(Path(__file__).parent)
py = sys.executable
subprocess.run([py, "manage.py", "migrate"], check=True)
server = subprocess.Popen(
    [py, "manage.py", "runserver", "127.0.0.1:8777", "--noreload"]
)
worker = subprocess.Popen([py, "worker.py"])
try:
    for _ in range(60):
        if server.poll() is not None:
            raise RuntimeError("Port 8777 unavailable")
        try:
            with urlopen("http://127.0.0.1:8777/desk", timeout=1):
                pass
            break
        except OSError:
            time.sleep(0.25)
    else:
        raise RuntimeError("Startup timeout")
    webbrowser.open("http://127.0.0.1:8777/desk")
    while server.poll() is None and worker.poll() is None:
        time.sleep(1)
except KeyboardInterrupt:
    pass
finally:
    for proc in (server, worker):
        if proc.poll() is None:
            proc.terminate()
        proc.wait()
