#!/usr/bin/env python3
"""check.py: plays a theme in a hidden Chromium for check.sh. READ-ONLY FOR TEAMS.

    python3 engine/check.py <browser> <repo-dir> <team> <out-dir> <profile-dir>

It talks to Chromium over its DevTools pipe (Python's standard library only),
so it can wait until the theme has really finished loading, images included,
before it measures anything. Then it calls window.buildHourCheck() in
engine/player.js, which measures the drawing speed, checks every moment draws
the same way each time, and renders the screenshots.

Prints "ok/warn/FAIL" lines like check.sh and exits 1 if anything failed.
"""

import base64
import fcntl
import json
import os
import select
import subprocess
import sys
import time

SHOTS = [2, 5, 8.5, 11, 12.5, 13.9]
LOAD_TIMEOUT = 120  # seconds; big themes on slow disks can take a while


class DevTools:
    """A minimal Chrome DevTools Protocol client over --remote-debugging-pipe."""

    def __init__(self, write_fd, read_fd):
        self.w, self.r = write_fd, read_fd
        self.buf = b""
        self.next_id = 0
        self.console = []

    def call(self, method, params=None, session=None, timeout=60):
        self.next_id += 1
        msg = {"id": self.next_id, "method": method, "params": params or {}}
        if session:
            msg["sessionId"] = session
        os.write(self.w, json.dumps(msg).encode() + b"\0")
        deadline = time.time() + timeout
        while True:
            m = self._recv(deadline)
            if m.get("id") == self.next_id:
                if "error" in m:
                    raise RuntimeError(f"{method}: {m['error'].get('message')}")
                return m.get("result", {})
            self._event(m)

    def _event(self, m):
        p = m.get("params", {})
        if m.get("method") == "Runtime.exceptionThrown":
            d = p.get("exceptionDetails", {})
            self.console.append((d.get("exception") or {}).get("description") or d.get("text", "exception"))
        elif m.get("method") == "Runtime.consoleAPICalled" and p.get("type") == "error":
            self.console.append(" ".join(str(a.get("value", a.get("description", ""))) for a in p.get("args", [])))

    def _recv(self, deadline):
        while b"\0" not in self.buf:
            left = deadline - time.time()
            if left <= 0:
                raise TimeoutError("the browser stopped answering")
            ready, _, _ = select.select([self.r], [], [], left)
            if ready:
                chunk = os.read(self.r, 1 << 20)
                if not chunk:
                    raise EOFError("the browser closed")
                self.buf += chunk
        line, _, self.buf = self.buf.partition(b"\0")
        return json.loads(line)

    def evaluate(self, expr, session, timeout=60):
        r = self.call("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True},
                      session=session, timeout=timeout)
        if "exceptionDetails" in r:
            raise RuntimeError(r["exceptionDetails"].get("text", "evaluate failed"))
        return r.get("result", {}).get("value")


def start_browser(browser, profile):
    """Start headless Chromium with the DevTools pipe on fds 3 (in) and 4 (out)."""
    to_browser_r, to_browser_w = os.pipe()
    from_browser_r, from_browser_w = os.pipe()
    # Move the child's ends above fd 10 so dup2 onto 3 and 4 can't clobber them.
    child_in = fcntl.fcntl(to_browser_r, fcntl.F_DUPFD, 10)
    child_out = fcntl.fcntl(from_browser_w, fcntl.F_DUPFD, 10)

    def wire_up():
        os.dup2(child_in, 3)
        os.dup2(child_out, 4)

    # Chromium puts its lock socket in $TMPDIR, and socket paths can't be
    # longer than 108 characters, so a long TMPDIR would stop it starting.
    env = {k: v for k, v in os.environ.items() if k != "TMPDIR"}
    proc = subprocess.Popen(
        [browser, "--headless=new", "--remote-debugging-pipe", "--allow-file-access-from-files",
         f"--user-data-dir={profile}", "--no-first-run", "--no-default-browser-check",
         "--window-size=1280,720", "about:blank"],
        pass_fds=(3, 4), preexec_fn=wire_up, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=env)
    for fd in (to_browser_r, from_browser_w, child_in, child_out):
        os.close(fd)
    return proc, DevTools(to_browser_w, from_browser_r)


