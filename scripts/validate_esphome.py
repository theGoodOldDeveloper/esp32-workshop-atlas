"""Validate every ESPHome example of the atlas with a pinned ESPHome version.

Usage:  python -I scripts/validate_esphome.py [path-to-esphome-executable]

* Project files: data/projects/yaml/*.yaml (complete configurations).
* Q&A answer files: data/answers/yaml/*.yaml (complete configurations).
* Publication snippets: code blocks on pages 54-59 of data/source/chapters.en.json,
  each merged with the base configuration of page 53 (as the publication says:
  "Try each subsequent block separately with this file").

Runs `esphome config` (schema + pin validation, no compile, no hardware) in a
temporary folder with dummy secrets and writes data/examples/validation.json.
The pinned version is checked: a different ESPHome version is refused.
"""
from __future__ import annotations

import datetime as _dt
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

PINNED = "2026.11.3"
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "examples" / "validation.json"
SECRETS = """wifi_ssid: "atlas-test"
wifi_password: "atlas-test-password"
api_key: "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
ota_password: "atlas-test-ota"
"""


def publication_examples() -> list[tuple[str, str, int]]:
    pages = json.loads((ROOT / "data/source/chapters.en.json").read_text(encoding="utf-8"))
    base = None
    found: list[tuple[str, str, int]] = []
    for pg in pages:
        for sec in pg["sections"]:
            for b in sec["blocks"]:
                if b["type"] != "code":
                    continue
                if pg["page"] == 53:
                    base = b["text"]
                elif 54 <= pg["page"] <= 59:
                    found.append((f"pub-p{pg['page']}", b["text"], pg["page"]))
    if base is None:
        raise SystemExit("base configuration (page 53) not found")
    return [(eid, base.rstrip() + "\n\n" + snippet.strip() + "\n", page) for eid, snippet, page in found]


def run(exe: str, folder: pathlib.Path, name: str) -> tuple[bool, str]:
    proc = subprocess.run([exe, "config", name], cwd=folder, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=600)
    out = (proc.stdout + "\n" + proc.stderr).strip()
    ok = proc.returncode == 0
    # keep only the useful tail of the log
    lines = [l for l in out.splitlines() if "INFO" not in l or "invalid" in l.lower()]
    return ok, "\n".join(lines[-40:]) if not ok else ""


def main() -> None:
    exe = sys.argv[1] if len(sys.argv) > 1 else (shutil.which("esphome") or "esphome")
    ver = subprocess.run([exe, "version"], capture_output=True, text=True).stdout.strip()
    if PINNED not in ver:
        raise SystemExit(f"ESPHome {PINNED} required, found: {ver!r}")
    items: list[dict] = []
    with tempfile.TemporaryDirectory() as tmp:
        folder = pathlib.Path(tmp)
        (folder / "secrets.yaml").write_text(SECRETS, encoding="utf-8")
        jobs: list[tuple[str, str, str, int | None]] = []
        for f in sorted((ROOT / "data/projects/yaml").glob("*.yaml")):
            jobs.append((f.stem.split("-")[0], f.read_text(encoding="utf-8"), "project", None))
        for f in sorted((ROOT / "data/answers/yaml").glob("*.yaml")):
            jobs.append((f.stem.split("-")[0], f.read_text(encoding="utf-8"), "answer", None))
        for eid, text, page in publication_examples():
            jobs.append((eid, text, "publication", page))
        for eid, text, kind, page in jobs:
            name = f"{eid.lower()}.yaml"
            (folder / name).write_text(text, encoding="utf-8")
            ok, log = run(exe, folder, name)
            print(f"{eid:10s} {'OK ' if ok else 'ERR'}", flush=True)
            if not ok:
                print(log)
            items.append({"id": eid, "kind": kind, "page": page, "ok": ok, "log": log})
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "esphome": PINNED,
        "date": _dt.date.today().isoformat(),
        "method": "esphome config (schema and pin validation; not compiled; not hardware-tested)",
        "results": items,
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    bad = [i["id"] for i in items if not i["ok"]]
    print(f"{len(items) - len(bad)}/{len(items)} valid" + (f"; failed: {', '.join(bad)}" if bad else ""))


if __name__ == "__main__":
    main()
