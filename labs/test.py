# -*- coding: utf-8 -*-
"""Type every command of the practice tasks on an Ubuntu 24.04 machine and compare the output with the task.
Run inside a throw-away machine, as a normal user with sudo:  python3 labs/test.py ZIP [week ...]"""
import os, re, subprocess, sys, tempfile, time, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from labs import LABS

R13 = "\n    ip saddr 10.10.20.0/24 ip daddr 10.10.30.10 tcp dport 80 accept\n    ip saddr 10.10.20.5 ip daddr 10.10.30.10 tcp dport 8080 accept\n"


def edit(kind):
    """What the student types in the editor."""
    name = "my-rules.nft" if kind in ("closed", "solved") else "week-14.nft"
    s = open(name).read()
    if kind == "closed": s = s.replace("policy accept", "policy drop")
    if kind == "solved": s = s.replace("# write your rules below this line", "# write your rules below this line" + R13)
    if kind in ("fixed14", "logged") and "policy accept" in s:
        s = s.replace("policy accept", "policy drop")
        a, b = (re.search(p + r".*\n.*\n", s).group() for p in (r"    # nobody in", r"    # the owner"))
        s = s.replace(b, "").replace(a, b + "\n" + a)
    if kind == "logged":
        s = re.sub(r"    # nobody in.*\n.*\n", "", s)
        s = re.sub(r"\n  }\n}", '\n    log prefix "SHOP-BLOCK " counter drop\n  }\n}', s)
    open(name, "w").write(s)


def main(zip_, weeks):
    top = tempfile.mkdtemp(); zipfile.ZipFile(zip_).extractall(top)
    base, bad = os.path.join(top, "netsec-practice"), 0
    os.chmod(os.path.join(base, "network", "net.sh"), 0o755)
    for lab in [x for x in LABS if not weeks or x["wk"] in weeks]:
        cwd = base
        for i, s in enumerate(lab["steps"], 1):
            for f, n in s.get("flt", []):
                got = len(subprocess.run(["tshark", "-r", f"{base}/week-09/office.pcap", "-Y", f], capture_output=True, text=True).stdout.splitlines())
                bad += got != n
                print(f"{'ok  ' if got == n else 'BAD '} week {lab['wk']} step {i}: {f} -> {got} packets")
            if not s.get("cmd") or s.get("show"): continue
            if s.get("prep"):
                os.chdir(os.path.join(base, "network")); edit(s["prep"])
            cmd = "\n".join(x for x in s["cmd"].splitlines() if not x.startswith("nano "))
            open("/tmp/step.sh", "w").write(cmd + "\npwd > /tmp/cwd\n"); time.sleep(1)
            r = subprocess.run(["bash", "/tmp/step.sh"], cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, stdin=subprocess.DEVNULL)
            cwd = open("/tmp/cwd").read().strip()
            ok = re.search(s.get("ok", ""), r.stdout.strip()) is not None
            bad += not ok
            print(f"{'ok  ' if ok else 'BAD '} week {lab['wk']} step {i}")
            if not ok or os.environ.get("SHOW"): print("      " + "\n      ".join(r.stdout.strip().splitlines()[-14:]))
    print("all correct" if not bad else f"{bad} wrong"); sys.exit(bool(bad))


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]), [int(x) for x in sys.argv[2:]])
