# -*- coding: utf-8 -*-
"""Generate the Markdown pages in docs/ from the lesson plan sources in rps/.
Run from the repo root:  python tools/gen_site.py"""
import html, os, posixpath, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "rps"))
sys.path.insert(0, os.path.join(ROOT, "book"))
sys.path.insert(0, os.path.join(ROOT, "labs"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data import *                                            # noqa: E402,F403
from modules import MODULES                                   # noqa: E402
from weeks import WEEKS, HOURS                                # noqa: E402
from check import run, share, contributions, acts, hours, CRIT  # noqa: E402
import accred                                                 # noqa: E402
from viz import lbl, sankey, timeline                         # noqa: E402
import render                                                 # noqa: E402
import exercises                                              # noqa: E402
from scenes import HERO, FIG  # noqa: E402
import make_files                                             # noqa: E402
from labs import LABS                                       # noqa: E402

assert all(r[1] for r in run()), "OBE checks failed: python rps/check.py"
DOCS = os.path.join(ROOT, "docs")
CPLV, INDV = contributions()
AIL = {n: (name, d) for n, name, d in AI_LEVELS}
BLOOM_TIP = {2: "Explain an idea in your own words.", 3: "Use a method in a new situation.", 4: "Break a situation into parts and show how they are related."}
BANDS = [("D", "45–54.99"), ("C", "55–69.99"), ("B", "70–84.99"), ("A", "85–100")]


# ------------------------------------------------------------------ labels
def cpl_of(i): return IND[i][0]
def T_cpl(n): return dict(tip=CPL[n][1], head=f"CPL-{n} · {CPL[n][0]}")
def T_ind(i): return dict(tip=f"Measures CPL-{cpl_of(i)}, {CPL[cpl_of(i)][0]}. Counts for {INDV[i]:g}% of the final grade.", head=f"CPL-{i} · {IND[i][1]}")
def T_sub(m): return dict(tip=f"{m['sub']} Assessed in {m['name']}, {m['weight']}% of the final grade.", head=f"Sub-CPMK {m['no']}")
def L_cpl(n, name=False): return lbl(f"cpl c{n}", f"CPL-{n}", **T_cpl(n)) + (f" {CPL[n][0]}" if name else "")
def L_ind(i, name=False): return lbl(f"ind c{cpl_of(i)}", f"CPL-{i}", **T_ind(i)) + (f" {IND[i][1]}" if name else "")
def L_cpmk(): return lbl("cpmk", "CPMK", CPMK, "CPMK · Course outcome")
def L_sub(m): return lbl("sub", f"Sub-CPMK {m['no']}", **T_sub(m))
def L_ai(n, name=False): return lbl(f"ai a{n}", f"AI level {n}", AIL[n][1], f"AI level {n} · {AIL[n][0]}") + (f" {AIL[n][0]}" if name else "")
def L_bloom(n): return lbl(f"bloom b{n}", f"C{n} {BLOOM[n]}", BLOOM_TIP[n], f"C{n} · {BLOOM[n]}")
def L_wk(n): return lbl("wk", f"Week {n}", WEEKS[n - 1]["topic"])
def L_ehe(n, link=True):
    s = lbl("ref", f"EHE {n}", f"{EHE[n][0]}.", f"EHE module {n}")
    return f"[{s}](exercises/week-{next(w['wk'] for w in WEEKS if n in w['ehe']):02d}.md)" if link else s
def L_task(m, base=None):
    s = lbl("task alp" if m["name"] == "ALP" else "task", m["name"], f"Week {m['weeks'][1]}, {m['weight']}% of the final grade.", f"{m['name']} · {m['task']}")
    return s if base is None else f"[{s}]({base}{m['slug']}.md)"
def L_crit(k, w=False):
    m, c = CRIT[k]
    return f"{L_ind(c['ind'])} {c['name']}" + (f" ({c['w']}%)" if w else "")


def legend():
    items = [
        (L_cpl(2) + L_cpl(3) + L_cpl(6), "Graduate learning outcomes (CPL) of the study programme. One colour per CPL."),
        (L_ind("2.1") + L_ind("3.2") + L_ind("6.3"), "Indicators: how a CPL is measured. Same colour as the CPL. CPL-3.2 is indicator 2 of CPL-3."),
        (L_cpmk() + L_sub(MODULES[0]), "Course outcome and its four parts, one per module."),
        (L_task(MODULES[0]) + L_task(MODULES[3]), "Assignments. AFL is assessment for learning. ALP is the final assessment."),
        (L_bloom(2) + L_bloom(4), "Level of thinking (Bloom)."),
        (L_ai(1) + L_ai(4), "How much AI is allowed, from 1 (none) to 5 (full)."),
    ]
    return '<div class="legend">' + "".join(f"<div><span>{a}</span><span>{b}</span></div>" for a, b in items) + "</div>"


# ------------------------------------------------------------------ markdown helpers
def vis(s):
    s = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", str(s))
    s = re.sub(r"<br\s*/?>", "\n", s)
    return html.unescape(re.sub(r"<[^>]+>", "", s).replace("**", "").replace("`", ""))


def table(head, rows):
    """Short columns shrink to one line; long-text columns share the rest by how much text they hold."""
    spec = []
    for j in range(len(head)):
        cells = [vis(r[j]) for r in rows]
        mx = max(len(x) for c in cells for x in c.split("\n"))
        spec.append(None if mx <= 22 else max(sum(map(len, cells)) / len(cells), 18))
    tot = sum(a ** .7 for a in spec if a) or 1
    style = "".join(f"--c{i}:{a ** .7 / tot * 100:.1f}%;" if a else f"--c{i}:1%;--ws{i}:nowrap;" for i, a in enumerate(spec, 1))
    esc = lambda x: str(x).replace("|", "\\|").replace("\n", " ")
    out = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)] + ["| " + " | ".join(esc(x) for x in r) + " |" for r in rows]
    return f'<div class="tw{" wide" if len(head) >= 4 else ""}" style="{style}" markdown="1">\n\n' + "\n".join(out) + "\n\n</div>"


