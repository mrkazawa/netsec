# -*- coding: utf-8 -*-
"""Turn a chapter into Markdown with inline drawings and interactives."""
import html, json, os, re, sys
from chapters_a import CH_A
from chapters_b import CH_B
from scenes import FIG, HERO
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "labs"))
from labs import LABS, ATTACK, RANGE_H

CHAPTERS = CH_A + CH_B
LAB = {x["wk"]: x for x in LABS}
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


def word_list(ts):
    li = "".join(f'<li><b>{html.escape(t["t"])}</b><span class="m">{html.escape(t["m"])}</span><a href="../book/#p={t["p"]}" target="ehe-book">p. {t["p"]}</a></li>' for t in ts)
    return f'<div class="words"><div class="bar"></div><ul>{li}</ul></div>'


def words(wk): return word_list([t for m in EXAM for t in EXAM[m]["terms"] if taught(m, t["p"]) == wk])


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


def fence(s, lang="text"): return f"```{lang}\n{s}\n```"


def step(s):
    """One step of a practice task. Opening an editor gets its own block, so nobody pastes commands into the editor."""
    out, block = [s["t"]], []
    for x in s.get("cmd", "").splitlines():
        if x.startswith("nano ") or (block and block[-1].startswith("nano ")):
            out += [fence("\n".join(block))] if block else []
            block = []
        block.append(x)
    if block: out.append(fence("\n".join(block)))
    out += [fence(f, "text") for f, _ in s.get("flt", [])]
    if s.get("see"): out.append("**You should see:** " + s["see"])
    return "\n\n".join(out)


def attack(wk):
    return ", ".join(f"[{t}]({RANGE_H}{u})" for t, u in ATTACK.get(wk, []))


def practice_page(x, week, module, labels):
    pad = lambda t: t.replace("\n", "\n    ").replace("\n    \n", "\n\n")
    out = [f"# Practice {x['wk']} · {x['title']}", labels, f'<p class="lead">{x["goal"]}</p>',
           f"**Time:** {x['min']} minutes, part of the 180 minutes after class. No grade.<br>**You need:** your [practice computer](index.md#set-up-once), in the folder `netsec-practice`." + (f" {x['need']}." if x.get("need") else "")]
    if x["wk"] in (13, 14, 15):
        out.append(scene(FIG["net"]().svg(), [("Guest", "10.10.10.10. Wants only the internet."), ("Staff", "10.10.20.10 is the cashier, 10.10.20.5 is the owner."), ("Server", "10.10.30.10. Order system on port 80, management page on port 8080."), ("Router", "Every connection between the zones passes here. Your rules decide.")]))
    out += ["## Steps", "\n\n".join(f"{i}.  {pad(step(s))}" for i, s in enumerate(x["steps"], 1))]
    if x.get("answer"):
        a = x["answer"]
        out.append('??? note "Compare with a solution"\n    Try it yourself first.\n\n    ' + pad(fence(re.sub(r"(?m)^    ", "", a.split("\n\n")[0]), "text") + "".join("\n\n" + t for t in a.split("\n\n")[1:]) if a.startswith("    ") else a))
    out += ["## Keep as evidence", x["save"] + " " + x["use"] + f" [Open {module['name']}](../tasks/{module['slug']}.md)",
            "## Check yourself", practice([[q.replace("`", ""), o, why.replace("`", ""), 0, 0] for q, o, why in x["quiz"]], len(x["quiz"]))]
    if attack(x["wk"]):
        out += ["## The attack side, if you want to see it", f"{attack(x['wk'])}, from the Ethical Hacking course. Optional. Use only the practice targets that the handout starts on your own laptop, and read its [rules of engagement]({RANGE_H}setup/) first. Afterwards write down how you would notice and stop it."]
    out.append(more(dict(more=x["pages"])))
    return "\n\n".join(out)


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
    lab = LAB[c["wk"]]
    from exercises import chapter_line
    out.append("## Practise it")
    out.append(chapter_line(c["wk"]))
    out.append(f"**On your own practice computer** · {lab['title']}, {lab['min']} minutes. {lab['goal']} [Start the practice](../practice/{slug(c)}.md)")
    out.append(f"## Take it to {module['name']}")
    out.append(c["use"] + f" [Open the assignment](../tasks/{module['slug']}.md)")
    return "\n\n".join(out)
