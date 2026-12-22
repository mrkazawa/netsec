# -*- coding: utf-8 -*-
"""Browser exercises: one page per learning week. The content came from the older Ethical Hacking course site of the same lecturer."""
import html, json, os, re
from icons import sheet
import render

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RANGE = {int(k): v for k, v in json.load(open(os.path.join(ROOT, "range", "range.json"), encoding="utf-8")).items()}
MORE = {int(k): v for k, v in json.load(open(os.path.join(HERE, "more.json"), encoding="utf-8")).items()}
JS = os.path.join(ROOT, "docs", "assets", "range")
KIND = {"try": ("Try it", "Simulations. Everything happens inside this page: nothing is sent, and no real system is touched.", "simulation"),
        "watch": ("Watch it step by step", "Press *Step* and read what happens.", "step by step"),
        "sort": ("Sort and order", "Click a card, then click where it belongs.", "sort"),
        "order": ("Sort and order", "", "put in order"),
        "decide": ("Decide", "A short story. Every choice has a result.", "story")}


def data(wk):
    s = open(os.path.join(JS, f"week-{wk:02d}.js"), encoding="utf-8").read()
    return json.loads(s[s.index("{"):s.rindex("}") + 1].replace("<\\/", "</"))


def icons(wk):
    got = {n["icon"] for d in data(wk).values() for v in [d, *d.get("variants", [])] if isinstance(v.get("nodes"), list) for n in v["nodes"]}
    w = {i["w"] for i in RANGE[wk]["items"]}
    if "nmap" in w: got |= {"laptop", "server"}
    if "botnet" in w: got |= {"camera", "box", "router", "tv", "bulb", "lock", "tank"}
    return sorted(got)


def bank(weeks): return [[q["q"], q["o"], q["why"], q["p"], m] for m in MORE for q in MORE[m]["questions"] if render.taught(m, q["p"]) in weeks]
def terms(wk): return [t for m in MORE for t in MORE[m]["terms"] if render.taught(m, t["p"]) == wk]


def item(i, first):
    shows = f'<details class="shows"><summary>What this shows</summary><ul>{"".join(f"<li>{x}</li>" for x in i["why"])}</ul></details>' if i["why"] else ""
    return (f'<details class="ex" id="{i["id"]}"{" open" if first else ""}><summary><span class="tick"></span><span class="nm">{html.escape(i["t"])}</span><span class="kd">{KIND[i["k"]][2]}</span></summary>'
            f'<div data-widget="{i["w"]}" data-id="{i["id"]}"><noscript>This part needs JavaScript.</noscript></div>{shows}</details>')


def exercise_page(week, module, labels):
    wk = week["wk"]
    r = RANGE[wk]
    slug = f"week-{wk:02d}"
    ids = " ".join(i["id"] for i in r["items"])
    out = [f"# Exercises {wk} · {week['topic']}", labels,
           f'<p class="lead">Short exercises in the browser, for before class. You need nothing but this page. No grade. Finished here: <b data-count="{ids}">0 of {len(r["items"])}</b>.</p>',
           f"Read the [chapter of week {wk}](../learn/{slug}.md) first.", sheet(icons(wk)) if icons(wk) else ""]
    seen = []
    for n, i in enumerate(r["items"]):
        t, intro, _ = KIND[i["k"]]
        if t not in seen:
            seen.append(t)
            out += [f"## {t}", intro or "Click a card, then click where it belongs."]
        out.append(item(i, n == 0))
    if bank([wk]):
        out += ["## More questions", "Short questions on facts and names from the book. The questions in the chapter ask you to apply them.", render.practice(bank([wk]), 10)]
    if terms(wk):
        out += ["## More words", "Hide the meanings and test yourself.", render.word_list(terms(wk))]
    files = ["core.js", *(["hash.js"] if any("m01" in j or "m05" in j for j in r["js"]) else []), "widgets.js", *r["js"], f"{slug}.js"]
    out.append("".join(f'<script src="../assets/range/{f}" defer></script>' for f in files))
    return "\n\n".join(x for x in out if x)


def chapter_line(wk):
    r = RANGE[wk]["items"]
    first = [i["t"] for i in r if i["k"] == "try"][:2] or [i["t"] for i in r][:2]
    return f"**In the browser** · {len(r)} short exercises, for example *{first[0]}*" + (f" and *{first[1]}*" if len(first) > 1 else "") + f". [Open the exercises](../exercises/week-{wk:02d}.md)"