def ul(xs): return "\n".join(f"- {x}" for x in xs)
def ol(xs): return "\n".join(f"{i}. {x}" for i, x in enumerate(xs, 1))
def dots(xs): return "<br>".join("• " + x for x in xs)


# A learning week is the parent of its exercises and practice task in the sidebar. Zensical links the parent
# itself only when its page is an index.md, so these pages are written as learn/week-NN/index.md. The address stays the same.
PARENT = {f"learn/week-{w['wk']:02d}.md": f"learn/week-{w['wk']:02d}/index.md" for w in WEEKS if not w.get("assess")}


def page(path, text):
    new = PARENT.get(path, path)

    def md(m):
        target = posixpath.normpath(posixpath.join(posixpath.dirname(path), m[1]))
        return "](" + posixpath.relpath(PARENT.get(target, target), posixpath.dirname(new) or ".") + m[2] + ")"
    text = re.sub(r"\]\((?![a-z]+:)([^()#\s]+\.md)(#[^()\s]*)?\)", lambda m: md([m[0], m[1], m[2] or ""]), text)
    if new != path:
        text = re.sub(r'\b(href|src)="(?![a-z]+:|[#/])', r'\1="../', text)
    p = os.path.join(DOCS, new)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(text.strip() + "\n")


# ------------------------------------------------------------------ diagrams
def overview_sankey():
    cols = [["cpmk"], [], ["i" + i for i in IND_ORDER], [f"c{n}" for n in CPL_ORDER]]
    nodes, links = {"cpmk": dict(label="CPMK", sub="100% of the grade", cls="cpmk", tip=CPMK)}, []
    for m in MODULES:
        nid = f"m{m['no']}"
        cols[1].append(nid)
        nodes[nid] = dict(label=f"Sub-CPMK {m['no']} · {m['name']}", sub=f"{m['weight']}% · C{m['level']} {BLOOM[m['level']]}", cls="cpmk", **T_sub(m))
        links.append(dict(s="cpmk", t=nid, v=m["weight"], cls="cpmk", tip=f"{m['name']}: {m['weight']}% of the grade"))
        for c in m["criteria"]:
            links.append(dict(s=nid, t="i" + c["ind"], v=share(m, c), cls=f"c{cpl_of(c['ind'])}",
                              tip=f"{m['name']}, {c['name']} ({c['w']}%) to CPL-{c['ind']} {IND[c['ind']][1]}: {share(m, c):g}% of the grade"))
    for i in IND_ORDER:
        n = cpl_of(i)
        nodes["i" + i] = dict(label=f"CPL-{i}", sub=f"{IND[i][2]} · {INDV[i]:g}%", cls=f"c{n}", **T_ind(i))
        links.append(dict(s="i" + i, t=f"c{n}", v=INDV[i], cls=f"c{n}", tip=f"CPL-{i} to CPL-{n}: {INDV[i]:g}%"))
    for n in CPL_ORDER:
        nodes[f"c{n}"] = dict(label=f"CPL-{n} · {CPLV[n]:g}%", sub=CPL[n][0], cls=f"c{n}", **T_cpl(n))
    return sankey(cols, nodes, links, width=920, height=470, left=115, right=205, node_w=14, gap=16,
                  caption="How the final grade flows from the course outcome to the CPL. Width is the share of the final grade.")


def task_sankey(m):
    nodes, links, cols = {}, [], [[], [c["id"] for c in m["criteria"]]]
    for j, a in enumerate(m["activities"]):
        cols[0].append(f"a{j}")
        nodes[f"a{j}"] = dict(label=a["name"], sub=f"Week {a['wk']} · {a['kind']}", cls="neut", tip=a["goal"])
        for k, why in a["links"].items():
            links.append(dict(s=f"a{j}", t=k, v=1, cls=f"c{cpl_of(CRIT[k][1]['ind'])}", tip=f"{a['name']} → {CRIT[k][1]['name']}: {why}"))
    for c in m["criteria"]:
        nodes[c["id"]] = dict(label=c["name"], sub=f"CPL-{c['ind']} {IND[c['ind']][2]} · {c['w']}%", cls=f"c{cpl_of(c['ind'])}", tip=c["aspect"])
    return sankey(cols, nodes, links, width=1000, unit=30, gap=18, left=220, right=300,
                  caption="Which activity prepares you for which criterion.")


def week_timeline():
    rows = []
    for k, (m, c) in CRIT.items():
        cells = {}
        for w in WEEKS:
            if w.get("assess") and w["mod"] == m["no"]:
                cells[w["wk"]] = ("A", 0, f"{c['name']}: assessed in {m['name']}, week {w['wk']}")
            else:
                hit = [a["name"] for a in acts(w["wk"]) if k in a["links"]]
                if hit:
                    cells[w["wk"]] = ("L", len(hit), f"{c['name']}, week {w['wk']}: {', '.join(hit)}")
        rows.append(dict(id=k, label=f"CPL-{c['ind']}", sub=c["name"], cls=f"c{cpl_of(c['ind'])}", group=m["name"], cells=cells, **T_ind(c["ind"])))
    return timeline(rows, [dict(wk=w["wk"], mod=w["mod"]) for w in WEEKS],
                    caption="Every criterion is practised before it is assessed.")


# ------------------------------------------------------------------ chapters
CHAP = {c["wk"]: c for c in render.CHAPTERS}
def ch_link(wk, base=""): return f"[{"Review page" if wk % 4 == 0 else "Chapter"} for week {wk}]({base}learn/week-{wk:02d}.md)"

shelf = []
for w in WEEKS:
    m = MODULES[w["mod"] - 1]
    labels = " ".join([L_sub(m), L_task(m, "../tasks/")] + [L_ehe(e, False) for e in w["ehe"]] + ([lbl("ref", "Addition to EHE", w["supplement"])] if w.get("supplement") else []))
    if w.get("assess"):
        before = [x for x in WEEKS if x["mod"] == w["mod"] and not x.get("assess")]
        page(f"learn/{render.slug(w)}.md", render.review(w, m, labels, before, HERO[w["wk"]]().svg()))
        sub = f"{m['name']} and review quiz"
    else:
        page(f"learn/{render.slug(w)}.md", render.chapter(CHAP[w["wk"]], w, m, labels + f"\n\n**After this you can:** {w['goal'][0].lower() + w['goal'][1:]}"))
        sub = " and ".join("EHE " + str(e) for e in w["ehe"]) or "addition to EHE"
    shelf.append(f'<a href="{render.slug(w)}/"><div class="sheet">{HERO[w["wk"]]().svg()}</div><b>{html.escape(w["topic"])}</b><small>Week {w["wk"]} · {sub}</small></a>')
