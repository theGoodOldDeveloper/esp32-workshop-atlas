# ESP32 • Home Assistant Workshop Atlas / Műhelyatlasz

A bilingual (English / Hungarian) web app built from the *ESP32 How To & Sensors* atlas. It helps you go from a problem to the right sensor or board, check its wiring and pins, and get it into Home Assistant with ESPHome. It works offline after the first visit.

Production: **https://esp32.thegoodolddeveloper.cloud**

> **Magyarul:** a telepítés lépései a [docs/TELEPITES.md](docs/TELEPITES.md) fájlban, az adatok bővítése a [docs/ADATBOVITES.md](docs/ADATBOVITES.md) fájlban található. A VPS-üzemeltetőnek szóló, bemásolható utasítás: [docs/VPSADMIN-PROMPT.md](docs/VPSADMIN-PROMPT.md). Átadási jelentés: [docs/ATADAS.md](docs/ATADAS.md).
>
> The PDF publication itself is not part of this repository; it is sent by e-mail through the subscription form.

## What is inside

- **Catalog:** 101 modules and sensors.
  - 70 publication cards `M001–M070`, imported unchanged.
  - 31 research extensions `R001–R031`.
- **Boards:** 19 boards and 11 chip families. Five boards have verified, interactive SVG + table pinouts (ESP32-DevKitC V4, C3-DevKitM-1, S3-DevKitC-1 v1.1, C6-DevKitC-1 v1.2, H2-DevKitM-1).
- **Tasks and projects:** 14 task guides and 8 end-to-end Home Assistant projects.
- **ESPHome examples:** 15 examples (7 publication snippets and 8 project files). All were validated with `esphome config` using the pinned ESPHome **2026.11.3**. They are not compiled and not hardware-tested.
- **Offline bilingual search:**
  - Each module is indexed once in both languages.
  - Handles accents, hyphens, decimal commas, subscripts, I²C addresses and part numbers.
  - Tells supply voltage apart from logic level.
  - Recognises tasks, offers removable "understood as" chips and suggests fixes for typos.
- **Filters:**
  - OR within a group, AND between groups, plus "has all of" and exclusions.
  - A numeric supply filter that counts unknown values instead of treating them as 0.
  - All state lives in the URL.
  - Suggests which filter to relax, but never relaxes the electrical ones.
- **Wiring planner:**
  - Checks GPIO functions (flash, input-only, strapping, USB, UART0, PSRAM, ADC2 + Wi-Fi), pin conflicts and I²C address conflicts per bus.
  - Also checks UART count, supply rail and 5 V logic.
  - Board swap re-checks everything.
  - Exports BOM, wiring CSV and plan JSON. ESPHome YAML is generated only on the reference board for clean plans.
- **Compare:** 2–4 modules side by side, with an "only differences" option. Uncertain values never win.
- **Favourites and notes:** stored on the device by ID and never translated. They can be exported and imported.
- **PDF button:** "Get both PDFs" / "Kérem mindkét PDF-et" opens the MailerLite form in a new tab.
  - One e-mail contains both links.
  - The PDFs are never served, bundled, indexed or cached.

## Requirements

- Node.js 22 (20.18+ works)
- npm (`.npmrc` sets `legacy-peer-deps`)
- Optional: Python 3.12 with `esphome==2026.11.3` for `scripts/validate_esphome.py`
- Optional: Docker for deployment

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Install dependencies |
| `npm run dev` | Development server on http://localhost:3000 (redirects to `/en` or `/hu`) |
| `npm run data` | Import (`scripts/import.ts`) and validate (`scripts/validate.ts`). Writes `src/generated/*`, `public/data/*`, `reports/*` |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest): import, language negotiation, search acceptance, validation, filters, planner, compare |
| `npm run build` | Data + Next.js production build + offline precache manifest (`public/precache.json`, `public/sw.js`) |
| `npm start` | Run the standalone production server (`PORT`, default 3000) |
| `npm run test:e2e` | Browser tests (Playwright, local Chrome) against the production build on port 3100. Run `npm run build` first |
| `python -I scripts/validate_esphome.py` | Validate all ESPHome examples with the pinned ESPHome version. Writes `data/examples/validation.json` |

