"""Validate data/extractions.json.

Checks
  1. Structure: the file matches data/schema.json (JSON Schema).
  2. Provenance: every object that has a "quote" also has a "loc" with a page,
     and every quote is at most 25 words.
  3. Verbatim quotes: if the study's PDF is present in papers/, each quote must
     appear on the cited page (ignoring case, whitespace, hyphens, quote
     marks and ligatures). PDFs that are not open access are not in the
     repository, so this check is skipped for them on other machines.
  4. Differences: each row covers every study, and each path in "fields"
     points to an existing value.

Usage:
    python scripts/validate.py          (requires: pip install jsonschema; pdftotext from poppler-utils)
"""

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "extractions.json"
SCHEMA_FILE = ROOT / "data" / "schema.json"
MAX_QUOTE_WORDS = 25


def normalise(text):
    """Lower-case text and remove the differences that PDF extraction introduces."""
    text = text.replace("ﬁ", "fi").replace("ﬂ", "fl")       # ligatures
    # Hyphens are dropped because PDFs break words like "non-native" across lines.
    text = re.sub(r"[-‐-―−]", "", text)                # hyphens, dashes, minus signs
    text = re.sub(r"[‘’“”'\"`]", "", text)        # quotes
    text = re.sub(r"\s+", "", text)                                   # all whitespace
    return text.lower()


def pdf_pages(pdf_path):
    """Return the normalised text of each PDF page (index 0 = first page)."""
    out = subprocess.run(["pdftotext", str(pdf_path), "-"], capture_output=True, text=True, check=True)
    return [normalise(page) for page in out.stdout.split("\f")]


def quoted_items(node, path="$"):
    """Yield (path, object) for every object in the tree that carries a quote."""
    if isinstance(node, dict):
        if "quote" in node:
            yield path, node
        for key, value in node.items():
            yield from quoted_items(value, f"{path}.{key}")
    elif isinstance(node, list):
        for i, value in enumerate(node):
            yield from quoted_items(value, f"{path}[{i}]")


def check_study(study, errors, warnings):
    pdf = ROOT / study["pdf"]["file"]
    pages = pdf_pages(pdf) if pdf.exists() and shutil.which("pdftotext") else None
    if pages is None:
        warnings.append(f"{study['id']}: PDF not available, verbatim check skipped")

    checked = 0
    for path, item in quoted_items(study, study["id"]):
        quote, loc = item["quote"], item.get("loc") or {}
        if not quote:
            errors.append(f"{path}: empty quote")
            continue
        if len(quote.split()) > MAX_QUOTE_WORDS:
            errors.append(f"{path}: quote has {len(quote.split())} words (max {MAX_QUOTE_WORDS})")
        if "page" not in loc:
            errors.append(f"{path}: quote without loc.page")
            continue
        if pages is None:
            continue

        pdf_index = loc["page"] - study["pdf"]["first_printed_page"]
        target = normalise(quote)
        if 0 <= pdf_index < len(pages) and target in pages[pdf_index]:
            checked += 1
            continue
        found_on = [i + study["pdf"]["first_printed_page"] for i, p in enumerate(pages) if target in p]
        hint = f"found on page {found_on}" if found_on else "not found anywhere in the PDF"
        errors.append(f"{path}: quote not on page {loc['page']} ({hint}): \"{quote[:60]}...\"")
    return checked


def resolve(studies, path):
    """Follow a path such as 'sheath2015.O.comparisons[0]'; raises if it does not exist."""
    study_id, *keys = re.findall(r"\w+", path)
    node = studies[study_id]
    for key in keys:
        node = node[int(key)] if isinstance(node, list) else node[key]
    return node


def check_differences(data, errors):
    studies = {study["id"]: study for study in data["studies"]}
    for row in data["differences"]:
        if set(row["values"]) != set(studies):
            errors.append(f"difference {row['id']}: values must cover every study")
        for path in row["fields"]:
            try:
                resolve(studies, path)
            except (KeyError, IndexError, ValueError, TypeError):
                errors.append(f"difference {row['id']}: unknown field {path}")


def main():
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    schema = json.loads(SCHEMA_FILE.read_text(encoding="utf-8"))

    errors = [f"schema: {'/'.join(map(str, e.path)) or '$'}: {e.message}"
              for e in Draft202012Validator(schema).iter_errors(data)]
    warnings = []
    for study in data["studies"]:
        n = check_study(study, errors, warnings)
        print(f"{study['id']}: {n} quotes verified against the PDF")

    check_differences(data, errors)
    print(f"{len(data['differences'])} differences checked")

    for w in warnings:
        print("WARNING", w)
    for e in errors:
        print("ERROR  ", e)
    print("OK" if not errors else f"{len(errors)} error(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