wk_of = {e: w for w in WEEKS for e in w["ehe"]}
page("learn/exam.md", f"""
# Mock exam

One goal of this course is that you pass the certificate exam **Ethical Hacking Essentials (EHE), 112-52** after week 16.

| The real exam | |
|---|---|
| Questions | 75, multiple choice |
| Time | 2 hours |
| To pass | 70%, that is 53 right answers |
| Where | [EC-Council exam portal](https://www.eccexam.com), with a voucher |
| Valid | 3 years |

Check the [current exam page](https://cert.eccouncil.org/ethical-hacking-essentials.html) before you book. The certificate does not count for your course grade.

## Try it

{render.widget(dict(t="mock", min=120, pass_=70, plan={e: EHE[e][1] for e in EHE}, names={e: EHE[e][0] for e in EHE}, chap={e: f"../week-{wk_of[e]['wk']:02d}/" for e in EHE}, base="../../book/", bank=render.bank(range(1, 17)) + exercises.bank(range(1, 17))))}

These questions were written for this course from the EHE book. They are not real exam questions.

## How to prepare

1. Weeks 1 to 14: finish the questions under *Check yourself*, and learn the *Words for the exam*. The [exercises](../exercises/index.md) of each week have more of both.
2. Weeks 4, 8 and 12: take the review quiz.
3. Week 16: take a mock exam. Read the pages behind every wrong answer.
4. Book the real exam when you reach 80% twice.

## What this mock exam asks

We chose these numbers for practice. The real exam may divide its questions differently. EC-Council describes it on its [exam page](https://cert.eccouncil.org/ethical-hacking-essentials.html).

{table(["EHE module", "Questions here", "Chapter"], [[f"{L_ehe(e, False)} {EHE[e][0]}", str(EHE[e][1]), f"[Week {wk_of[e]['wk']}]({render.slug(wk_of[e])}.md)"] for e in EHE])}
""")
page("learn/index.md", f"""
# Learn

One page for each of the 16 weeks. Read the chapter before class: it gives you the idea, a drawing and something to try. Every section ends with **More in the EHE book**, which opens your own copy at the right page. Every page ends with a quiz.

The chapters also prepare you for the EHE certificate. When you feel ready, take the [mock exam](exam.md).

<div class="shelf">{"".join(shelf)}</div>

## How to read the drawings

Colours always mean the same. **Red** is the attacker or a danger. **Green** is protection. **Yellow** is data and other things of value. **Blue** is network equipment. The numbers belong to the list beside the drawing.

Weeks 4, 8, 12 and 16 are assessment weeks. They bring no new material, only a review. All businesses, people, messages and log lines are invented.
""")
# ------------------------------------------------------------------ exercises
rows = []
for wk, r in sorted(exercises.RANGE.items()):
    w = WEEKS[wk - 1]
    m = MODULES[w["mod"] - 1]
    page(f"exercises/week-{wk:02d}.md", exercises.exercise_page(w, m, " ".join([L_sub(m), L_task(m, "../tasks/")] + [L_ehe(e, False) for e in w["ehe"]])))
    sims = [i for i in r["items"] if i["k"] == "try"]
    ids = " ".join(i["id"] for i in r["items"])
    rows.append([str(wk), f"[{w['topic']}](week-{wk:02d}.md)", "<br>".join(f"[{i['t']}](week-{wk:02d}.md#{i['id']})" for i in sims) or "–", f'<span data-count="{ids}">0 of {len(r["items"])}</span>'])
page("exercises/index.md", f"""
# Exercises

{sum(len(r["items"]) for r in exercises.RANGE.values())} short exercises in the browser, for before class: simulations, step-by-step pictures, sorting tasks and stories. Each page also has more questions and more words for the EHE exam. No grade.

{table(["Week", "Exercises", "Simulations", "Finished"], rows)}

*Finished* is remembered only in this browser. Your lecturer does not see it.

Everything runs inside the page. The shops, people, passwords and networks are invented, and nothing leaves your computer. The [lab and ethics rules](../ethics.md) still apply: use what you learn here only on systems you own or have written permission for.

Want to work on a real computer? Go to [Practice](../practice/index.md).

<script src="../assets/range/core.js" defer></script>
""")
# ------------------------------------------------------------------ practice
os.makedirs(os.path.join(DOCS, "practice"), exist_ok=True)
make_files.pack(os.path.join(DOCS, "practice", "netsec-practice.zip"))
for x in LABS:
    w = WEEKS[x["wk"] - 1]
    m = MODULES[w["mod"] - 1]
    page(f"practice/{render.slug(x)}.md", render.practice_page(x, w, m, " ".join([L_sub(m), L_task(m, "../tasks/")] + [L_ehe(e, False) for e in w["ehe"]]) + "\n\n**Prepares for:** " + " ".join(L_crit(k) for k in x["crit"])))
