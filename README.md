# ESP32 • Home Assistant Workshop Atlas / Műhelyatlasz

A bilingual (English / Hungarian) web app built from the *ESP32 How To & Sensors* atlas. It helps you go from a problem to the right sensor or board, check its wiring and pins, and get it into Home Assistant with ESPHome. It works offline after the first visit.

Production: **https://esp32.thegoodolddeveloper.cloud**

> **Magyarul:** a telepítés lépései a [docs/TELEPITES.md](docs/TELEPITES.md) fájlban, az adatok bővítése a [docs/ADATBOVITES.md](docs/ADATBOVITES.md) fájlban található. A VPS-üzemeltetőnek szóló, bemásolható utasítás: [docs/VPSADMIN-PROMPT.md](docs/VPSADMIN-PROMPT.md). Átadási jelentés: [docs/ATADAS.md](docs/ATADAS.md).
>
> The PDF publication itself is not part of this repository; it is sent by e-mail through the subscription form.

## What is inside

Second edition (v2): the 138-page publication, its 24 displays (D001–D024), 24 additional boards (B201–B224), 23 X records and the research catalogue are merged into one database.

- **Catalog:** 285 modules and sensors.
  - 70 publication cards `M001–M070`, imported unchanged.
  - 31 research extensions `R001–R031`, X records `X001–X027` and brief component sheets `E…`.
  - Each brief sheet lists the Home Assistant integrations separately (ESPHome, ZHA, Zigbee2MQTT, MQTT, Matter, HomeKit); an unverified one is shown as such.
- **Boards:** 235 boards in 11 chip families. They are searchable by code (`B216`, `POE2`), name or spec and have facet filters in the URL. Five boards have verified, interactive SVG + table pinouts (ESP32-DevKitC V4, C3-DevKitM-1, S3-DevKitC-1 v1.1, C6-DevKitC-1 v1.2, H2-DevKitM-1).
- **Displays:** 145 displays and touch panels.
  - Filter by size, resolution, aspect, touch, interface, chip, PSRAM, network, PoE and measured outline, with an "include unknown" toggle.
  - Compare 2–4 displays with "only differences".
  - An unknown display profile is shown as *not identified*, and touch is never marked as tested.
  - The XIAO D001–D003 come as two SKUs each with the same D code; the nRF52840 version is not an ESP32.
- **Mounting:** the four outer dimensions, a gap calculator for a printed test piece (192.96 × 110.76 + 0.30 mm per side → 193.56 × 111.36), a measurement sheet, FreeCAD steps and the DOOMester sample project.
- **Task chooser (`/choose`):** worked answers to six questions, each with rationale, compatible devices, accessories, wiring, limits, a check step and an ESPHome YAML validated with `esphome config`. The six questions: a 7" touch wall panel, a battery node, a tank level sensor, Ethernet/PoE, a voice satellite and a filament humidity monitor.
- **Images:** 76 sanitised edition-2 SVG illustrations, plus ESPBoards pinouts embedded from their site with a CC BY-NC 4.0 credit. Product photos are only linked, never re-hosted.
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
| `python -I scripts/validate_esphome.py` | Validate all ESPHome examples (publication, projects, worked answers) with the pinned ESPHome version. Writes `data/examples/validation.json` |
| `npm run intake [-- --links] [-- --approve all\|id,…]` | Bulk import of research records. Normalises, validates, dedupes by id/code/name, reports new/changed/removed records, missing images/docs and (with `--links`) broken links. Only approved records reach the site (`data/catalog/approved/`). Report: `reports/intake.md` |
| `npm run extract:edition2` | Re-extract the edition-2 hand-over (pages 65–138, index, SVG illustrations) into `data/edition2`, `data/source/pages-ed2.*.json` and `public/figures/ed2` |
| `npm run pdf [-- --lang hu]` | Database PDF in HU and EN (`out/pdf/`, gitignored): clickable contents with page numbers, answers with YAML, boards, displays, modules with wiring tables and sketches, alphabetical index |
| `npm run report` | Device statistics and missing-data list (`docs/STATISZTIKA-ES-HIANYOK.md`) |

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
| `/{lang}/boards`, `/{lang}/boards/{id}` | Board explorer (`?q=…&fam=esp32-c6&feat=poe&unk=1`), families, interactive pinouts (`?pin=J3-9&hl=adc1`) |
| `/{lang}/displays`, `/{lang}/displays/{id}` | Display explorer and compare (`?q=7%20col&touch=capacitive&cmp=a,b`) |
| `/{lang}/mounting` | Dimensions, gap calculator (`?w=192.96&h=110.76&gap=0.3`), measurement sheet, DOOMester |
| `/{lang}/choose` | Task chooser with worked answers (`?q=…`) |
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
3. `data/research/*.json` holds the research extensions, each with sources. `data/boards/catalog/*.json` holds board and display candidates, and `data/catalog/approved/` holds the records approved by `npm run intake`. `data/edition2/` holds the edition-2 hand-over, and `data/answers/` the worked answers with their YAML.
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
