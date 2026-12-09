#!/usr/bin/env python3
"""Scrive dati/misure.json: larghezza e altezza di ogni .webp in assets/img (per width e height nell'HTML).

Uso: python3 tools/misure.py
"""
import json
from pathlib import Path

from PIL import Image

radice = Path(__file__).resolve().parent.parent
misure = {}
for f in sorted((radice / "assets" / "img").glob("*.webp")):
    with Image.open(f) as im:
        misure[f.name] = list(im.size)
(radice / "dati" / "misure.json").write_text(json.dumps(misure, indent=0) + "\n")
print(len(misure), "immagini")
