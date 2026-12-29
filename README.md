# Network Security (ISB02503402)

Lesson plan site: https://mrkazawa.github.io/netsec/

The Markdown pages in `docs/` are generated and not committed. Edit the sources in `rps/`.

| File | Content |
|---|---|
| `rps/data.py` | Course identity, CPL, indicators, EHE modules, AI levels, rules, references |
| `rps/modules.py` | Four Sub-CPMK with assignment, rubric, AI criteria and activities |
| `rps/weeks.py` | 16-week plan |
| `rps/accred.py` | Crosswalk to LAM INFOKOM, IABEE and ASIIN |
| `rps/check.py` | OBE checks. The site is not published if one fails |
| `book/chapters_a.py`, `book/chapters_b.py` | Text, exercises and book pages of the twelve chapters. Weeks 4, 8, 12 and 16 are review pages made by `book/render.py` |
| `book/exam.json` | Exam words and practice questions per EHE module: right option first, reason, book page. Used by the chapter quizzes, the review quizzes and the mock exam |
| `range/range.json` | List of the browser exercises per week, and what each one shows |
| `docs/assets/range/` | The exercises themselves: `core.js` and `widgets.js` run them, `week-NN.js` holds the sorting, step and story content, `sims-*.js` the simulations |
| `book/exercises.py`, `book/icons.py` | The exercise pages and their small drawings |
| `book/more.json` | Extra questions and words for the exercise pages and the mock exam, same form as `exam.json` |
| `labs/labs.py` | Twelve practice tasks: steps, expected output, questions |
| `labs/make_files.py`, `labs/network/` | The invented practice files, and the shop network of weeks 13 to 15. Packed into one zip at every build |
| `labs/test.py` | Types every command on an Ubuntu 24.04 machine and compares the output. Run it after changing a task |
| `book/scenes.py`, `book/iso.py` | The drawings, and the small kit that draws them |
| `book/toc.json` | Our own label for each EHE page that a chapter links to |
| `docs/assets/learn.js`, `reader.js` | Exercises, and the reader that opens the student's own EHE PDF |
| `docs/assets/tips.js` | The explanation box of the labels and diagrams. Its texts come from `tools/gen_site.py` |
| `tools/gen_site.py` | Builds the pages |
| `zensical.toml` | Sidebar. Each learning week is the parent of its exercises and practice task |

```
python rps/check.py
python tools/gen_site.py
zensical serve
```

A push to `main` checks, builds and publishes the site.

Colours in the drawings: red is the attacker, green is protection, yellow is data, blue is network equipment.

The browser exercises came from the older Ethical Hacking course site (uco-ethical-hacking) and were adapted to this lesson plan.

Page numbers are PDF pages of the EHE v2 e-book (978 pages). A new edition needs new numbers.

Third-party code in `docs/assets/vendor/`: pdf.js (Apache 2.0), sql.js (MIT) and the CVSS 4.0 calculator by FIRST (BSD 2-Clause). The licences are next to the code.

Do not commit answer keys, evidence packs, incident cards or EC-Council material. This repository is public.
