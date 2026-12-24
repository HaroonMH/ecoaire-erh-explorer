# Enemy release in fresh water: three studies compared

**App: https://haroonmh.github.io/ecoaire-erh-explorer/**

An interactive comparison of how three freshwater studies interpret, measure and test the **Enemy Release Hypothesis**: *"The absence of enemies in the exotic range is a cause of invasion success."* Each study is broken down into Hypothesis, Operationalization, Context and Evidence (H–O–C–E). Every entry links to a short verbatim quote and its page in the paper.

The main finding: the three studies all "test enemy release", but not the same claim. Two ask whether invaders *lose their parasites*. One asks whether invaders *suffer less from the parasites they keep*. One also asks whether the release *lasts over time*.

![Overview: the claim hierarchy and which part each study tests](screenshots/overview.png)

## How to use it

1. **Claims tested.** The bars show how the Hi Knowledge experts classified 163 publications on this hypothesis. The coloured dots show which claim each of the three studies tests. Select a claim to see why each study sits there.
2. **Compare the studies.** One column per study, rows grouped by H, O, C and E. Select any entry to open the quote, its page, section, figure or table, and a link to the paper. Filters dim studies that don't match a comparison type or measure, and results that don't match a direction.
3. **Different measurement, or different meaning?** Eleven differences between the studies. Each one is labelled, explained and linked to its sources. **Show in comparison table** highlights the entries behind it.
4. **Study sites.** A map of the sites the papers give coordinates for, plus a list of all sites.

