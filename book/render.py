# -*- coding: utf-8 -*-
"""Turn a chapter into Markdown with inline drawings and interactives."""
import html, json, os, re
from chapters_a import CH_A
from chapters_b import CH_B
from scenes import FIG, HERO

CHAPTERS = CH_A + CH_B
TOC = {int(k): v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "toc.json"), encoding="utf-8")).items()}
BOOK_PAGES = 978
MOD_START = {1: 13, 2: 90, 3: 142, 4: 232, 5: 336, 6: 370, 7: 439, 8: 521, 9: 622, 10: 684, 11: 797, 12: 884}


def slug(c): return f"week-{c['wk']:02d}"


def inline(s):
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"\*(.+?)\*", r"<i>\1</i>", s)


def keys(items):
    return '<ol class="keys">' + "".join(f'<li data-n="{i}"><span class="n">{i}</span><span><b>{a}</b> {b}</span></li>' for i, (a, b) in enumerate(items, 1)) + "</ol>"


def scene(svg, items=None):
    w, h = map(int, re.search(r'viewBox="\S+ \S+ (\d+) (\d+)"', svg).groups())
    return f'<figure class="scene{(" wide" if w / h > 1.2 else " side") if items else ""}"><div class="sheet">{svg}</div>{keys(items) if items else ""}</figure>'


def widget(w, svg=""):
    data = html.escape(json.dumps(w, ensure_ascii=False), quote=True)
    return f'<div class="w w-{w["t"]}" data-w="{data}">{f"""<div class="sheet">{svg}</div>""" if svg else ""}<noscript>This part needs JavaScript.</noscript></div>'


def more(sec):
    a = "".join(f'<li><a href="../book/#p={p}" target="ehe-book"><span class="pg">p. {p}</span>{html.escape(TOC[p][0])}</a></li>' for p in sec["more"])
    a += "".join(f'<li><a href="{u}" target="_blank" rel="noopener"><span class="pg">web</span>{t}</a></li>' for t, u in sec.get("links", []))
    return f'<div class="more"><span class="more-t">More in the EHE book</span><ul>{a}</ul></div>'


def chapter(c, week, module, labels):
    out = [f"# Week {c['wk']} · {week['topic']}", labels, f'<p class="lead">{c["lead"]}</p>']
    if c["look"]:
        out.append(f'<p class="place">{c["place"]}</p>')
        out.append(scene(HERO[c["wk"]]().svg(), c["look"]))
    for s in c["secs"]:
        out.append(f"## {s['title']}")
        out.append(s["body"])
        svg = (HERO[c["wk"]] if s.get("fig") == "hero" else FIG[s["fig"]])().svg() if s.get("fig") else ""
        if svg and not s.get("bare"):
            out.append(scene(svg, s["keys"]))
        if s.get("w"):
            out.append(widget(s["w"], svg if s.get("bare") else ""))
        if s.get("after"):
            out.append(s["after"])
        out.append(more(s))
    out.append("## Check yourself")
    out.append("Three questions, no score is stored.")
    out.append(widget(dict(t="quiz", items=c["quiz"])))
    out.append(f"## Take it to {module['name']}")
    out.append(c["use"] + f" [Open the assignment](../tasks/{module['slug']}.md)")
    return "\n\n".join(out)