page("practice/index.md", f"""
# Practice

Twelve tasks to do on your own, one for each learning week. You check, protect and repair a small practice computer that belongs only to you. They are not graded. What you find goes into your assignment.

{render.scene(FIG["vm"]().svg(), [("Your laptop", "Nothing on it changes, except one new program."), ("The practice computer", "A virtual machine (VM): a complete computer inside a window. Here you may try things and break things."), ("The saved copy", "A snapshot. If something goes wrong, you go back to it in a minute.")])}

## The tasks

{table(["Week", "Task", "Time", "Prepares for", "Attack side (optional)"], [[str(x["wk"]), f"[{x['title']}]({render.slug(x)}.md)", f"{x['min']} min", "<br>".join(L_crit(k) for k in x["crit"]), render.attack(x["wk"]) or "–"] for x in LABS])}

The *attack side* opens handouts of the Ethical Hacking course. They show the same topic from the other side, against practice targets on your own laptop. You do not need them for this course.

## Before you start

- Work only on your own practice computer. Never point a tool at the campus network, a classmate or a website.
- Use invented names and passwords.
- The full [lab and ethics rules](../ethics.md) also apply at home.

## Set up once

This takes about an hour, most of it waiting.

**1. Choose one way.**

{table(["Your laptop", "Use", "Space"], [["8 GB memory or more", "[VirtualBox](https://www.virtualbox.org/wiki/Downloads) with [Ubuntu 24.04 LTS Desktop](https://releases.ubuntu.com/24.04/). Give the VM 4 GB memory, 2 processors and 25 GB disk.", "25 GB"],
  ["Windows with less memory", "[WSL](https://learn.microsoft.com/windows/wsl/install), which is part of Windows. In PowerShell: `wsl --install -d Ubuntu-24.04`", "5 GB"],
  ["Mac with an Apple chip", "[VirtualBox](https://www.virtualbox.org/wiki/Downloads) for Apple silicon with [Ubuntu Server for ARM](https://ubuntu.com/download/server/arm)", "25 GB"]])}

In VirtualBox, leave the network of the VM on **NAT**. The VM can then download updates, and other computers cannot reach it.

**2. Install the tools.** Open the terminal in the practice computer. Type the lines one at a time, here and in every task: `sudo` asks for your password first.

```text
sudo apt update
sudo apt install -y unzip curl nano python3 nftables ufw libpwquality-tools bsdextrautils
```

**3. Get the practice files.** All names, messages, addresses and log lines are invented, and there is no malware in them.

```text
curl -O https://mrkazawa.github.io/netsec/practice/netsec-practice.zip
unzip netsec-practice.zip
cd netsec-practice
```

**4. Save a copy.** In VirtualBox: *Take snapshot*, name it `clean`. For WSL, in PowerShell: `wsl --export Ubuntu-24.04 clean.tar`

Week 9 also needs [Wireshark](https://www.wireshark.org/download.html). Install it in the VM or on your laptop.

## If something does not work

- A command is not found: repeat step 2.
- A file is not found: type `cd ~/netsec-practice` first.
- Something is broken: go back to the snapshot `clean`. That is what it is for.
- Still stuck after 15 minutes: bring the command and the message to class.
""")
page("book.md", f"""
# The EHE book

<div id="reader" data-pages="{render.BOOK_PAGES}"></div>

??? note "Where do I get the book, and why must I choose it?"
    *Ethical Hacking Essentials v2* is protected by copyright, so this site cannot publish it. Use the PDF that you received for the class. You choose it once per browser. It is stored on your own device and is not uploaded.

    Page numbers on this site are **PDF page numbers** of the edition with {render.BOOK_PAGES} pages. In another PDF program, type the number in the page box.
""")

# ------------------------------------------------------------------ home
page("index.md", f"""
# Network Security

**{COURSE['kode']} · Keamanan Jaringan · 3 sks · Semester 4 · Information Systems, Universitas Ciputra · 2026-2**

You are the information systems analyst of one small business. Over 16 weeks you find out what it must protect, what threatens it and what happened in an attack. Then you secure its network yourself. The topics follow EC-Council **Ethical Hacking Essentials (EHE) v2**, seen from the defender's side.

!!! abstract "Course outcome (CPMK)"
    {CPMK}

## Four modules, four assignments

{table(["Weeks", "Module", "Assignment", "Outcome", "AI", "Weight"], [[f"{m['weeks'][0]}–{m['weeks'][1]}", m["title"], f"{L_task(m, 'tasks/')}<br>{m['task']}", f"{L_sub(m)}<br>{L_bloom(m['level'])}", L_ai(m["ai"]), f"{m['weight']}%"] for m in MODULES])}

Each module has three learning weeks and one assessment week. There is no graded weekly homework: class activities, ungraded practice and weekly deepening feed straight into the assignment.

## How it all connects

{overview_sankey()}

## Labels used on this site

{legend()}

## Where to go

- [Learn](learn/index.md): one short, illustrated page per week, with a quiz
- [Exercises](exercises/index.md): short simulations and quizzes in the browser, for before class, no grade
- [Practice](practice/index.md): one hands-on task per week, on your own practice computer, no grade
- [Mock exam](learn/exam.md): 75 questions, to prepare for the EHE certificate
- [Lesson plan (RPS)](rps.md): outcomes, modules, rules and references
- [16-week plan](weeks.md): what happens before, in and after class
- [Assignments](tasks/index.md): instructions, AI criteria and rubrics
- [Case cards](cases.md): the business you work for
- [Lab and ethics rules](ethics.md): read this before week 2
""")