Every source has its own link, for example the [cestode result in Lacerda et al. 2013](https://haroonmh.github.io/ecoaire-erh-explorer/#study=lacerda2013&dim=E&field=lacerda2013.E.key_results%5B1%5D). The **Copy link** button in the source panel gives these links.

| Comparison table | Source panel |
|---|---|
| ![Comparison table with one difference highlighted](screenshots/comparison.png) | ![Source panel with quote and page](screenshots/source-panel.png) |

## The publications

| | Study | What it compares | What it tests |
|---|---|---|---|
| 1 | Sheath DJ, Williams CF, Reading AJ, Britton JR (2015). Parasites of non-native freshwater fishes introduced into England and Wales suggest enemy release and parasite acquisition. *Biological Invasions* 17: 2235–2246. [doi:10.1007/s10530-015-0857-8](https://doi.org/10.1007/s10530-015-0857-8) (open access, CC BY 4.0) | Seven non-native fishes: native vs introduced range, and vs native fish nearby | Loss of enemies |
| 2 | Lacerda ACF, Takemoto RM, Poulin R, Pavanelli GC (2013). Parasites of the fish *Cichla piquiti* (Cichlidae) in native and invaded Brazilian basins: release not from the enemy, but from its effects. *Parasitology Research* 112: 279–288. [doi:10.1007/s00436-012-3135-z](https://doi.org/10.1007/s00436-012-3135-z) | One cichlid: native vs invaded river, and vs two native predators | Whether parasites harm the invader less (performance) |
| 3 | Gendron AD, Marcogliese DJ, Thomas M (2012). Invasive species are less parasitized than native competitors, but for how long? The case of the round goby in the Great Lakes-St. Lawrence Basin. *Biological Invasions* 14: 367–384. [doi:10.1007/s10530-011-0083-y](https://doi.org/10.1007/s10530-011-0083-y) | Round goby vs two native fishes; the same lake in 1994 and 2009 | Loss of enemies, and whether it lasts |

The hypothesis, its hierarchy of sub-hypotheses and the expert classifications come from the [Hi Knowledge invasion biology network](https://v2020.hi-knowledge.org/invasion-biology/), based on Jeschke JM, Heger T (eds) (2018). *Invasion Biology: Hypotheses and Evidence*. CABI, Wallingford.

## Extracted and processed material

| File | Contents |
|---|---|
| [`data/raw/Hi-K_Enemy_release.xlsx`](data/raw/Hi-K_Enemy_release.xlsx) | The expert-annotated sheet, unchanged as downloaded from Hi Knowledge |
| [`data/raw/hik_ER_relevant_papers.csv`](data/raw/hik_ER_relevant_papers.csv) | All 248 rows of the sheet's "Relevant papers" table |
| [`data/erh_hierarchy.json`](data/erh_hierarchy.json) | The hierarchy of sub-hypotheses with publication counts. It reproduces all six counts shown on the website |
| [`data/freshwater_candidates.csv`](data/freshwater_candidates.csv) | The 19 freshwater rows (14 publications), with the three selected papers marked |
| [`data/extractions.json`](data/extractions.json) | **The core dataset:** H–O–C–E records for the three studies (110 quotes) and the 11 differences between them |
| [`data/schema.json`](data/schema.json) | JSON Schema for `extractions.json` |

Only Sheath et al. (2015) is open access, so it is the only paper in the repository ([`papers/`](papers/)). The other two are linked by DOI.

## Methodology

**Hypothesis.** I chose the Enemy Release Hypothesis because Hi Knowledge splits it into a hierarchy of more specific claims. Its expert sheet lists 163 publications (66 supporting, 43 questioning, 54 undecided). Most test the claim that *invaders are released from enemies* (140 publications). Far fewer test the claim that *invaders perform better if released* (50), and most of those question it. This hierarchy lets me say which claim a study actually tests. [`scripts/extract_sheet.py`](scripts/extract_sheet.py) rebuilds the hierarchy from the sheet and reproduces the counts shown on the website.

**Papers.** I kept the rows whose habitat is freshwater: 19 rows, 14 publications. I chose three studies of parasites in introduced fish, so that differences come from how the hypothesis is tested rather than from the organisms. The three differ in comparison (native vs invaded range, invader vs native species, change over time) and in which claim they test. Lacerda et al. (2013) is the only one with a performance row in the sheet.

**Extraction.** Each paper was read in full and recorded against a fixed schema:
- **H:** the hypothesis as the authors state it, the claims they test, and how they interpret their results
- **O:** comparisons, measured variables and units, what was not measured, sampling and statistics
- **C:** invader and native species, enemies, sites, habitat, time since invasion and other conditions
- **E:** individual results, each labelled as supporting, questioning or neutral, plus limitations and an overall reading

Every value has a verbatim quote of at most 25 words and its location (page, section, figure or table). [`scripts/validate.py`](scripts/validate.py) checks the schema and confirms that every quote appears on the cited page of the PDF. Each study is also placed on the node of the hierarchy it tests, with a quote that justifies it. The expert sheet's labels are shown next to mine.

**Measurement vs meaning.** A difference is a **meaning** difference when the studies test different claims, for example "invaders lose their parasites" vs "invaders suffer less from their parasites". It is a **measurement** difference when they test the same claim with a different baseline, metric, unit or data source. Each difference lists the extracted values it rests on. One case is borderline (comparing with the native range vs with native neighbours) and is marked as such.

**Checks.** The records were drafted with AI assistance and then re-checked against the papers for correctness, completeness, and whether each number was attached to the right fish, site and test. That re-check found and fixed several errors. A final human check of every entry against the PDFs is in progress.

**Limitations.** Three papers cannot represent the literature on this hypothesis. Labelling a result as supporting or questioning involves judgment, so the quote is always shown next to the label. Quotes are short for copyright reasons, so the full context is in the papers.

## Run locally

```bash
python3 -m http.server --directory site 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk does not work, because browsers block loading the data files that way.

To change the data, edit `data/extractions.json`, then validate it and copy it into the app:

```bash
pip install jsonschema                 # and pdftotext (poppler-utils) for the quote check
python3 scripts/validate.py
python3 scripts/sync_data.py
```

## Code

The app is plain HTML, CSS and JavaScript modules, with D3 and Leaflet loaded from a CDN. There is no build step and no backend. Each push to `main` deploys `site/` to GitHub Pages ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)).

```
data/                   source data (see above)
scripts/
  extract_sheet.py      expert sheet → CSV, hierarchy and freshwater candidates
  validate.py           schema, quote length and quote-on-page checks
  sync_data.py          copies data/ into site/data/
site/
  index.html            page structure
  css/style.css
  js/main.js            loads the data and starts each view
  js/state.js           shared selection, mirrored in the URL
  js/evidence.js        turns a study record into sourced entries
  js/hierarchy.js       claims tested
  js/matrix.js          comparison table and filters
  js/drawer.js          source panel
  js/differences.js     measurement vs meaning
  js/map.js             study sites
  js/dom.js             small helpers for building elements
papers/                 open-access PDF used by the quote check
screenshots/            images in this README
```

## Use of AI tools

| Tool | What it did | What a person checked |
|---|---|---|
| Claude (claude.ai) | Literature scan, task analysis and project plan | The plan and the choice of hypothesis |
| Claude Code | Wrote the scripts, the app and the deploy workflow | The app and its code |
| Claude Code | Drafted the three H–O–C–E records and the differences, then re-checked them against the papers | Every entry against the PDFs (in progress) |

The quote check in `scripts/validate.py` is automatic and does not depend on any AI tool.
