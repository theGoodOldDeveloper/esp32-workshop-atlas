"""
Edition 2 intake (development step, not part of the app build).

Copies the author's hand-over package into the project, cleans the SVG illustrations and extracts
the text of the new publication pages (65–138) from both PDFs, so the app can show them page by page.

Usage:  python -I scripts/extract_edition2.py [path-to-edition2-folder] [folder-with-the-two-pdfs]
Defaults: ../edition2 and the project's parent folder.
Requirements (only for this step): pypdfium2.

Inputs are read only. Outputs:
  data/edition2/{extension,pdf-pages,index-en,index-hu,sources,external-links,images-manifest,release}.json
  data/source/pages-ed2.{en,hu}.json         text blocks of pages 65–138
  public/figures/ed2/*.svg                   sanitised illustrations (no DTD, no scripts, no external refs)
  data/edition2/intake.json                  sha256 of every input file
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ED2 = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "edition2"
PDF_DIR = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT.parent
FIRST_NEW_PAGE = 65

DATA_FILES = {
    "extension.json": "extension.json",
    "pdf-pages.json": "pdf-pages.json",
    "index-en.json": "index-en.json",
    "index-hu.json": "index-hu.json",
    "sources.json": "sources.json",
    "release.json": "release.json",
    "images/external-links.json": "external-links.json",
    "images/manifest.json": "images-manifest.json",
}


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def clean_svg(text: str) -> str:
    text = re.sub(r"<\?xml[^>]*\?>", "", text)
    text = re.sub(r"<!DOCTYPE[^>]*>", "", text, flags=re.S)
    text = re.sub(r"<title>\.\.\.</title>|<desc>\.\.\.</desc>", "", text)
    if re.search(r"<script|<foreignObject|\son[a-z]+\s*=|href\s*=\s*['\"]https?:|url\(\s*['\"]?https?:", text, re.I):
        raise ValueError("active content or external reference in SVG")
    return text.strip() + "\n"


HEADER = re.compile(r"^ESP32 / HA \+ ESPHOME\b")
PAGE_LINE = re.compile(r"^(Tartalom|Contents) +(Betűrendes mutató|Index) +\d{3}$")
NOISE = re.compile(r"^[\d.,% ]{1,8}$|^(Dokumentáció|Documentation|Forrás|Source)\s*>$")
# internal check markers of the hand-over (e.g. "C-P8-UART / board:…") are not publication text
INTERNAL = re.compile(r"^C-[A-Z0-9-]+ / \S+$")
ID_RE = re.compile(r"\b([MRBDX]\d{3}|P0[1-9])\b")
END = re.compile(r"[.!?:;)”\"»>]$")


def page_blocks(raw: str) -> dict:
    lines = [l.strip() for l in raw.replace("\r", "").split("\n")]
    lines = [l for l in lines if l]
    section = title = ""
    if lines and HEADER.match(lines[0]):
        section = re.sub(r"^ESP32 / HA \+ ESPHOME\s*", "", lines.pop(0))
    if lines and not PAGE_LINE.match(lines[0]):
        title = lines.pop(0)
    if lines and PAGE_LINE.match(lines[0]):
        lines.pop(0)
    paras: list[str] = []
    for l in lines:
        if NOISE.match(l) or INTERNAL.match(l):
            continue
        if paras and not END.search(paras[-1]) and not ID_RE.match(l) and l[:1].islower():
            paras[-1] += " " + l
        elif paras and paras[-1].endswith("-") and not paras[-1].endswith(" -"):
            paras[-1] += l
        else:
            paras.append(l)
    ids = sorted(set(ID_RE.findall(" ".join(paras))))
    return {"section": section, "title": title, "paras": paras, "ids": ids}


def main() -> int:
    import pypdfium2 as pdfium

    out_data = ROOT / "data" / "edition2"
    out_data.mkdir(parents=True, exist_ok=True)
    intake: dict[str, str] = {}
    for src, dst in DATA_FILES.items():
        p = ED2 / src
        data = json.loads(p.read_text("utf-8-sig"))
        (out_data / dst).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", "utf-8")
        intake[src] = sha256(p)

    fig = ROOT / "public" / "figures" / "ed2"
    fig.mkdir(parents=True, exist_ok=True)
    n = 0
    for svg in sorted((ED2 / "images").glob("*.svg")):
        (fig / svg.name).write_text(clean_svg(svg.read_text("utf-8")), "utf-8")
        intake["images/" + svg.name] = sha256(svg)
        n += 1

    for lang, name in (("hu", "ESP32-HA.pdf"), ("en", "ESP32-HA-EN.pdf")):
        pdf = PDF_DIR / name
        intake[name] = sha256(pdf)
        doc = pdfium.PdfDocument(str(pdf))
        pages = {}
        for i in range(FIRST_NEW_PAGE - 1, len(doc)):
            pages[str(i + 1)] = page_blocks(doc[i].get_textpage().get_text_range())
        (ROOT / "data" / "source" / f"pages-ed2.{lang}.json").write_text(
            json.dumps({"pages": len(doc), "first": FIRST_NEW_PAGE, "items": pages}, ensure_ascii=False, indent=1) + "\n", "utf-8"
        )
        print(f"{lang}: {len(doc)} pages, {len(pages)} new pages extracted")

    (out_data / "intake.json").write_text(json.dumps({"inputs": intake}, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(f"svg: {n} files sanitised; data files: {len(DATA_FILES)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