# ------------------------------------------------------------------ RPS
page("rps.md", f"""
# Lesson plan (RPS)

## Course identity

{table(["Item", "Content"], [["Course", f"{COURSE['kode']} {COURSE['nama']} ({COURSE['nama_id']})"], ["Programme", COURSE["prodi"]], ["Credits and semester", "3 sks, semester 4"],
   ["Period", COURSE["periode"]], ["Coordinator", COURSE["dosen"]], ["Document number", COURSE["dokumen"]],
   ["Learning method", "Case-based learning, individual work"], ["Delivery", "On campus, flipped: 180 minutes before class, 150 in class, 180 after class"],
   ["Useful prior knowledge", "Computer Networks (ISB02503303)"], ["Last change", COURSE["revisi"]]])}

## Description

{DESCRIPTION}

## Graduate outcomes (CPL) in this course

{table(["CPL", "Statement", "Share of grade"], [[L_cpl(n) + "<br>" + CPL[n][0], CPL[n][1], f"{CPLV[n]:g}%"] for n in CPL_ORDER])}

## Course outcome (CPMK)

{L_cpmk()} {L_bloom(4)}

> {CPMK_ID}

{CPMK}

## Sub-CPMK

{table(["Sub-CPMK", "Statement", "Weeks", "Assessed in"], [[f"{L_sub(m)}<br>{L_bloom(m['level'])}", m["sub"], f"{m['weeks'][0]}–{m['weeks'][1]}", f"{L_task(m, 'tasks/')} {m['weight']}%"] for m in MODULES])}

## Modules

{table(["Module", "Content", "Study field and knowledge", "Assignment output"], [[f"**{m['no']}. {m['title']}**", dots(m["content"]), f"{m['study']}<br>*{m['knowledge']}*", dots(m["outputs"])] for m in MODULES])}

## Assessment

{table(["Assignment", "Indicators and weight in the assignment", "AI level", "Weight"], [[f"{L_task(m, 'tasks/')} {m['task']}", "<br>".join(L_crit(c["id"], True) for c in m["criteria"]), L_ai(m["ai"]), f"{m['weight']}%"] for m in MODULES])}

{table(["Band", "Score", "Meaning"], [[lbl("band D", "D"), "45–54.99", "Below the outcome"], [lbl("band C", "C"), "55–69.99", "Close to the outcome"], [lbl("band B", "B"), "70–84.99", "**Mastery: outcome reached**"], [lbl("band A", "A"), "85–100", "Beyond the outcome"], ["–", "Below 45", "No acceptable evidence of the outcome"]])}

## Course rules

{ol(RULES)}

## References

{table(["Type", "Reference"], [[k, r] for k, r in REFS])}

## Learning environment

{table(["Tool", "Use", "When"], [list(t) for t in TOOLS])}

Class files and slides are shared through the class drive. The link is in e-Learn.
""")

# ------------------------------------------------------------------ weeks
det = []
for w in WEEKS:
    m = MODULES[w["mod"] - 1]
    src = " ".join(L_ehe(e) for e in w["ehe"]) or (w.get("supplement", "") and f"Supplement: {w['supplement']}")
    sess = w.get("session") or [f"**{a['name']}.** {a['goal']}" for a in acts(w["wk"])]
    al = ""
    if acts(w["wk"]):
        al = "\n\n**What you practise**\n\n" + table(["Activity", "Prepares for"], [[f"[{a['name']}](tasks/{m['slug']}.md#activities)", "<br>".join(L_crit(k) for k in a["links"])] for a in acts(w["wk"])])
    det.append(f"""### Week {w['wk']} · {w['topic']} {{ #week-{w['wk']} }}

{L_sub(m)} {L_task(m, 'tasks/')} {src}

**Goal:** {w['goal']}

{table(["Before class", "In class", "After class"], [[dots([ch_link(w["wk"])] + [p.replace("Exercises of this week", f"[Exercises of this week](exercises/week-{w['wk']:02d}.md)") for p in w["pre"]]), dots(sess), dots([w["after"]] + [f"Practice, no grade: [{x['title']}](practice/{render.slug(x)}.md), {x['min']} minutes" for x in LABS if x["wk"] == w["wk"]])]])}{al}
""")
page("weeks.md", f"""
# 16-week plan

Every week follows the same rhythm: prepare 180 minutes, work in class 150 minutes, deepen 180 minutes. The deepening time goes into the module's assignment, with one [practice task](practice/index.md) of 45 to 75 minutes that prepares for it.

{table(["Week", "Topic", "EHE v2", "Outcome", "Note"], [[f"[{w['wk']}](#week-{w['wk']})", w["topic"], " ".join(L_ehe(e) for e in w["ehe"]) or ("Supplement" if w.get("supplement") else "–"), L_sub(MODULES[w["mod"] - 1]),
   f"**{MODULES[w['mod'] - 1]['name']} assessed**" if w.get("assess") else ("Check-in" if any(a["kind"] == "Check-in" for a in acts(w["wk"])) else "")] for w in WEEKS])}

## When each criterion is practised and assessed

{week_timeline()}

## Week by week

{chr(10).join(det)}
""")

# ------------------------------------------------------------------ EHE map
supp = [("Firewall rules, segmentation, hardening", "Weeks 13 and 14", "The CPMK asks students to apply security techniques. EHE mainly explains attacks."),
        ("Log reading and detection", "Weeks 9 to 11 and 15", "The course description asks for detection as well as reduction of risk."),
        ("Incident response steps", "Week 15", "Students need a method for the incident in ALP."),
        ("Indonesian law: UU ITE and UU PDP", "Weeks 2 and 11", "EHE covers international rules. Students work under Indonesian law.")]
page("ehe.md", f"""
# EHE v2 map

All 12 modules of Ethical Hacking Essentials v2 are used. They are ordered by the outcome they support, not by chapter number.

{table(["EHE module", "Chapter", "Week", "Outcome", "Used in"], [[f"{L_ehe(e)} {EHE[e][0]}", f"[Read](learn/{render.slug(CHAP[wk_of[e]['wk']])}.md)", f"[{wk_of[e]['wk']}](weeks.md#week-{wk_of[e]['wk']})", L_sub(MODULES[wk_of[e]['mod'] - 1]), L_task(MODULES[wk_of[e]['mod'] - 1], "tasks/")] for e in EHE])}

Each chapter is a short version and links to the pages of the [book](book.md). The label of a module opens its exercises.

Passing EC-Council exam 112-52 after week 16 is a goal of this course. It does not count for the course grade. Practise with the [mock exam](learn/exam.md).

This site belongs to the course. It is not made or approved by EC-Council, and the book itself is not published here. Ethical Hacking Essentials is a name of EC-Council.

## Added to EHE

{table(["Topic", "When", "Why"], [list(s) for s in supp])}

## How attack topics are taught

Students learn how an attack works so that they can recognise, analyse and stop it. Evidence is prepared and fictional. The assignments and [practice tasks](practice/index.md) are about finding, closing and proving. None of them asks students to attack a system. Links to the *attack side* are optional, and use practice targets on the student's own laptop. See [Lab and ethics rules](ethics.md).
""")

