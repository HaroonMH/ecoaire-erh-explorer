"""Extract the Hi Knowledge Enemy Release (ER) expert sheet into tidy files.

Input:
    data/raw/Hi-K_Enemy_release.xlsx   (downloaded unchanged from hi-knowledge.org)

Outputs:
    data/raw/hik_ER_relevant_papers.csv   every row of the "Relevant papers" sheet
    data/erh_hierarchy.json               ER hierarchy of sub-hypotheses with counts
    data/freshwater_candidates.csv        freshwater rows, with the three selected papers marked

Counting rule (reproduces every count shown on hi-knowledge.org):
    * A publication is one distinct (authors, year, title).
    * A publication counts once per node; if its rows for that node carry
      different verdicts, it counts as "Undecided".
    * A parent node also counts the publications of its child nodes.

Usage:
    python scripts/extract_sheet.py
"""

import csv
import json
from collections import defaultdict
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
SHEET_FILE = ROOT / "data" / "raw" / "Hi-K_Enemy_release.xlsx"
PAPERS_CSV = ROOT / "data" / "raw" / "hik_ER_relevant_papers.csv"
HIERARCHY_JSON = ROOT / "data" / "erh_hierarchy.json"
FRESHWATER_CSV = ROOT / "data" / "freshwater_candidates.csv"

HEADER_ROW = 11      # Excel row holding the column names
FIRST_DATA_ROW = 12  # Excel row of the first paper

# Column positions (0-based) in the "Relevant papers" sheet.
COL = {
    "authors": 0, "year": 1, "title": 2, "journal": 3,
    "sub_hypothesis_code": 4, "verdict": 5,
    "comparison": 6, "indicator": 7, "enemy_kind": 8,
    "species": 25, "habitat": 33, "design": 34, "realism": 35,
    "replicates": 36, "replicates_comment": 37,
}
TAXON_COLS = range(9, 25)      # Plants ... Eubacteria; "x"/1 marks the taxon
CONTINENT_COLS = range(26, 33)  # North America ... Antarctica

# The three papers analysed in the app, matched on (first author, year).
SELECTED = {
    ("Sheath", 2015): "sheath2015",
    ("Lacerda", 2013): "lacerda2013",
    ("Gendron", 2012): "gendron2012",
}

# ER hierarchy as shown on hi-knowledge.org (Jeschke & Heger 2018).
NODES = [
    {"id": "ER", "parent": None,
     "label": "Enemy release hypothesis",
     "definition": "The absence of enemies in the exotic range is a cause of invasion success."},
    {"id": "ER.release", "parent": "ER",
     "label": "Invaders are released from enemies"},
    {"id": "ER.release.specialist", "parent": "ER.release",
     "label": "Invaders are released from specialist enemies"},
    {"id": "ER.release.generalist", "parent": "ER.release",
     "label": "Invaders are released from generalist enemies"},
    {"id": "ER.performance", "parent": "ER",
     "label": "Invaders show enhanced performance if released from enemies"},
    {"id": "ER.performance.generalist", "parent": "ER.performance",
     "label": "Invaders show enhanced performance if released from generalist enemies"},
]

# Counts read from the ER node pop-up on hi-knowledge.org (15 Dec 2026),
# as (total, supported, questioned, undecided). Used only as a check.
WEBSITE_COUNTS = {
    "ER": (163, 66, 43, 54),
    "ER.release": (140, 67, 35, 38),
    "ER.release.specialist": (14, 7, 4, 3),
    "ER.release.generalist": (6, 0, 6, 0),
    "ER.performance": (50, 12, 27, 11),
    "ER.performance.generalist": (6, 2, 2, 2),
}

# Meaning of the sub-hypothesis codes, read off the sheet's own columns.
CODE_LEGEND = {
    "P (prefix)": "indicator is host performance",
    "HA": "aliens compared between native and invaded range",
    "AN": "aliens compared with native species",
    "INi": "invasive compared with non-invasive aliens",
    "A": "only aliens studied",
    "I (suffix)": "indicator is infestation (enemy load)",
    "D (suffix)": "indicator is damage caused by enemies",
    "s / g (last letter)": "specialist / generalist enemies",
}


def clean(value):
    """Return a cell value as a trimmed string ('' for empty cells)."""
    return "" if value is None else str(value).strip()


