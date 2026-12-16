# Átadási jelentés – ESP32 • Home Assistant műhelyatlasz

Dátum: 2026-12-16 (v2.0.0) · Adatverzió: `2026.12.16-cfb38a2fc3` · Repó: https://github.com/theGoodOldDeveloper/esp32-workshop-atlas

## 0. Második kiadás (v2.0.0)

**Változások**

- **Kiadvány:** a 138 oldalas második kiadás került be: az útmutató 65–138. oldala, az új betűrendes mutató (566 tétel, a 130. oldaltól) és 76 megtisztított SVG-illusztráció. Az oldalakon a kódok (M/R/X/B/D/P) az atlasz oldalaira mutatnak.
- **Adatbázis:**
  - 235 panel, 145 kijelző és 285 modul, ebből 184 rövid adatlap.
  - A B201–B224, D001–D024 és X001–X027 kódok stabilak, a meglévő slugok nem változtak.
- **Panelek oldal:** kódra, névre és paraméterre is kereső szűrhető lista. A szűrők az URL-ben vannak, és nyelvváltás után is megmaradnak.
- **Kijelzők (`/displays`):**
  - Méret, felbontás, képarány, érintés, interfész, lapka, PSRAM, hálózat, PoE, mért méret szerint szűrhető.
  - „Ismeretlen is” kapcsoló, és 2–4 kijelző összehasonlítása „csak a különbségek” móddal.
  - Az érintés sehol nem „tesztelt”, az azonosítatlan kijelzőprofil „nincs azonosítva”.
- **Beépítés (`/mounting`):**
  - A négy méret és a résszámoló (192,96 × 110,76 + 0,30 mm/oldal → 193,56 × 111,36), próbatestként jelölve.
  - Mérőlap, FreeCAD-lépések, szoftverlehetőségek és a DOOMester négy mintaterve.
- **Feladat szerinti választó (`/choose`):** hat kidolgozott válasz. Mindegyikben indoklás, kompatibilis eszközök, kiegészítők, bekötés, korlátok, ellenőrzés és `esphome config`-gal validált YAML. A modulkereső is jelzi, ha van illeszkedő válasz.
- **Integrációk:** a rövid adatlapokon az ESPHome, ZHA, Zigbee2MQTT, MQTT, Matter és HomeKit külön szerepel; ami nincs igazolva, az „nincs ellenőrizve” jelölést kap.
- **Tömeges import (`npm run intake`):**
  - Normalizálás, séma, duplikátumszűrés és mezőnkénti változásjelentés.
  - Hiányzó kép, dokumentum és rajz jelentése, linkellenőrzés.
  - Csak a jóváhagyott rekordok kerülnek ki.
- **PDF (`npm run pdf`):**
  - HU és EN adatbázis-PDF kattintható, oldalszámos tartalomjegyzékkel.
  - Benne vannak a válaszok YAML-lel, a panelek, a kijelzők, a modulok bekötési táblával és vázlattal, és oldalszámos betűrendes mutató.
  - Kimenet: `out/pdf/` (gitignore, nem publikus). HU 273, EN 272 oldal.
- **Statisztika és hiányok:** az `/about` oldalon eszközstatisztika, a hiányzó adatok listája a `docs/STATISZTIKA-ES-HIANYOK.md` fájlban (`npm run report`).
- **Téma:** sötét az alapértelmezett, a világos téma kapcsolóval választható, és a választás megmarad.
- **Offline:** az új oldalak is bekerültek az offline gyorsítótárba. Adattakarékos módban a háttér-előtöltés elmarad.

**Tesztek (v2)**