# ------------------------------------------------------------------ tasks
page("tasks/index.md", f"""
# Assignments

The course has exactly four assignments. Each one measures one Sub-CPMK, counts for 25% and has its own AI level.

{table(["Assignment", "Outcome", "What you hand in", "Assessed", "AI level"], [[f"{L_task(m, '')}<br>**{m['task']}**", f"{L_sub(m)}<br>{L_bloom(m['level'])}", dots(m["outputs"]), f"Week {m['weeks'][1]}", L_ai(m["ai"])] for m in MODULES])}

## One story in four steps

{table(["Step", "Question of the owner", "What the next step uses"], [
  [L_task(MODULES[0], ""), "What do we have and what must we protect?", "Network map and asset table"],
  [L_task(MODULES[1], ""), "What threatens us, and what comes first?", "Risk register"],
  [L_task(MODULES[2], ""), "What happened last night?", "Findings and most urgent risk"],
  [L_task(MODULES[3], ""), "Can you fix it, and prove it?", "–"]])}

If an earlier assignment was weak, you may start the next one from the model map or register that the lecturer provides. One bad result does not follow you through the semester.

## What is graded

{table(["Indicator", "AFL-1", "AFL-2", "AFL-3", "ALP", "Final grade"], [[L_ind(i, True)] + [next((f"{c['w']}%" for c in m["criteria"] if c["ind"] == i), "–") for m in MODULES] + [f"**{INDV[i]:g}%**"] for i in IND_ORDER])}

Percentages under an assignment are weights within that assignment.
""")

for m in MODULES:
    up = "../"
    rub = table(["Criterion"] + [f"{lbl('band ' + b, b)} {r}" for b, r in BANDS],
                [[f"{L_ind(c['ind'])}<br>**{c['name']}**<br>{c['w']}%"] + [c[b] for b, _ in BANDS] for c in m["criteria"]])
    actd = "\n\n".join(f"""??? note "Week {a['wk']} · {a['name']}"
    {lbl('kind', a['kind'])} {a['goal']}

{chr(10).join(f'    {i}. {s}' for i, s in enumerate(a['steps'], 1))}

    **Evidence:** {a['ev']}

    **Why it helps:**

{chr(10).join(f'    - {L_crit(k)}: {why}' for k, why in a['links'].items())}""" for a in m["activities"])
    title_ai = AIL[m["ai"]][0]
    page(f"tasks/{m['slug']}.md", f"""
# {m['name']} · {m['task']}

{L_task(m)} {L_sub(m)} {L_bloom(m['level'])} {" ".join(L_ind(c['ind']) for c in m['criteria'])} {L_ai(m['ai'])}

**Weeks {m['weeks'][0]}–{m['weeks'][1]} · individual · 25% of the final grade · assessed in week {m['weeks'][1]}**

## Situation

{m['situation']}

**Your work answers:**

{ul(m['questions'])}

## Outcome you show

{m['sub']}

## Steps

{ol(m['steps'])}

## What you hand in

{ul(m['outputs'])}

{table(["Part", "Pages"], [list(r) for r in m['report']])}

## AI criteria

{L_ai(m['ai'])} **{title_ai}.** {AIL[m['ai']][1]}

{m['ai_why']}

{table(["Question", "Rule for " + m['name']], [["You may use AI for", dots(m['ai_yes'])], ["Not allowed", dots(m['ai_no'])], ["Evidence you give", m['ai_evidence']], ["How it is checked", m['ai_verify']],
   ["If the rule is broken", m["ai_break"]]])}

This is a condition for grading, not a rubric score: it is met or not met. General rules are on the [AI use](../ai.md) page.

## Rubric

Mastery is band {lbl('band B', 'B')}, a score of 70 or more.

{rub}

## Why these criteria

{table(["Criterion", "Why it measures the CPL", "Where the evidence is"], [[L_crit(c["id"]), c["why"], c["where"]] for c in m["criteria"]])}

## Activities

These class activities prepare you for the assignment. Their results go into it.

{task_sankey(m)}

{actd}

## Check before you submit

{chr(10).join('- [ ] ' + x for x in m['check'])}
""")

# ------------------------------------------------------------------ AI
used = {}
for m in MODULES:
    used.setdefault(m["ai"], []).append(L_task(m, "tasks/"))
page("ai.md", f"""
# AI use

Every assignment has one AI level. The levels follow the university guideline ({AI_GUIDE}), which is based on Perkins et al. (2024). Each level includes the uses of the levels below it.

{table(["Level", "Name", "Meaning", "Used in"], [[L_ai(n), name, d, " ".join(used.get(n, ["–"]))] for n, name, d in AI_LEVELS])}

Level 5 is not used, because each outcome of this course must be shown by the student.

## AI criteria per assignment

{table(["Assignment", "Level", "Why this level", "Evidence", "How it is checked"], [[L_task(m, "tasks/"), L_ai(m["ai"]), m["ai_why"], m["ai_evidence"], m["ai_verify"]] for m in MODULES])}

## Rules for all assignments

{ol([r.replace("ai.md#", "#") for r in AI_RULES])}

For AFL-2, the AI threat list is required and labelled in Appendix A. The detector check covers the report body, not that appendix.

## AI use record

Copy this table to the end of your report.

{table(["Tool and date", "What I asked", "What I used it for", "What I changed or rejected", "How I checked it"], [["*Example: chatbot, 12 March*", "*Suggest five headings for a security brief*", "*Outline only*", "*Removed two headings that did not fit a coffee shop*", "*Compared with the AFL-1 questions*"]])}

## How the lecturer uses AI

Scores are decided by the lecturer with the rubric. If AI is used to help prepare feedback, students are told, and the lecturer checks the result.
""")

# ------------------------------------------------------------------ cases
page("cases.md", f"""
# Case cards

In week 1 you receive one fictional business. You keep it for all four assignments. Each card has several versions with different devices and evidence, so two students with the same business do not have the same answer.

{table(["Business", "Type", "Connected to the network", "Important data", "First thing you notice"], [list(c) for c in CASES])}

## What you receive

{table(["Assignment", "Material", "When"], [
  [L_task(MODULES[0], "tasks/"), "Case card: staff, devices, rooms, services and data", "Week 1"],
  [L_task(MODULES[1], "tasks/"), "Evidence pack: messages, account list, device symptoms", "Week 5"],
  [L_task(MODULES[2], "tasks/"), "Evidence pack: packet capture, web log, wireless log, device list", "Week 9"],
  [L_task(MODULES[3], "tasks/"), "Lab network, and an incident card in week 16", "Week 13"]])}

All businesses, people and evidence are fictional. Evidence packs are shared in e-Learn.
""")

