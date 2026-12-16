# Adatbővítési útmutató

Minden adat a `data/` mappában van, JSON-fájlokban. Szerkesztés után futtasd ezt:

```bash
npm run data      # import + validálás → reports/import-diff.md, reports/validation-report.md
npm test          # elfogadási próbák
```

Ha az import vagy a validálás **hibát** ad, a build leáll, és hibás adat nem jelenhet meg. A hibaüzenet megnevezi a rekord azonosítóját és a mezőt, például `M005 text.caution.en: missing English text`.

## Alapszabályok

1. **Az eredeti kártyák (M001–M070) szövegét ne írd át** a `data/source/` fájlokban. Javítást a `data/curated/` alá tegyél:
   - `publication-enrichment-*.json` rekordja `fixes` mezővel, vagy
   - `corrections.json`.

   Így az eredeti és a javított változat is látszik.
2. **Ismeretlen értéket ne találj ki.** A `status` értéke `unknown`, a `v` értéke `null` legyen. Az ismeretlen érték soha nem lesz 0 V vagy „nem”.
3. **Minden állításhoz forrás kell** (`sources`: `u` URL, `t` cím, `st` státusz, `d` dátum).
   - Elsődleges források: az Espressif dokumentációja, a gyártói adatlap és az ESPHome komponensoldala.
   - A fórum csak gyakorlati tapasztalatként szerepelhet.
4. **Mindkét nyelv kötelező** (`{ "en": "…", "hu": "…" }`). A validálás ellenőrzi:
   - hogy egyik oldal se legyen üres;
   - hogy a feszültségek egyezzenek (például „5 V” kontra „3,3 V” **hiba**);
   - a számok egyezését (eltérés esetén figyelmeztetés);
   - az elavult fordítást: ha az angol szöveg megváltozott, a `translation-lock.json` alapján jelez.

## Értékállapotok

| `st` | Jelentés | A felületen |
|---|---|---|
| `ver` | Letöltve és ellenőrizve a hivatkozott oldalon | ✓ ellenőrzött |
| `pub` | A kiadvány állítása | 📘 kiadvány |
| `ds` | Tipikus adatlapérték, nincs újraellenőrizve | ≈ tipikus, ellenőrizendő (összehasonlításban nem nyerhet) |
| `unknown` | Nem ismert | ? ismeretlen (szűrésnél kimarad, és megszámoljuk) |
| `na` | Nem értelmezhető (például passzív alkatrész tápja) | – |
| `unsupported` | Igazoltan nem támogatott | ✕ |

## Új modul (kutatási bővítés)

A modult a `data/research/` megfelelő fájljába vedd fel, új `R…` azonosítóval. Az azonosító nem változhat. A sémát a `src/lib/build/schemas.ts` adja (Zod, `strict`). Rövid minta:

```json
{
  "id": "R032",
  "name": "SHT41",
  "names": { "en": "SHT41 temperature and humidity sensor", "hu": "SHT41 hőmérséklet- és páraszenzor" },
  "category": "temp-humidity",
  "kind": "chip",
  "chip": "SHT41",
  "bus": ["i2c"],
  "addresses": [{ "v": "0x44", "default": true }],
  "supply": { "min": 1.08, "max": 3.6, "st": "ds" },
  "logic": "3.3",
  "q": ["temperature", "humidity"],
  "roles": ["sensor"], "rooms": ["living"], "tasks": ["climate"], "tech": ["capacitive-rh"],
  "text": {
    "description": { "en": "…", "hu": "…" },
    "application": { "en": "…", "hu": "…" },
    "caution": { "en": "…", "hu": "…" }
  },
  "wiring": {
    "status": "typical",
    "refBoard": "esp32-devkitc-v4",
    "pins": [
      { "board": "3V3", "module": { "en": "VIN", "hu": "VIN" } },
      { "board": "GND", "module": { "en": "GND", "hu": "GND" } },
      { "board": "GPIO21", "module": { "en": "SDA", "hu": "SDA" } },
      { "board": "GPIO22", "module": { "en": "SCL", "hu": "SCL" } }
    ]
  },
  "esphome": { "platforms": ["sht4x"], "support": "official" },
  "params": [{ "k": "acc-rh", "v": 1.8, "st": "ds" }],
  "difficulty": 1,
  "sources": [{ "u": "https://esphome.io/components/sensor/sht4x/", "t": "ESPHome – sht4x", "st": "ver", "d": "2026-12-15" }]
}
```

Szabályok a modulhoz:

- **Kategória és címkék.** A `category`, `q`, `roles`, `rooms`, `tasks` és `tech` csak a `data/taxonomy.json` kulcsait használhatja. Új kulcsot oda kell felvenni, mindkét nyelven.
- **Paraméterek.** A paraméterkulcsok (`k`) a `data/params.json` fájlban vannak, mértékegységgel. A `better` mező (`lower` vagy `higher`) dönti el, mi számít jobbnak az összehasonlításban.
- **Bekötés.**
  - Csak a referencia-panelre (ESP32-DevKitC V4) adj meg bekötést.
  - Ha nem ellenőrizhető, ezt írd: `"status": "needs-check"`, a `pins` legyen üres, és add meg az okot (`reason`).
  - Ilyenkor a tervező nem generál YAML-t.
- **5 V-os logika.** Ha egy modulkimenet az ESP-lábra megy, a jel `cond` mezőjébe írd be az osztót vagy a szintillesztőt. Enélkül a validálás hibát ad.
- **Változat és hordozópanel.** A változat a `variants` mezőbe kerül. A hordozópanel (például GY-521) `kind: "carrier"` értéket kap, mellette `chip` és `carrierName` mezőt.