| Teszt | Eredmény |
|---|---|
| `npm run check` (import, validálás, TypeScript, ESLint, Vitest) | import rendben; validálás: 0 hiba, 27 figyelmeztetés; **95/95** egységteszt |
| Újraimport | bájtra azonos kimenet, duplikált azonosító nincs |
| ESPHome `esphome config` 2026.11.3 | **20/20** (8 projekt, 6 kiadványrészlet, 6 válasz) |
| `npm run build` | sikeres, 1731 statikus oldal |
| `npm run test:e2e` | **52/52** (asztali és 360 px, mindkét nyelv, offline; új: téma, panelkereső, kijelző-összehasonlítás, beépítés, választó, kiadványoldal-hivatkozások) |
| `npm run check:links` | 1680 oldal, 2691 belső cél, mind rendben |
| PDF-mutató szúrópróba | 40-40 véletlen tétel mindkét nyelven a jelzett oldalon |

**Visszaállítás.** Az előző kiadás a `v1.0.0` taggel érhető el. A VPS-en futtasd: `git fetch --tags && git checkout v1.0.0 && docker compose up -d --build`. Visszatérés az új kiadásra: `git checkout main && git pull && docker compose up -d --build`. Helyi mentés készült a repón kívül (`backups/atlas-v2-2026-12-16.tar.gz`); nem része a repónak.

## 1. Gyors indítás

| Cél | Parancs |
|---|---|
| Telepítés | `npm ci` |
| Fejlesztői szerver | `npm run dev` |
| Éles build | `npm run build` |
| Éles szerver | `npm start` |
| Adat-import és validálás | `npm run data` |
| Típusok, lint és egységtesztek | `npm run check` |
| Böngészős tesztek (build után) | `npm run test:e2e` |
| Linkellenőrzés (futó szerver mellett) | `npm run check:links` |
| ESPHome-validálás | `python -I scripts/validate_esphome.py <esphome.exe>` |
| Docker | `docker compose up -d --build` |

A telepítés lépései a [TELEPITES.md](TELEPITES.md), az adatbővítésé az [ADATBOVITES.md](ADATBOVITES.md) fájlban vannak.

**Helyi címek**

- http://localhost:3000: a böngésző nyelve szerint `/hu`-ra vagy `/en`-re irányít.
- http://localhost:3000/hu/modules?q=páratartalom%20I2C
- http://localhost:3000/hu/planner?project=P02
- http://localhost:3000/en/boards/esp32-devkitc-v4?pin=J3-9
- http://localhost:3000/hu/compare?ids=M001,M005&diff=1
- http://localhost:3000/api/health

## 2. Tartalom számokban

| Elem | Darab |
|---|---|
| Modul/szenzor | **101**: 70 kiadványkártya (M001–M070) és 31 kutatási bővítés (R001–R031) |
| Eredeti kategória | 7, változatlanul |
| Panel | **19**, ebből 8 új. 5 panelnek van ellenőrzött, interaktív lábkiosztása: DevKitC V4, C3, S3, C6, H2 |
| Feladat-útmutató | 14 |
| Teljes HA-projekt | 8 (P01–P08) |
| ESPHome-példa | 15: 7 kiadványrészlet és 8 projekt, mind `esphome config`-gal validálva (ESPHome 2026.11.3) |
| Kiadványoldal | 67 oldal × 2 nyelv, PDF-oldalszámmal egyező hivatkozásokkal |
| Statikus oldal | 445, ebből 418 offline is elérhető |
| Javítás és pontosítás a kiadványhoz | 5, az eredeti szöveg mellett látható |

**Új modulok**

- **Levegő és klíma**
  - Levegőminőség: SCD30, SenseAir S8, SEN55, ENS160, SGP30, PMSA003I.
  - Nyomás és hőmérséklet: DPS368/DPS310, SHTC3, BMP390, TMP117, MLX90614.
- **Jelenlét és távolság:** LD2412, LD2420, MR24HPC1, A02YYUW, VL53L1X.
- **Mérés és vezérlés:** AS5600, INA3221, INA228, NAU7802, PCA9685, MCP3008, MAX31855, MAX17043/48.
- **Fény, RFID, kijelző, hang**
  - Fényérzékelők: APDS9960, TSL2591.
  - RFID: PN532.
  - Hang: DFPlayer Mini.
  - Kijelzők: TM1637, ILI9341 TFT.