# ------------------------------------------------------------------ ethics
page("ethics.md", f"""
# Lab and ethics rules

You learn how attacks work in order to defend. The same action can be training in the lab and a crime outside it.

## Rules

1. Work only in the class lab network, on your own [practice computer](practice/index.md), on the prepared files, and in the simulations and handouts linked on this site.
2. Never test, scan or capture traffic on the campus network, a classmate's device, a company or a public website.
3. Written permission comes before any security test, in class and in your career.
4. Do not bring real malware to class. Malware topics use harmless, prepared evidence.
5. Use only fictional data. Do not enter your own passwords in exercises.
6. If you find a real weakness by accident, stop, do not look further, and tell the lecturer.
7. Put the lab back in its starting state when you finish. On your own practice computer, go back to the snapshot.

Breaking rule 1, 2 or 4 stops your lab access and is handled under the university code of conduct.

## Legal background

{table(["Law", "Relevant for"], [["Law No. 11 of 2008 on Electronic Information and Transactions (UU ITE), last amended by Law No. 1 of 2024", "Access without right, interception, and interference with systems or data"],
  ["Law No. 27 of 2022 on Personal Data Protection (UU PDP)", "Duties of a business that stores personal data, including notification after a breach"]])}

This page is a summary for students and not legal advice.

## Agreement

In week 1 every student confirms: *"I will use what I learn only where I have written permission."*
""")

# ------------------------------------------------------------------ OBE alignment
chain = []
for m in MODULES:
    chain.append([CPMK_PARTS[m["part"]], f"{L_sub(m)}<br>{L_bloom(m['level'])}", " ".join(L_ehe(e, False) for w in WEEKS if w["mod"] == m["no"] for e in w["ehe"]),
                  L_task(m, "tasks/"), "<br>".join(L_crit(c["id"]) for c in m["criteria"])])
matrix = []
for n in CPL_ORDER:
    row = [L_cpl(n, True)]
    for m in MODULES:
        row.append(f"{sum(share(m, c) for c in m['criteria'] if cpl_of(c['ind']) == n):g}%" if any(cpl_of(c["ind"]) == n for c in m["criteria"]) else "–")
    matrix.append(row + [f"**{CPLV[n]:g}%**"])
matrix.append(["**Total**"] + [f"{m['weight']}%" for m in MODULES] + ["**100%**"])
chk = run()
page("obe.md", f"""
# OBE alignment

The course was designed backwards: first the graduate outcomes, then the course outcome, then the proof we need, and only then the topics and activities.

{overview_sankey()}

## From CPMK to evidence

{table(["Part of the CPMK", "Sub-CPMK", "Topics", "Assignment", "Criteria and CPL indicators"], chain)}

## CPL by assignment

Share of the final grade. Every CPL is measured in at least two assignments.

{table(["CPL", "AFL-1", "AFL-2", "AFL-3", "ALP", "Total"], matrix)}

## Outcome, activity and assessment match

{table(["Sub-CPMK", "The outcome says", "In class students", "The assignment asks"], [
 [L_sub(MODULES[0]), "explain", "explain principles to a classmate and an owner", "a brief that explains the principles for the case"],
 [L_sub(MODULES[1]), "analyse", "link evidence to threats and test an AI list", "an analysis with evidence and reasoned ratings"],
 [L_sub(MODULES[2]), "analyse", "read captures and logs, and test explanations", "an investigation from unseen evidence"],
 [L_sub(MODULES[3]), "apply", "configure, test and correct a lab network", "the same skills on a new incident"]])}

## Practised before assessed

{week_timeline()}

## Automatic checks

The site is built from one source file set. It is published only if these {len(chk)} checks pass.

{table(["Check", "Result"], [[n, "Pass"] for n, ok, d in chk])}
""")

# ------------------------------------------------------------------ attainment
def parts(n):
    return [(m, c) for m, c in CRIT.values() if cpl_of(c["ind"]) == n]


EX = {"a1idea": 78, "a1info": 74, "a1init": 80, "a2anal": 68, "a2risk": 72, "a2crit": 75, "a3anal": 70, "a3crit": 64, "a3risk": 73, "a4dec": 82, "a4info": 76, "a4init": 70}
ex_task = {m["no"]: sum(EX[c["id"]] * c["w"] / 100 for c in m["criteria"]) for m in MODULES}
ex_cpl = {n: sum(EX[c["id"]] * share(m, c) for m, c in parts(n)) / CPLV[n] for n in CPL_ORDER}
ex_final = sum(ex_task[m["no"]] * m["weight"] / 100 for m in MODULES)
page("attainment.md", f"""
# Attainment and improvement

OBE is complete only when attainment is measured and the result is used. This page defines how.

## What is measured

{table(["Level", "Calculated from", "Reached when"], [
 ["Sub-CPMK", "Score of its assignment", "Student score is 70 or more"],
 ["CPMK", "Average of the four assignments, by weight", "Student score is 70 or more, and each Sub-CPMK is 70 or more"],
 ["CPL in this course", "Scores of all criteria that measure the CPL, by their share of the grade", "Student score is 70 or more"],
 ["Class target", "Share of students who reach the outcome", "At least 75% of students (proposed target)"]])}

## Formula per CPL

{table(["CPL", "Criteria and weight", "Divide by"], [[L_cpl(n), "<br>".join(f"{m['name']} {c['name']} × {share(m, c):g}" for m, c in parts(n)), f"{CPLV[n]:g}"] for n in CPL_ORDER])}

## Worked example

One fictional student.

{table(["Assignment", "Scores per criterion", "Assignment score"], [[L_task(m), ", ".join(f"{c['name']} {EX[c['id']]}" for c in m["criteria"]), f"{ex_task[m['no']]:.1f}"] for m in MODULES])}

{table(["Result", "Score", "Reached"], [[L_cpl(n, True), f"{ex_cpl[n]:.1f}", "Yes" if ex_cpl[n] >= 70 else "No"] for n in CPL_ORDER] + [["Final grade", f"{ex_final:.1f}", "Yes" if ex_final >= 70 else "No"]])}

The student passes. The scores still show one thing to work on: testing a conclusion ({EX['a3crit']} in AFL-3). A single final grade would hide this.

## Improvement cycle

{table(["Step", "PPEPP", "What happens in this course", "When"], [
 ["Plan", "Penetapan", "Outcomes, rubrics, AI levels and target are set", "Before week 1"],
 ["Do", "Pelaksanaan", "Teaching, check-ins and assessment as planned", "Weeks 1 to 16"],
 ["Check", "Evaluasi", "Attainment per Sub-CPMK and CPL is compared with the target; survey and workload are read", "After each assignment and after week 16"],
 ["Act", "Pengendalian", "Causes are found. Students below 70 get feedback and one resubmission", "Within two weeks of feedback"],
 ["Improve", "Peningkatan", "Changes for the next class are decided and their effect is checked", "Before the next semester"]])}

## Improvement record

Filled in after the semester. No results exist yet, because the first class with this plan has not finished.

{table(["Outcome", "Target", "Result", "Cause", "Change", "Responsible and date", "Effect next time"], [[L_sub(m), "75%", "", "", "", "", ""] for m in MODULES])}
""")

