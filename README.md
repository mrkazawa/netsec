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
| `tools/gen_site.py` | Builds the pages |

```
python rps/check.py
python tools/gen_site.py
zensical serve
```

A push to `main` checks, builds and publishes the site.

Do not commit answer keys, evidence packs, incident cards or EC-Council material. This repository is public.
