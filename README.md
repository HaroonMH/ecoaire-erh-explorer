# Enemy release in fresh water: three studies compared

**App: https://haroonmh.github.io/ecoaire-erh-explorer/**

An interactive comparison of how three freshwater studies interpret, measure and test the Enemy Release Hypothesis. Every entry links to a quote and its page in the paper.

## Run locally

```bash
python3 -m http.server --directory site 8000
```

Then open http://localhost:8000. No build step or installation is needed.

## Update the data

Edit `data/extractions.json`, then check it and copy it into the app:

```bash
python3 scripts/validate.py    # needs: pip install jsonschema, and pdftotext
python3 scripts/sync_data.py
```
