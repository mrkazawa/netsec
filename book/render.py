# -*- coding: utf-8 -*-
"""Turn a chapter into Markdown with inline drawings and interactives."""
import html, json, os, re
from chapters_a import CH_A
from chapters_b import CH_B
from scenes import FIG, HERO

CHAPTERS = CH_A + CH_B
EXAM = {int(k): v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "exam.json"), encoding="utf-8")).items()}
TOC = {int(k): v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "toc.json"), encoding="utf-8")).items()}
BOOK_PAGES = 978
MOD_START = {1: 13, 2: 90, 3: 142, 4: 232, 5: 336, 6: 370, 7: 439, 8: 521, 9: 622, 10: 684, 11: 797, 12: 884}


HOME = {1: 1, 2: 2, 4: 3, 3: 5, 5: 6, 6: 7, 7: 9, 8: 10, 9: 11, 10: 11, 11: 13, 12: 14}  # EHE module -> the week that teaches it


def taught(m, p):
    """The week that teaches this page. Cryptography (module 1) waits until week 14, CVSS and CVE (module 4) until week 5."""
    return 14 if m == 1 and 52 <= p <= 64 else 5 if m == 4 and 279 <= p <= 285 else HOME[m]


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
    rows = {}
    for p in sorted(sec["more"]):
        rows.setdefault(TOC[p][0], []).append(p)
    num = lambda ps: f"p. {ps[0]}" if len(ps) == 1 else f"p. {ps[0]}–{ps[-1]}" if ps[-1] - ps[0] == len(ps) - 1 else "p. " + ", ".join(map(str, ps))
    a = "".join(f'<li><a href="../book/#p={ps[0]}" target="ehe-book"><span class="pg">{num(ps)}</span>{html.escape(t)}</a></li>' for t, ps in rows.items())
    a += "".join(f'<li><a href="{u}" target="_blank" rel="noopener"><span class="pg">web</span>{t}</a></li>' for t, u in sec.get("links", []))
    return f'<div class="more"><span class="more-t">More in the EHE book</span><ul>{a}</ul></div>'


def words(wk):
    li = "".join(f'<li><b>{html.escape(t["t"])}</b><span class="m">{html.escape(t["m"])}</span><a href="../book/#p={t["p"]}" target="ehe-book">p. {t["p"]}</a></li>' for m in EXAM for t in EXAM[m]["terms"] if taught(m, t["p"]) == wk)
    return f'<div class="words"><div class="bar"></div><ul>{li}</ul></div>'


def bank(weeks): return [[q["q"], q["o"], q["why"], q["p"], m] for m in EXAM for q in EXAM[m]["questions"] if taught(m, q["p"]) in weeks]


def practice(items, n): return widget(dict(t="practice", n=n, base="../../book/", bank=items))


def own(c):
    """The chapter's own questions, with the right option first, as in the bank."""
    return [[q, [o[r]] + [x for i, x in enumerate(o) if i != r], why, 0, 0] for q, o, r, why in c["quiz"]]


def review(week, module, labels, before, scene_svg):
    """Page for an assessment week: what is assessed, what to be able to do, and a mixed quiz. No new material."""
    last = week["wk"] == 16
    items = bank(range(1, 17) if last else [w["wk"] for w in before])
    mods = sorted({q[4] for q in items})
    return "\n\n".join([
        f"# Week {week['wk']} · {week['topic']}", labels, f'<p class="lead">{week["lead"]}</p>', scene(scene_svg),
        "## This week",
        "\n".join(f"- {x}" for x in week["session"]) + f"\n\n**Before class:** {week['pre'][0][0].lower() + week['pre'][0][1:]}. [Open the assignment](../tasks/{module['slug']}.md)",
        "## Can you do this?",
        "Tick them off in your head. If one is difficult, open that chapter again.\n\n" + "\n".join(f"- [Week {w['wk']}]({slug(w)}.md): {w['goal'][0].lower() + w['goal'][1:]}" for w in before),
        "## Review quiz",
        ("Questions from all twelve EHE modules. For a full attempt with a clock, take the [mock exam](exam.md)." if last else
         f"Mixed questions from EHE modules {', '.join(map(str, mods[:-1]))} and {mods[-1]}.") + " Practice only, no grade.",
        practice(items, 20)])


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
    if week["ehe"]:
        out.append("## Words for the exam")
        out.append("More names from the book. Hide the meanings and test yourself.")
        out.append(words(c["wk"]))
    out.append("## Check yourself")
    out.append("Practice only: no grade, and nothing is stored." + (" The questions are written from the EHE book, in the style of the exam." if week["ehe"] else ""))
    out.append(practice(bank([c["wk"]]) + own(c), 10))
    out.append(f"## Take it to {module['name']}")
    out.append(c["use"] + f" [Open the assignment](../tasks/{module['slug']}.md)")
    return "\n\n".join(out)