## Szinonimák (EN–HU keresés)

A `data/synonyms.json` három részből áll:

- **`intents`:** a kifejezést szűrőchippé alakítja (`set.q`, `set.bus`, `set.tech`). Minta:
  ```json
  { "id": "humidity", "set": { "q": ["humidity"] }, "en": ["humidity", "rh", "relative humidity"], "hu": ["páratartalom", "pára", "nedvesség"] }
  ```
  A `note` mezőben (EN/HU) magyarázat adható a találatok fölé. Ilyen például a „valódi CO₂” és az eCO₂ különbsége.
- **`groups`:** szöveges VAGY-bővítés, például `reed switch` és `reed kontaktus`.
- **`stop`:** elhagyható töltelékszavak nyelvenként.

Ékezet, kötőjel, tizedesvessző és alsó index nem kell külön változatként; a normalizálás kezeli őket.

Mozgást és álló jelenlétet ne vonj össze: ez a `motion` és a `presence-static` kulcs.

## Feladatok, panelek, projektek

- **Feladatok:** `data/tasks.json`.
  - `strong`: biztos kulcsmondatok.
  - `keywords`: legalább két találat kell.
  - `need`: kötelező mért mennyiség.
  - `prefer`: súlyok.
  - `boost`: kiemelt modulok.
- **Panelek:** `data/boards/boards.json`. Lábmodell csak ellenőrzött gyártói tüsketábla alapján kerülhet a `pinouts.json` fájlba. A lábsor formátuma: `[sorszám, felirat, gpio|null, típus, funkciók, jelzők]`. Ellenőrizetlen panelnél ne legyen `pinout`.
- **Projektek:** `data/projects/projects.json`, valamint `data/projects/yaml/*.yaml`.
  - A YAML-ban mindig `!secret` szerepeljen.
  - Validálás:
    ```bash
    python -I scripts/validate_esphome.py
    ```
    Ehhez a rögzített ESPHome-verzió kell: `pip install esphome==2026.11.3`. Az eredmény a `data/examples/validation.json` fájlba kerül, és a felületen állapotként látszik: *részlet*, *validált*, *lefordított* vagy *hardveren tesztelt*. Hardveres tesztet csak ténylegesen elvégzett próba után jelölj.

## Felületi szövegek

A felületi szövegek az `src/i18n/en.json` és `src/i18n/hu.json` fájlokban vannak:

- A kulcskészletnek azonosnak kell lennie; ezt teszt ellenőrzi.
- A helyőrzőknek (`{n}`) is egyezniük kell.
- A felhasználó saját jegyzeteit sosem fordítjuk.

## Tömeges import: panelek, kijelzők, komponensek (2. kiadás)

A kutatási jelöltek a `data/boards/catalog/*.json`, a `data/research/esphome-components.json` és a `data/research/edition2-x.json` fájlokban vannak. A weboldalra csak a jóváhagyott rekordok kerülnek (`data/catalog/approved/*.json`).

```bash
npm run intake                      # normalizálás, séma, duplikátumszűrés, változásjelentés → reports/intake.md
npm run intake -- --links           # ugyanez élő linkellenőrzéssel (HEAD, majd GET)
npm run intake -- --approve all     # vagy: --approve id1,id2 – csak ezek kerülnek a jóváhagyott fájlba
npm run import                      # összefésülés a 2. kiadás adataival → reports/edition2-merge.md
```

- **Duplikátum:** azonos azonosító, B/D/X-kód vagy normalizált név. A gazdagabb rekord marad. Az 1. kiadásban már szereplő panel nem kerül be másodszor.
- **Változás:** a jelentés mezőnként sorolja fel, mi változott egy már jóváhagyott rekordhoz képest. Változott rekord csak újbóli `--approve` után jut ki.
- **Hiányzó adat:** fotó, dokumentáció, kapcsolási rajz, méret, mechanika, ESPHome-board. Az összesítés a `npm run report` paranccsal frissíthető (`docs/STATISZTIKA-ES-HIANYOK.md`).
- **Kódok:** a B/D/X-kódok stabilak, a meglévő slugokat (`id`) ne nevezd át. A D001–D003 két SKU-ra bomlik, de mindkettő megtartja a D-kódot.
- **Képek:**
  - Szabad licencű fotó a `photo` mezőbe kerülhet, `license` és `credit` megadásával.
  - Nem igazolt licencű képet csak linkelj a forrásoldalra; ne töltsd fel.
  - Az ESPBoards-lábkiosztást csak beágyazzuk, CC BY-NC 4.0 jelöléssel. Az ESPBoards oldalait ne scrape-eld (ÁSZF); csak a szerző által átadott `data/edition2/external-links.json` URL-jeit használd.

## Kidolgozott válaszok (feladat szerinti választó)

A `/choose` oldal válaszai a `data/answers/answers.json` fájlban vannak, a YAML-ek a `data/answers/yaml/` mappában. Egy új válasz így készül:

1. Vegyél fel egy `A7` rekordot: kérdés, kulcsszavak ékezet nélkül mindkét nyelven, indoklás, `picks` (meglévő board/display/module/project azonosítók), kiegészítők, bekötés, korlátok, ellenőrzés.
2. Írd meg a teljes YAML-t `A7-….yaml` néven. A titkok `!secret` hivatkozással szerepeljenek.
3. Futtasd a `python -I scripts/validate_esphome.py` parancsot: a válasz csak `esphome config` átmenet után kap „validálva” jelölést.
4. Az `npm run import` leáll, ha egy `picks` azonosító nem létezik.