def main():
    browser, repo, team, out, profile = sys.argv[1:6]
    failed = False

    def line(kind, text):
        nonlocal failed
        print(f"  {kind:<5} {text}")
        if kind == "FAIL":
            failed = True

    proc, dt = start_browser(browser, profile)
    try:
        target = dt.call("Target.createTarget", {"url": "about:blank"})["targetId"]
        session = dt.call("Target.attachToTarget", {"targetId": target, "flatten": True})["sessionId"]
        dt.call("Runtime.enable", session=session)
        dt.call("Page.enable", session=session)
        dt.call("Page.navigate", {"url": f"file://{repo}/index.html?theme={team}&check=1"}, session=session)

        # Wait until the theme (setup(), images, fonts) has finished loading.
        deadline = time.time() + LOAD_TIMEOUT
        state = None
        while time.time() < deadline:
            try:
                state = dt.evaluate("window.buildHour && {status: buildHour.status, errors: buildHour.errors}", session)
            except RuntimeError:
                state = None
            if state and state["status"] in ("ready", "error"):
                break
            time.sleep(0.25)
        if not state or state["status"] not in ("ready", "error"):
            line("FAIL", f"the theme didn't finish loading within {LOAD_TIMEOUT} s (is setup() waiting forever?)")
            return 1
        if state["status"] == "error":
            line("FAIL", "the theme failed to load:")
            for e in state["errors"]:
                print(f"        {e}")
            return 1

        r = dt.evaluate(f"window.buildHourCheck({json.dumps(SHOTS)})", session, timeout=300)
    except (EOFError, TimeoutError, OSError) as e:
        line("FAIL", f"the hidden browser stopped working ({e}). Close other Chromium windows using"
                     " the same profile, or try again")
        return 1
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()

    # Loading time (the montage loads every theme before it starts).
    secs = r["loadSeconds"]
    if secs > 15:
        line("warn", f"takes {secs} s to load. Make images smaller or use WebP/JPEG")
    else:
        line("ok", f"loads in {secs:.1f} s")

    errors = sorted(set(r["errors"] + dt.console))
    if errors:
        line("FAIL", "the browser reported errors (a function that throws is replaced by the grey-box):")
        for e in errors:
            print(f"        {e}")
    else:
        line("ok", "plays with no errors")

    if r["missing"]:
        line("warn", "these draw functions are missing, so the grey-box is drawn instead: " + ", ".join(r["missing"]))

    if r["blank"]:
        line("FAIL", "these screenshots came out blank (one flat colour): " + ", ".join(f"{t}s" for t in r["blank"]))

    if r["unstable"]:
        line("FAIL", "these moments look different each time they're drawn: " + ", ".join(f"{t}s" for t in r["unstable"])
             + ". Draw from s.t only, no Math.random() and no state that changes between frames (see AGENTS.md)")
    else:
        line("ok", "every moment draws the same way each time")

    sp = r["speed"]
    speed = f"drawing speed: {sp['median']} ms per frame typically, {sp['p95']} ms for the slowest 5%"
    # Hidden browsers draw without the graphics card, so these limits are
    # looser than the 8 ms a real window should manage. GitHub's check machine
    # is about twice as slow as a laptop again, so it allows twice the time:
    # a scene that passes on the laptop also passes the pull request check.
    k = 2 if os.environ.get("GITHUB_ACTIONS") == "true" else 1
    if sp["median"] > 16 * k or sp["p95"] > 40 * k:
        line("FAIL", f'{speed}. Too slow for the montage: see "Keep it fast" in AGENTS.md')
    elif sp["median"] > 10 * k or sp["p95"] > 25 * k:
        line("warn", f'{speed}. A bit heavy: see "Keep it fast" in AGENTS.md')
    else:
        line("ok", speed)

    os.makedirs(out, exist_ok=True)
    for t, url in r["shots"].items():
        with open(os.path.join(out, f"t{t}.png"), "wb") as f:
            f.write(base64.b64decode(url.split(",", 1)[1]))
    with open(os.path.join(out, "character.png"), "wb") as f:
        f.write(base64.b64decode(r["character"].split(",", 1)[1]))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