`npm run check` runs data, typecheck, lint and unit tests in one go.

## Routes

`/en/...` and `/hu/...` hold the same pages. A path without a language (e.g. `/` or `/modules?q=bme280`) is redirected using:

1. the saved manual choice (`lang` cookie),
2. the `Accept-Language` q-weights,
3. English.

The query string is kept. Offline, the service worker uses the saved choice and then `navigator.languages`.

| Path | Page |
|---|---|
| `/{lang}` | Home: search, tasks, what's new, PDF section |
| `/{lang}/tasks`, `/{lang}/tasks/{id}` | Task guides with ranked modules |
| `/{lang}/boards`, `/{lang}/boards/{id}` | Boards, families, interactive pinouts (`?pin=J3-9&hl=adc1`) |
| `/{lang}/modules` | Search + filters + cards/table (`?q=…&bus=i2c&meas=humidity&view=table&sort=name`) |
| `/{lang}/modules/{id}` | Module page: decision summary → parameters → wiring → example → troubleshooting → alternatives → sources |
| `/{lang}/planner` | Wiring planner (`?board=…`, `?add=M005`, `?project=P02`) |
| `/{lang}/esphome`, `/{lang}/projects/{id}` | ESPHome examples, full projects |
| `/{lang}/troubleshooting` | Bench checks + every module/project symptom |
| `/{lang}/compare?ids=M001,M005&diff=1` | Comparison |
| `/{lang}/guide`, `/{lang}/guide/{page}` | The publication, page by page (page numbers match the PDF) |
| `/{lang}/favorites`, `/{lang}/about` | Favourites/notes, sources/corrections/data version |
| `/api/health` | Health check (JSON, `dataVersion`) |
| `/local-pdf/{lang}#page=N` | **Development only** (or `ENABLE_LOCAL_PDF=1`): serves the local PDF for source checks |

## Data model and pipeline

The main inputs are in `data/`. Originals are copied to `data/source/` and are never edited.

1. `data/source/ESP32-modules-EN.json` and `ESP32-modulok.json` are the 70 cards. They are keyed by `id` and kept untouched as `original`.
2. `data/curated/publication-enrichment-*.json` adds typed fields to the publication cards:
   - parameters with units and a status per value (`ver`, `pub`, `ds`, `unknown`, `na`, `unsupported`),
   - supply and logic level, address options, relations, troubleshooting and fixes.
3. `data/research/*.json` holds the research extensions, each with sources.
4. `data/boards/`, `data/tasks.json`, `data/projects/`, `data/synonyms.json`, `data/taxonomy.json` and `data/params.json` hold boards, tasks, projects, the EN–HU synonym dictionary and labels.
5. `scripts/import.ts` runs Zod validation and builds a deterministic catalog. Records are sorted by id and the data version is a hash. It also writes a machine-readable diff to `reports/import-diff.md` and `reports/import-report.json`.
6. `scripts/validate.ts` checks:
   - translation pairs, where a voltage mismatch is an error,
   - taxonomy keys, relations and electrical rules,
   - pins against the reference board, and UI dictionary parity.

   It writes `reports/validation-report.md`.

Unknown values stay unknown. They are never turned into `0`, `false` or "no".

## Deployment

See [docs/TELEPITES.md](docs/TELEPITES.md) (Hungarian): Docker Compose behind Nginx Proxy Manager, `.env.example`, health check and update steps.

## Tests

- **Unit tests:** `tests/unit/*.test.ts`
- **Browser tests:** `tests/e2e/atlas.spec.ts`, run at desktop and 360 px, in both languages, plus offline

For the latest run, see the handover report.
