# -*- coding: utf-8 -*-
"""Automated OBE checks on the lesson plan sources. Run: python rps/check.py (also run in CI before publishing)."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data import *            # noqa: E402,F403
from modules import MODULES   # noqa: E402
from weeks import WEEKS, HOURS  # noqa: E402

CRIT = {c["id"]: (m, c) for m in MODULES for c in m["criteria"]}


def share(m, c):
    """Percent of the final grade carried by one criterion."""
    return m["weight"] * c["w"] / 100


def contributions():
    cpl, ind = {}, {}
    for m, c in CRIT.values():
        ind[c["ind"]] = ind.get(c["ind"], 0) + share(m, c)
        n = IND[c["ind"]][0]
        cpl[n] = cpl.get(n, 0) + share(m, c)
    return cpl, ind


def acts(wk):
    return [a for m in MODULES for a in m["activities"] if a["wk"] == wk]


def hours():
    return sum(HOURS.values()) * len(WEEKS) / 60


# Topics named in the module content of the lesson plan, by the week that teaches them
TOPICS = {
    1: ["confidentiality", "integrity", "availability", "authentication", "authorization", "accounting", "risk", "defence in depth", "zero trust", "firewall", "law", "standard"],
    2: ["black hat", "white hat", "kill chain", "tactic", "technique", "indicator of compromise"],
    3: ["reconnaissance", "scanning", "gaining access", "maintaining access", "clearing tracks"],
    5: ["virus", "worm", "trojan", "ransomware", "spyware", "botnet", "signs", "CVSS"],
    6: ["active online", "offline", "hash", "salt", "multi-factor", "AI"],
    7: ["social engineering", "phishing", "insider", "identity theft"],
    9: ["sniff", "spoofing", "denial of service", "session hijacking", "capture"],
    10: ["web server", "OWASP Top 10", "injection", "log"],
    11: ["evil twin", "WPA3", "bluetooth", "phone", "IoT", "operational technology", "alert"],
    13: ["cloud", "provider", "least privilege", "segmentation", "hardening"],
    14: ["black box", "scope", "report", "firewall rules", "encryption", "VPN"],
    15: ["log", "detection", "incident", "contain", "recover", "prove"],
}


def run():
    R = []
    def t(name, ok, detail=""):
        R.append((name, bool(ok), detail))
    cpl, ind = contributions()
    t("The course uses exactly the CPL assigned in the curriculum (CPL-2, CPL-3, CPL-6)", set(CPL) == {2, 3, 6} and set(cpl) == set(CPL))
    t("Every CPL is measured in at least two assignments",
      all(len({m["name"] for m, c in CRIT.values() if IND[c["ind"]][0] == n}) >= 2 for n in CPL))
    t("Every listed indicator is measured by at least one criterion", set(ind) == set(IND))
    t("The four Sub-CPMK together cover every part of the CPMK", {m["part"] for m in MODULES} == set(CPMK_PARTS))
    t("Each Sub-CPMK has one observable verb that fits its Bloom level",
      all(m["sub"].startswith(f"Students are able to {m['verb']} ") and {"explain": 2, "apply": 3, "analyse": 4}[m["verb"]] == m["level"] for m in MODULES))
    t("Each Sub-CPMK fits the 300-character limit in CEdX", all(len(m["sub"]) <= 300 for m in MODULES), str([len(m["sub"]) for m in MODULES]))
    t("There are exactly four assignments, one per Sub-CPMK", [m["name"] for m in MODULES] == ["AFL-1", "AFL-2", "AFL-3", "ALP"])
    t("Assignment weights add up to 100%, and ALP is not above 25%", sum(m["weight"] for m in MODULES) == 100 and MODULES[-1]["weight"] <= 25)
    t("Assignment weight equals its share of the 16 weeks", all(m["weight"] == (m["weeks"][1] - m["weeks"][0] + 1) / 16 * 100 for m in MODULES))
    t("Rubric weights in each assignment add up to 100%", all(sum(c["w"] for c in m["criteria"]) == 100 for m in MODULES))
    t("Every criterion describes all four bands (D, C, B, A)", all(all(len(c[b]) > 20 for b in "DCBA") for _, c in CRIT.values()))
    t("Every criterion says why it measures its indicator and where the evidence is", all(c["why"] and c["where"] for _, c in CRIT.values()))
    t("Every criterion names its own CPL in the reason", all(f"CPL-{IND[c['ind']][0]}" in c["why"] for _, c in CRIT.values()))
    trained = {k: sorted({a["wk"] for a in m["activities"] if k in a["links"]}) for k, (m, c) in CRIT.items()}
    t("Every criterion is practised in at least two weeks before it is assessed",
      all(len(v) >= 2 and max(v) < CRIT[k][0]["weeks"][1] for k, v in trained.items()), str({k: v for k, v in trained.items() if len(v) < 2}))
    t("Every activity practises at least one criterion of its own assignment",
      all(a["links"] and all(CRIT[k][0] is m for k in a["links"]) and m["weeks"][0] <= a["wk"] < m["weeks"][1] for m in MODULES for a in m["activities"]))
    t("Each module has one feedback check-in before the assessment week",
      all([a["wk"] for a in m["activities"] if a["kind"] == "Check-in"] == [m["weeks"][1] - 1] for m in MODULES))
    t("Assessment weeks add no new material", all(not w["ehe"] and not acts(w["wk"]) for w in WEEKS if w.get("assess")))
    t("All 12 EHE v2 modules are taught, each once", sorted(e for w in WEEKS for e in w["ehe"]) == list(range(1, 13)))
    t("Every assignment has an AI level, allowed and forbidden uses, required evidence, a way to verify and a consequence",
      all(m["ai"] in {n for n, *_ in AI_LEVELS} and m["ai_yes"] and m["ai_no"] and m["ai_evidence"] and m["ai_verify"] and m["ai_break"] for m in MODULES))
    t("Workload is at least 45 hours per credit (sks)", hours() >= 45 * COURSE["sks"], f"{hours():g} h for {COURSE['sks']} sks")
    # chapters
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "book"))
    from render import CHAPTERS, TOC, BOOK_PAGES
    chap = {c["wk"]: c for c in CHAPTERS}
    t("Every learning week has one chapter, and assessment weeks add none",
      sorted(c["wk"] for c in CHAPTERS) == [w["wk"] for w in WEEKS if not w.get("assess")])
    bad = [(c["wk"], s["title"]) for c in CHAPTERS for s in c["secs"] if not s["more"] or any(p not in TOC or not 13 <= p < 914 for p in s["more"])]
    t(f"Every chapter section points to a checked page of the EHE book (PDF, {BOOK_PAGES} pages)", not bad, str(bad))
    miss = [(w["wk"], e) for w in WEEKS for e in w["ehe"] if e not in {TOC.get(p, [0, 0])[1] for s in chap[w["wk"]]["secs"] for p in s["more"]}]
    t("Every chapter uses the EHE modules that the lesson plan gives for its week", not miss, str(miss))
    gone = [(wk, x) for wk, xs in TOPICS.items() for x in xs if x.lower() not in json.dumps(chap[wk], ensure_ascii=False).lower()]
    t("Every topic in the lesson plan content appears in the chapter of its week", not gone, str(gone))
    t("Every chapter has an interactive", all(any(s.get("w") for s in c["secs"]) for c in CHAPTERS))
    # exam bank
    from render import EXAM, MOD_START
    ends = dict(zip(range(1, 13), [MOD_START[m] for m in range(2, 13)] + [914]))
    Q = [(m, q) for m in EXAM for q in EXAM[m]["questions"]]
    t("The mock exam follows the EC-Council blueprint: 75 questions in 12 modules", sum(v[1] for v in EHE.values()) == 75 and set(EXAM) == set(EHE))
    few = {m: len(EXAM[m]["questions"]) for m in EHE if len(EXAM[m]["questions"]) < max(10, 2 * EHE[m][1])}
    t("Every module has at least 10 questions, and twice as many as the exam asks", not few, str(few))
    bad = [q["q"][:50] for m, q in Q if len(set(q["o"])) != 4 or not q["why"] or not MOD_START[m] <= q["p"] < ends[m]]
    t("Every question has four different options, a reason and a page inside its module", not bad, str(bad))
    t("No question appears twice", len({q["q"] for _, q in Q}) == len(Q))
    bad = [x["t"] for m in EXAM for x in EXAM[m]["terms"] if not MOD_START[m] <= x["p"] < ends[m] or len(x["m"].split()) > 20]
    t("Every exam word has a short meaning and a page inside its module", not bad, str(bad))
    long_ = sum(len(q["o"][0]) == max(map(len, q["o"])) and [len(o) for o in q["o"]].count(len(q["o"][0])) == 1 for _, q in Q)
    t("The longest option does not give the answer away (at most 45%)", long_ <= .45 * len(Q), f"{long_} of {len(Q)}")
    # exercises in the browser
    from exercises import RANGE, MORE, data
    learn = [w["wk"] for w in WEEKS if not w.get("assess")]
    t("Every learning week has exercises in the browser, assessment weeks have none", sorted(RANGE) == learn and all(r["items"] for r in RANGE.values()))
    ids = [i["id"] for r in RANGE.values() for i in r["items"]]
    t("Every exercise has its own name", len(set(ids)) == len(ids), str([x for x in ids if ids.count(x) > 1]))
    miss = [i["id"] for wk, r in RANGE.items() for i in r["items"] if i["k"] != "try" and i["id"] not in data(wk)]
    t("Every sorting, ordering, step and story exercise has its content", not miss, str(miss))
    bad = [i["id"] for wk, r in RANGE.items() for i in r["items"] if i["w"] == "classify" for d in [data(wk)[i["id"]]]
           if any(not set([x["b"]] if isinstance(x["b"], str) else x["b"]) <= {b["id"] for b in d["buckets"]} for x in d["items"])]
    t("Every card in a sorting exercise has a right place", not bad, str(bad))
    emo = [x for wk in RANGE for x in data(wk) if re.search("[\U0001F000-\U0001FAFF]", json.dumps(data(wk)[x], ensure_ascii=False))]
    t("No exercise uses emoji", not emo, str(emo))
    X = [(m, q) for m in MORE for q in MORE[m]["questions"]]
    bad = [q["q"][:50] for m, q in X if len(set(q["o"])) != 4 or not q["why"] or not MOD_START[m] <= q["p"] < ends[m]]
    t("Every extra question has four different options, a reason and a page inside its module", not bad, str(bad))
    t("No extra question repeats another question", len({q["q"] for _, q in X + Q}) == len(X + Q))
    bad = [(m, x["t"], x["p"]) for m in MORE for x in MORE[m]["terms"] if not MOD_START[m] <= x["p"] < ends[m]]
    t("Every extra word has a page inside its module", not bad, str(bad))
    long_ = sum(len(q["o"][0]) > max(map(len, q["o"][1:])) for _, q in X)
    t("The longest option does not give the extra answers away (at most 45%)", long_ <= .45 * len(X), f"{long_} of {len(X)}")
    # practice tasks
    from labs import LABS
    t("Every learning week has one practice task, assessment weeks have none", [x["wk"] for x in LABS] == [w["wk"] for w in WEEKS if not w.get("assess")])
    t("Every practice task prepares for criteria of its own assignment",
      all(x["crit"] and all(CRIT[k][0]["no"] == WEEKS[x["wk"] - 1]["mod"] for k in x["crit"]) for x in LABS))
    bad = [(x["wk"], p) for x in LABS for p in x["pages"] if p not in TOC]
    t("Every practice task points to a checked page of the EHE book", not bad, str(bad))
    t("Every practice task fits in the time after class", all(x["min"] <= HOURS["after"] / 2 for x in LABS))
    t("Every command in a practice task says what the student should see, or opens an editor", all(s.get("see") or s.get("show") or s.get("gui") for x in LABS for s in x["steps"] if s.get("cmd") or s.get("flt")))
    t("Every practice question has four different options and a reason", all(len(set(o)) == 4 and why for x in LABS for _, o, why in x["quiz"]))
    return R


if __name__ == "__main__":
    res = run()
    for n, ok, d in res:
        print("PASS" if ok else "FAIL", "|", n, "|", d)
    print(contributions())
    raise SystemExit(0 if all(r[1] for r in res) else 1)