- **Áramlásmérő:** YF-S201.

**Új panelek:** M5Stack ATOM Echo, ESP32-S3-BOX-3, ESP32-2432S028R („CYD”), Seeed XIAO ESP32C6, XIAO ESP32S3/Sense, DFRobot FireBeetle 2 C6, ESP32-H2-DevKitM-1, WT32-ETH01.

Minden új adat forrása és ellenőrzési dátuma megjelenik a felületen. A forráslista a `research/RESEARCH-LOG.md` fájlban van.

## 3. Lefuttatott tesztek

| Teszt | Eredmény |
|---|---|
| Import kétszer, eltérő sorrendben | 70 rekord, azonos kimenet. A diff-jelentés a `reports/import-diff.md` és a `reports/import-report.json` fájlban |
| Adatvalidálás | 0 hiba, 4 figyelmeztetés, lásd 6. pont |
| TypeScript (strict) és ESLint | tiszta |
| Egységtesztek (Vitest) | **62/62** (import, nyelv-egyeztetés, keresési elfogadási próbák és EN–HU párok, validálás, szűrők, tervező, összehasonlítás) |
| Böngészős tesztek (Playwright, helyi Chrome, éles build) | **40/40**: asztali és 360 px-es nézet, mindkét nyelv, offline is |
| Linkellenőrzés | 442 oldal, 867 belső cél, mind 200. Saját PDF-re mutató link nincs |
| ESPHome `esphome config` | 14/14 konfiguráció érvényes. A 15 példából kettő egy konfigurációban osztozik |
| Docker-image | sikeresen buildel; a konténer `healthy`, nem root felhasználóval fut, PDF nincs benne |
| Eredeti fájlok | SHA-256 alapján változatlanok: 2 JSON, az MD és mindkét PDF |

**A böngészős tesztek által ellenőrzött elfogadási pontok**

- **Nyelvválasztás és nyelvváltás**
  - hu-HU → `/hu`, en-US → `/en`, fr-FR → `/en`.
  - A kézi választás újranyitás után is megmarad.
  - Nyelvváltáskor az oldal, a keresés, a szűrők, a nézet és az összehasonlítás megmarad.
- **Keresés és oldalak**
  - „humidity” HU felületen és „páratartalom” EN felületen: M005 pontosan egyszer szerepel, a BMP280 nem.
  - reed switch / reed kontaktus → M022 az első.
  - A modul-oldal szakaszsorrendje helyes.
  - Hiányzó fordítási kulcs és vízszintes túlcsordulás 360 px-en nincs.
- **PDF-gomb**
  - Új lapon nyitja a MailerLite-űrlapot, `noopener` beállítással.
  - Az űrlapot a teszt nem tölti ki.
- **Lábkiosztás, tervező, összehasonlítás**
  - A láb kiválasztása URL-be kerül, és kiemeli a táblázatsort.
  - Tervező: I²C-címütközésnél nincs YAML. Második buszra téve van YAML (`i2c_2`). C3-ra cserélve „ellenőrizendő”, YAML nélkül.
  - Az összehasonlítás URL-ből visszaáll, nyelvváltás után is.
- **Offline**
  - Szinkron után nyelvváltás: a kedvenc és a jegyzet megmarad, a 19. oldalra mutató hivatkozás működik.
  - Offline keresés működik.
  - Új lap a `/` címen a mentett nyelvre visz.

**Nem futott (hardver vagy éles környezet kell hozzá)**

- ESPHome-fordítás (`esphome compile`) és hardveres próba.
  - A példák állapota ezért „validált”, nem „lefordított” vagy „hardveren tesztelt”.
- Valódi VPS-telepítés, DNS és HTTPS (a vpsadmin feladata).
- A MailerLite-űrlap elküldése (szándékosan nem töltöttük ki).

## 4. Három keresési útvonal

