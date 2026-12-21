"""Copy the two data files the app needs from data/ to site/data/.

data/ is the source of truth; never edit the copies by hand.

Usage:
    python scripts/sync_data.py
"""

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

for name in ("extractions.json", "erh_hierarchy.json"):
    target = ROOT / "site" / "data" / name
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(ROOT / "data" / name, target)
    print(f"data/{name} -> site/data/{name}")