# ------------------------------------------------------------------ module description (ASIIN fields)
h = hours()
contact = HOURS["session"] * 16 / 60
def kb(m): return f"{L_sub(m)} {m['title']}"
page("module.md", f"""
# Module description

One page with the fields that ASIIN expects in a module handbook.

{table(["Field", "Content"], [
 ["Module title", f"{COURSE['nama']} ({COURSE['nama_id']}), {COURSE['kode']}"],
 ["Semester", "4, offered in the even semester"],
 ["Responsible person and lecturer", COURSE["dosen"]],
 ["Language", "Course material in English. Discussion and student work in Indonesian or English"],
 ["Relation to the curriculum", COURSE["prodi"] + ", Curriculum 2025"],
 ["Teaching method", "Case-based and flipped learning, class activities, lab practice"],
 ["Workload", f"{h:g} hours: {contact:g} in class, {h - contact:g} self-study including assessment preparation"],
 ["Credits", f"3 sks (minimum 135 hours). Indicative {h / 30:.1f} to {h / 25:.1f} ECTS at 25 to 30 hours per credit"],
 ["Admission requirements", "None set for this module. Recommended: Computer Networks (ISB02503303)"],
 ["Intended learning outcomes", "**Knowledge:** students know the principles of network security, types of attack and legal limits.<br>**Skills:** students can analyse threats and attack evidence, rate risk, and configure and verify security controls.<br>**Competences:** students can judge information critically, including AI output, adapt to a new incident and justify a responsible decision."],
 ["Content and weight", "<br>".join(f"{m['title']}: {m['weight']}%" for m in MODULES)],
 ["Forms of examination", "<br>".join(f"{m['name']} {m['task']}: week {m['weeks'][1]}, {m['weight']}%" for m in MODULES)],
 ["Module mark", "Weighted average of the four assignments. Mastery at 70. One resubmission per assignment below 70, maximum score 70"],
 ["Media", "EHE v2, browser exercises, Wireshark, MikroTik lab, e-Learn"],
 ["Reading list", "See [references](rps.md#references)"],
 ["Last amendment", COURSE["revisi"]]])}

## Workload per phase

{table(["Phase", "Minutes per week", "Hours in 16 weeks"], [["Before class: chapter and exercises", HOURS["pre"], f"{HOURS['pre'] * 16 / 60:g}"], ["In class", HOURS["session"], f"{contact:g}"], ["After class: assignment", HOURS["after"], f"{HOURS['after'] * 16 / 60:g}"], ["**Total**", f"**{sum(HOURS.values())}**", f"**{h:g}**"]])}
""")

# ------------------------------------------------------------------ accreditation
def st(s): return lbl("st " + accred.STATUS[s][1], accred.STATUS[s][0])
def refs(ks): return ", ".join(accred.P[k] for k in ks) or "–"
n_all = [r[-1] for r in accred.ASIIN + accred.IABEE + accred.LAM]
page("accreditation.md", f"""
# Accreditation evidence

This page shows where each accreditation criterion can be found in the course. It covers one course. Accreditation itself is decided for the whole study programme.

{table(["Status", "Meaning", "Criteria"], [[st("ready"), "The design is complete and visible on this site", n_all.count("ready")], [st("semester"), "The method is defined. Proof is created while the class runs", n_all.count("semester")], [st("programme"), "Shown by the programme. This course gives a part", n_all.count("programme")]])}

!!! note "What can be said today"
    The course **is designed according to OBE**: outcomes, activities and assessment are connected and can be checked. That it is **implemented** can be shown after the semester, with scores, samples and an improvement record.

## LAM INFOKOM and national standards

{table(["Source", "What it asks", "In this course", "Where", "Status"], [[a, b, c, refs(d), st(s)] for a, b, c, d, s in accred.LAM])}

## IABEE, computing programmes (2025)

{table(["Criterion", "In this course", "Where", "Status"], [[a, b, refs(d), st(s)] for a, b, d, s in accred.IABEE])}

Communication (1.2.c) and teamwork (1.2.e) are practised in class but not measured here, so this course does not claim them. The link to IABEE outcomes is a course-level proposal; the programme decides the official mapping.

## ASIIN, General Criteria (2026)

{table(["Criterion", "What it asks", "In this course", "Where", "Status"], [[a, b, c, refs(d), st(s)] for a, b, c, d, s in accred.ASIIN])}

## Evidence to collect

{chr(10).join(f"**{t}**{chr(10)}{chr(10)}" + chr(10).join("- [ ] " + x for x in xs) + chr(10) for t, xs in accred.EVIDENCE)}

## Sources

{ul(accred.SOURCES)}

Criteria are summarised in our own words. Use the original documents for a formal self-evaluation.
""")
print("ok", len([1 for _, _, f in os.walk(DOCS) for x in f if x.endswith(".md")]), "pages")