1. **Mért mennyiség és busz**
   - „páratartalom I2C” → „Így értettük:” chipek: *Mér: relatív páratartalom*, *Busz: I²C*.
   - Eredmény: SHT40, SHT31-D, BME280 stb.
   - A chip × gombbal eltávolítható; a szűrő az URL-ben marad.
2. **Feladatmondat**
   - „Ülök az íróasztalnál, mégis lekapcsol a lámpa” → a „Statikus jelenlét” feladatsáv jelenik meg.
   - Az első négy helyen mmWave-radarok állnak (LD2410, LD2412, MR24HPC1, LD2450). A PIR csak mozgást érzékel, ezért csak az ötödik.
3. **Típusszám vagy cím**
   - „0x77” → az összes 0x77-es (vagy oda átállítható) eszköz.
   - „BME280” → pontos találat elöl.
   - Az elgépelést javaslat korrigálja: „humidty” → „humidity”, „páratartlom” → „páratartalom”.

**EN–HU párok, amelyek mindkét felületen ugyanarra vezetnek**

| Angol | Magyar |
|---|---|
| water leak | vízszivárgás |
| distance | távolság |
| static presence | álló jelenlét |
| true CO2 | valódi CO2 (NDIR, szemben az eCO₂-vel; erről magyarázat is megjelenik) |
| soil moisture | talajnedvesség |
| humidity | páratartalom / pára |
| reed switch | reed kontaktus / ajtónyitás-érzékelő |
| current / current sensor | áramérzékelő / áramszenzor |
| 3.3 V logic | 3,3 V logika (a tápfeszültségtől külön kezelve) |

Az első hat pár egyezését egységteszt ellenőrzi; a magyar kifejezés angol felületen is ugyanarra vezet.

## 5. Nyelvi lefedettség

- A felület kulcsai az EN és a HU szótárban azonos készletet alkotnak, a helyőrzők is egyeznek; ezt teszt ellenőrzi.
- Minden modul, panel, feladat, projekt és hibakeresési lépés mindkét nyelven megvan. A kiadvány 67 oldala mindkét nyelven elérhető.
- A számok a nyelv szerint formázódnak: „3,3 V” és „3.3 V”, a mértékegység előtt nem törő szóközzel.
- A felhasználói jegyzeteket a rendszer nem fordítja.

## 6. Nyitott kérdések és ellenőrizendők

1. **WT32-ETH01.** Az ESPHome eszközoldala 404-et adott. A PHY-címet, az órajelet és a tápolást gyártói adatlapból kell igazolni. Addig a panel „ellenőrizendő”, lábkiosztás nélkül.
2. **MAX17048 (R024).** Nem igazolt, hogy a `max17043` platform helyesen olvassa.
3. **DS3231 (M055).** Ellenőrizendő az ESPHome-platform pontos neve.
4. **Validálási figyelmeztetések**
   - M009, R020 és R029: az egyik nyelvű szövegben számmal, a másikban betűvel szerepel egy szám. Tartalmi eltérés nincs.
   - M023 (HC-SR04): a 3,3 V-os TRIG-jel a modul bemeneti küszöbétől függ; ezt a felület figyelmeztetésként mutatja.
5. **Ellenőrizendő bekötés, ezért nincs YAML:** R002, R006, R012, R014, R024, R028. Ezeknél gyártói rajz vagy hardveres próba kell.

A domain kérdése lezárva: a tulajdonos megerősítése szerint a cím `esp32.thegoodolddeveloper.cloud`.

## 7. Biztonság és adatvédelem

- **PDF-ek**
  - Nincsenek a nyilvános fájlok, az offline gyorsítótár, a keresőindex és a Docker-image között sem.
  - A build leáll, ha PDF kerülne az offline listába.
  - A `/local-pdf` útvonal csak fejlesztői módban működik.
- **Adatok és sütik:** a kedvencek, jegyzetek és tervek csak a böngészőben tárolódnak, exportálhatók. Süti csak a nyelvválasztáshoz van.
- **Változatlanul hagyott beállítások:** MailerLite-, DNS- és VPS-beállításhoz nem nyúltunk.
