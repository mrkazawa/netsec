# -*- coding: utf-8 -*-
"""Automated OBE checks on the lesson plan sources. Run: python rps/check.py (also run in CI before publishing)."""
import os, sys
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
    return R


if __name__ == "__main__":
    res = run()
    for n, ok, d in res:
        print("PASS" if ok else "FAIL", "|", n, "|", d)
    print(contributions())
    raise SystemExit(0 if all(r[1] for r in res) else 1)
