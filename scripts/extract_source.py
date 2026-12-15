"""
Source extraction for the ESP32 + HA Workshop Atlas.

Reads the ORIGINAL publication files (never modifies them) and writes
re-runnable, deterministic outputs into atlas/data/source and atlas/public/figures.

  python -I scripts/extract_source.py [--src ..] [--skip-figures]

Requirements (only for this step, not for the app build): pypdfium2, pillow.

What it does
1. Copies the two module JSON files into data/source/ and records sha256 hashes.
2. Parses ESP32-HA.md (Hungarian body text) into page/section blocks.
   The large base64 images are decoded straight to WebP files; they never enter
   the JSON or the search index.
3. Reconstructs the English page/section structure by replaying the publication's
   own generator script (.build/booken.py) against a no-op drawing stub. Nothing
   is drawn or written by the stub. Every English paragraph is then checked
   against the text layer of ESP32-HA-EN.pdf (pdftotext output is not needed:
   pypdfium2 reads the text) and the coverage is reported.
4. Crops the English figures from ESP32-HA-EN.pdf using the generator's own
   snapshot rectangles, so the burned-in labels are English.
5. Extracts the alphabetical indexes (pages 65-67) for link verification.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import re
import shutil
import sys
import types
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # atlas/
OUT = ROOT / "data" / "source"
FIG = ROOT / "public" / "figures"


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# ---------------------------------------------------------------- markdown parse
LINK_RE = re.compile(r"^\[(.+?)\]\((https?://[^)]+)\)\s*$")
IDX_RE = re.compile(r"^- \[(.+?) · (\d+)\]\(#p(\d+)\)\s*$")
TOC_RE = re.compile(r"^- \[(.+?)\]\(#p(\d+)\)\s*$")
FIG_RE = re.compile(r"^!\[[^\]]*\]\[img(\d+)\]\s*$")
SNIP_RE = re.compile(r"^@@(\d+)@@\s*$")
LABEL_RE = re.compile(r"^\*\*(.+?)\*\* — (.+)$")
BUS_RE = re.compile(r"^\*\*(.+?)\*\* · (.+)$")
PINROW_RE = re.compile(r"^(J\d) \(1 → (\d+)\) — (.+)$")


def parse_md(lines: list[str]) -> list[dict]:
    pages: list[dict] = []
    cur: dict | None = None
    sec: dict | None = None
    i = 0
    n = len(lines)

    def new_section(heading: str | None):
        nonlocal sec
        sec = {"heading": heading, "blocks": []}
        cur["sections"].append(sec)

    while i < n:
        line = lines[i].rstrip("\n")
        m = re.match(r'^<a id="p(\d+)"></a>', line)
        if m:
            cur = {"page": int(m.group(1)), "title": "", "sections": []}
            pages.append(cur)
            sec = None
            i += 1
            continue
        if cur is None:
            i += 1
            continue
        if line.startswith("```"):
            lang = line[3:].strip() or "text"
            body = []
            i += 1
            while i < n and not lines[i].startswith("```"):
                body.append(lines[i].rstrip("\n"))
                i += 1
            if sec is None:
                new_section(None)
            sec["blocks"].append({"type": "code", "lang": lang, "text": "\n".join(body)})
            i += 1
            continue
        if line.startswith("## "):
            cur["title"] = line[3:].strip()
            sec = None
        elif line.startswith("### "):
            new_section(line[4:].strip())
        elif line.startswith("|"):
            rows = []
            while i < n and lines[i].startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r"-{3,}", c) for c in cells):
                    rows.append(cells)
                i += 1
            if sec is None:
                new_section(None)
            sec["blocks"].append({"type": "table", "head": rows[0], "rows": rows[1:]})
            continue
        elif line.strip():
            if sec is None:
                new_section(None)
            b = sec["blocks"]
            if (m := FIG_RE.match(line)) or (m := SNIP_RE.match(line)):
                b.append({"type": "figure", "img": int(m.group(1))})
            elif m := IDX_RE.match(line):
                b.append({"type": "index", "term": m.group(1), "page": int(m.group(2))})
            elif m := TOC_RE.match(line):
                b.append({"type": "toc", "title": m.group(1), "page": int(m.group(2))})
            elif m := LINK_RE.match(line):
                b.append({"type": "link", "text": m.group(1), "url": m.group(2)})
            elif m := PINROW_RE.match(line):
                b.append({"type": "pinrow", "header": m.group(1), "count": int(m.group(2)), "pins": m.group(3).split(" ")})
            elif m := LABEL_RE.match(line):
                b.append({"type": "label", "label": m.group(1), "text": m.group(2)})
            elif m := BUS_RE.match(line):
                b.append({"type": "busline", "bus": m.group(1), "board": m.group(2)})
            else:
                b.append({"type": "para", "text": line.strip()})
        i += 1
    # drop empty sections
    for p in pages:
        p["sections"] = [s for s in p["sections"] if s["blocks"] or s["heading"]]
    return pages


# ---------------------------------------------------------------- english replay
def replay_english(build_dir: Path) -> tuple[list[str], list[tuple[int, tuple[float, float, float, float]]]]:
    """Execute booken.py with drawing stubs, return (md lines, snips)."""
    src = (build_dir / "booken.py").read_text("utf-8")
    cut = src.find("from pypdf import")
    if cut > 0:
        src = src[:cut]  # never re-write the PDF
    # remove the import lines for reportlab, the stub provides the names
    src = re.sub(r"^from reportlab[^\n]*\n", "", src, flags=re.M)

    class Any:
        def __init__(self, *a, **k):
            pass

        def __getattr__(self, name):
            return lambda *a, **k: Any()

    fm = types.SimpleNamespace(
        registerFont=lambda *a, **k: None,
        stringWidth=lambda s, f, z: len(str(s)) * float(z) * 0.5,
    )

    def simple_split(text, font, size, width):
        # word wrap estimate; only used for layout, not for content
        return [text]

    g = {
        "__name__": "booken_replay",
        "Canvas": Any,
        "fm": fm,
        "TTFont": lambda *a, **k: None,
        "HexColor": lambda x: x,
        "simpleSplit": simple_split,
    }
    import os

    old = os.getcwd()
    os.chdir(build_dir)
    try:
        import contextlib

        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(src, "booken.py", "exec"), g)
    finally:
        os.chdir(old)
    md = "\n".join(g["md"]).split("\n")
    return md, g["snips"]


def norm_text(s: str) -> str:
    s = unicodedata.normalize("NFKC", s)
    return re.sub(r"\s+", "", s)


def para_texts(pages: list[dict]):
    for p in pages:
        for s in p["sections"]:
            # module card headings are composed ("M001 · SHT40") and drawn in two runs in the PDF
            if s["heading"] and not re.match(r"^M\d{3} · ", s["heading"]):
                yield p["page"], s["heading"]
            for b in s["blocks"]:
                if b["type"] in ("para",):
                    yield p["page"], b["text"]
                elif b["type"] == "label":
                    yield p["page"], b["text"]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=str(ROOT.parent), help="folder with the original publication files")
    ap.add_argument("--skip-figures", action="store_true")
    args = ap.parse_args()
    src = Path(args.src).resolve()
    OUT.mkdir(parents=True, exist_ok=True)

    files = {
        "hu_json": src / "ESP32-modulok.json",
        "en_json": src / "ESP32-modules-EN.json",
        "hu_md": src / "ESP32-HA.md",
        "hu_pdf": src / "ESP32-HA.pdf",
        "en_pdf": src / "ESP32-HA-EN.pdf",
    }
    manifest = {"note": "Hashes of the untouched original publication files used by this extraction.", "files": {}}
    for k, p in files.items():
        if not p.exists():
            print(f"missing source file: {p}", file=sys.stderr)
            return 1
        manifest["files"][k] = {"name": p.name, "bytes": p.stat().st_size, "sha256": sha256(p)}
    shutil.copyfile(files["hu_json"], OUT / "ESP32-modulok.json")
    shutil.copyfile(files["en_json"], OUT / "ESP32-modules-EN.json")

    # ---------------- Hungarian
    raw = files["hu_md"].read_text("utf-8").split("\n")
    img_lines = {}
    body = []
    for ln in raw:
        m = re.match(r"^\[img(\d+)\]: data:image/(\w+);base64,(.*)$", ln)
        if m:
            img_lines[int(m.group(1))] = (m.group(2), m.group(3))
        else:
            body.append(ln)
    # cut the trailing json block, it is imported separately
    try:
        jstart = next(i for i, l in enumerate(body) if l.startswith("```json"))
        md_json = body[jstart + 1 : next(i for i in range(jstart + 1, len(body)) if body[i].startswith("```"))]
        md_records = json.loads("\n".join(md_json))
        body = body[:jstart]
    except StopIteration:
        md_records = []
    hu_pages = parse_md(body)
    # the json heading page (last) has no anchor; fine.

    # ---------------- English
    en_md, snips = replay_english(src / ".build")
    en_pages = parse_md(en_md)

    # ---------------- verify english text against the PDF text layer
    import pypdfium2 as pdfium

    def pdf_page_texts(path: Path) -> dict[int, str]:
        doc = pdfium.PdfDocument(str(path))
        out = {}
        for i in range(len(doc)):
            tp = doc[i].get_textpage()
            out[i + 1] = norm_text(tp.get_text_range())
        return out

    en_pdf_text = pdf_page_texts(files["en_pdf"])
    hu_pdf_text = pdf_page_texts(files["hu_pdf"])

    def coverage(pages, pdf_text):
        ok, miss = 0, []
        for page, t in para_texts(pages):
            if norm_text(t) in pdf_text.get(page, ""):
                ok += 1
            else:
                miss.append({"page": page, "text": t[:120]})
        return ok, miss

    en_ok, en_miss = coverage(en_pages, en_pdf_text)
    hu_ok, hu_miss = coverage(hu_pages, hu_pdf_text)

    # ---------------- figures
    figures = []
    if not args.skip_figures:
        from PIL import Image

        for lang in ("hu", "en"):
            (FIG / lang).mkdir(parents=True, exist_ok=True)
        # map img index -> page from HU md
        img_page = {}
        for p in hu_pages:
            for s in p["sections"]:
                for b in s["blocks"]:
                    if b["type"] == "figure":
                        img_page[b["img"]] = p["page"]
        for idx, (fmt, b64) in sorted(img_lines.items()):
            im = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
            name = f"fig{idx:03d}.webp"
            im.save(FIG / "hu" / name, "WEBP", quality=82, method=6)
            figures.append({"img": idx, "page": img_page.get(idx), "file": name, "w": im.width, "h": im.height})
        # english crops from the PDF with the generator's snapshot rectangles
        doc = pdfium.PdfDocument(str(files["en_pdf"]))
        scale = 2.2
        for idx, (page, (x, a, e, b)) in enumerate(snips):
            pg = doc[page - 1]
            bmp = pg.render(scale=scale).to_pil().convert("RGB")
            box = tuple(int(round(v * scale)) for v in (x, a, e, b))
            crop = bmp.crop(box)
            name = f"fig{idx:03d}.webp"
            crop.save(FIG / "en" / name, "WEBP", quality=82, method=6)
            for f in figures:
                if f["img"] == idx:
                    f["en_w"], f["en_h"] = crop.width, crop.height
                    if f["page"] != page:
                        f["page_mismatch"] = page
    # ---------------- index pages
    def index_of(pages):
        out = []
        for p in pages:
            for s in p["sections"]:
                for b in s["blocks"]:
                    if b["type"] == "index":
                        out.append({"term": b["term"], "page": b["page"]})
        return out

    write = lambda name, obj: (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", "utf-8")
    write("chapters.hu.json", hu_pages)
    write("chapters.en.json", en_pages)
    write("index.hu.json", index_of(hu_pages))
    write("index.en.json", index_of(en_pages))
    write("figures.json", figures)
    write("md-records.json", md_records)
    manifest["extraction"] = {
        "hu_pages": len(hu_pages),
        "en_pages": len(en_pages),
        "en_text_blocks_verified_in_pdf": en_ok,
        "en_text_blocks_not_found": len(en_miss),
        "hu_text_blocks_verified_in_pdf": hu_ok,
        "hu_text_blocks_not_found": len(hu_miss),
        "figures": len(figures),
        "snips_en": len(snips),
        "md_json_records": len(md_records),
    }
    manifest["not_found_samples"] = {"en": en_miss[:20], "hu": hu_miss[:20]}
    write("manifest.json", manifest)
    print(json.dumps(manifest["extraction"], indent=1))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