def read_rows():
    """Read every paper row of the 'Relevant papers' sheet as a dict."""
    sheet = load_workbook(SHEET_FILE, read_only=True, data_only=True)["Relevant papers"]
    all_rows = list(sheet.iter_rows(values_only=True))
    header = all_rows[HEADER_ROW - 1]

    papers = []
    for excel_row, cells in enumerate(all_rows[FIRST_DATA_ROW - 1:], start=FIRST_DATA_ROW):
        if not cells[COL["authors"]]:
            continue
        row = {name: clean(cells[i]) for name, i in COL.items()}
        row["excel_row"] = excel_row
        row["taxa"] = "; ".join(clean(header[i]) for i in TAXON_COLS
                                if clean(cells[i]) and not clean(header[i]).startswith("Any"))
        row["continents"] = "; ".join(clean(header[i]) for i in CONTINENT_COLS if clean(cells[i]))
        row["node"] = node_of(row)
        papers.append(row)
    return papers


def node_of(row):
    """Map a sheet row to the deepest ER hierarchy node it supports or questions."""
    branch = "ER.performance" if row["indicator"] == "Performance" else "ER.release"
    kind = row["enemy_kind"].lower()
    if kind.startswith("special"):
        return branch + ".specialist"
    if kind.startswith("general"):
        return branch + ".generalist"
    return branch


def publication_key(row):
    return (row["authors"].lower(), row["year"], row["title"].lower())


def count_nodes(papers):
    """Count publications per node using the rule in the module docstring."""
    verdicts = defaultdict(lambda: defaultdict(set))  # node -> publication -> verdicts
    for row in papers:
        node = row["node"]
        while node:  # the row counts for its node and every ancestor
            verdicts[node][publication_key(row)].add(row["verdict"])
            node = node.rpartition(".")[0]

    counts = {}
    for node, by_pub in verdicts.items():
        tally = {"total": len(by_pub), "Supported": 0, "Questioned": 0, "Undecided": 0}
        for labels in by_pub.values():
            tally[labels.pop() if len(labels) == 1 else "Undecided"] += 1
        counts[node] = tally
    return counts


def check_against_website(counts):
    for node, expected in WEBSITE_COUNTS.items():
        c = counts.get(node, {"total": 0, "Supported": 0, "Questioned": 0, "Undecided": 0})
        got = (c["total"], c["Supported"], c["Questioned"], c["Undecided"])
        status = "ok" if got == expected else f"MISMATCH (website {expected})"
        print(f"  {node:28} {got}  {status}")


def write_csv(path, rows, fields):
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def main():
    papers = read_rows()
    print(f"Read {len(papers)} rows, {len({publication_key(p) for p in papers})} publications")

    fields = ["excel_row", "authors", "year", "title", "journal", "sub_hypothesis_code",
              "node", "verdict", "comparison", "indicator", "enemy_kind", "taxa", "species",
              "continents", "habitat", "design", "realism", "replicates", "replicates_comment"]
    write_csv(PAPERS_CSV, papers, fields)

    counts = count_nodes(papers)
    print("Counts vs hi-knowledge.org:")
    check_against_website(counts)

    hierarchy = {
        "source": {
            "sheet": "data/raw/Hi-K_Enemy_release.xlsx (sheet 'Relevant papers')",
            "website": "https://v2020.hi-knowledge.org/invasion-biology/",
            "book": "Jeschke JM, Heger T (eds) 2018. Invasion Biology: Hypotheses and Evidence. CABI.",
        },
        "counting_rule": ("One count per distinct publication (authors, year, title) per node; "
                          "mixed verdicts count as Undecided; parents include their children."),
        "code_legend": CODE_LEGEND,
        "nodes": [{**node, "counts": counts.get(node["id"])} for node in NODES],
    }
    HIERARCHY_JSON.write_text(json.dumps(hierarchy, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    freshwater = [p for p in papers if "freshwater" in p["habitat"].lower()]
    for p in freshwater:
        first_author = p["authors"].split(",")[0].split()[0]
        p["selected_as"] = SELECTED.get((first_author, int(p["year"])), "")
    write_csv(FRESHWATER_CSV, freshwater, ["selected_as"] + fields)
    print(f"Freshwater rows: {len(freshwater)} "
          f"({len({publication_key(p) for p in freshwater})} publications); "
          f"selected rows: {sum(bool(p['selected_as']) for p in freshwater)}")


if __name__ == "__main__":
    main()
