# Waveshare ESP32 panelek – kutatási napló (2026-12-16)

Kimenet: `data/boards/catalog/waveshare.json` – 69 board-rekord, 4 panel-rekord (`panels`). Fotó egyiknél sincs (a Waveshare-képek nem nyílt licencűek).
Menet közben szűkített feladat: a kódolt termékek (D004, D006, D007, D009, D010, D012, D013, D015, D016, B203, B214, B215, B221, B223, X019; panelek: D017, D018, D021, D024) teljesek; a már megírt további ~50 rekord (C3/C5/C6/H2/P4/ESP32) megmaradt.

## Igazolt
- **D006** ESP32-S3-Touch-LCD-4 – ST7701 + GT911 (wiki), 480×480 RGB, TCA9554, RS485/CAN; ESPHome mipi_rgb `WAVESHARE-4-480X480`.
- **D007** ESP32-S3-Touch-LCD-4.3 – 800×480 IPS RGB, GT911 (wiki), CH422G, 106,1×67,8 mm; ESPHome `ESP32-S3-TOUCH-LCD-4.3`.
- **D009** ESP32-S3-Touch-LCD-5 (800×480, 160°) és **D010** ESP32-S3-Touch-LCD-5B (1024×600, 178°) – külön rekord; közös docs-oldal, 7–36 V, izolált DI/DO, GT911 (0x5D), 112,4×75,1 mm. Az ESPHome `WAVESHARE-5-1024X600` modell csak az 5B-hez tartozik.
- **D012** ESP32-S3-Touch-LCD-7 – 800×480, GT911 (wiki), CH422G; az EXIO2 a CH422G kimenete (DISP háttérfény), a GPIO21 foglalt (G7 adatvonal); 192,96×110,76 mm; ESPHome `ESP32-S3-TOUCH-LCD-7-800X480`.
- **D013** ESP32-S3-Touch-LCD-7B – 1024×600, 235 cd/m², GT911 és CH422G (wiki); nincs kész ESPHome-modell.
- **D004** ESP32-P4-WIFI6-Touch-LCD-3.4C – 800×800 kerek IPS DSI, P4-Core + C6; ESPHome mipi_dsi modell.
- **D015** ESP32-P4-WIFI6-Touch-LCD-7B – 7" 1024×600 IPS **MIPI-DSI** (nem RGB!), RS485, CAN, 17 GPIO; ESPHome mipi_dsi modell.
- **D016** ESP32-P4-NANO – 16 MB flash, 32 MB PSRAM, C6 társprocesszor, Ethernet + PoE-csatlakozó; a 10.1-DSI-TOUCH-A panellel (JD9365/GT9271, 800×1280 IPS) ESPHome `WAVESHARE-P4-NANO-10.1`; devices.esphome.io oldal.
- **B203** ESP32-S3-Touch-LCD-4B, **B214** ESP32-S3-ePaper-1.54G, **B215** ESP32-S3-ETH, **B221** ESP32-C5-WIFI6-KIT, **B223** ESP32-S3-Zero, **X019** ESP32-S3-ETH-8DI-8RO (devices.esphome.io).
- Panelek: **D017** 8-DSI-TOUCH-A (JD9365/GT9271, 800×1280), **D018** 7-DSI-TOUCH-A (ILI9881/GT9271, 720×1280), **D024** 4-DSI-TOUCH-C (JD9365/GT928, 720×720 kerek), **D021** 7.5" e-Paper V2 (800×480, UC8179 az ESPHome szerint; nyers panel 170,2×111,2×1,18 mm, aktív 163,2×97,92 mm).

## Összevont
- Touch / no-touch párok (pl. S3-Touch-LCD-4.3 / S3-LCD-4.3, -7 / LCD-7, -7B / LCD-7B, -5 / LCD-5) egy rekordban, `variants` mezővel, mert a kódolt termék az érintős; a méreteltérés a variánsnévben szerepel.
- -M (tüskesoros), -C (házas), KIT-A…D és PoE-változatok (S3-ETH / S3-POE-ETH, 8DI-8RO / POE-ETH-8DI-8RO) összevonva.
- ESP32-S3-Zero: 4 MB/2 MB és N8R8 egy rekord, variánsként.

## Hiányos
- `touchIc` null: P4-WIFI6-Touch-LCD-3.4C és -7B (a gyártói oldal nem nevezi meg).
- `flashMB`/`psramMB` null: ESP32-S3-ETH-8DI-8RO (a főoldal nem adja meg).
- `mech.bodyMm` null a DSI paneleknél: a rajz PDF-ek vektorosak, szöveg nem olvasható ki belőlük; a rajz URL-je a `mech.drawing`-ban. A rajzképekből (webp) számokat nem vettünk át; `holes` mindenhol üres.
- B214: az akkucsatlakozó a doksiban MX1.25 és GH1.25 néven is szerepel.
- X019 `dimsMm` [90, 175] a táblázat „90 (H) × 175 (V)” sorrendjében.

## Kizárt
- ESP32-S31-Zero, ESP32-S31-Touch-LCD-4.3C: az ESP32-S31 család nincs a séma `family` listájában.
- Arduino-Nano-ESP32: Arduino-termék, nem Waveshare-hardver.
- ESP32-S3-Touch-LCD-3.5B1, ESP32-S3-ePaper-13.3E67: a docs-oldal üres (230 bájt).
- A szűkítés után nem dolgoztuk fel: a többi S3 kijelzős/AMOLED/ipari panel (kb. 85 termék a docs.waveshare.com sitemapjében), ezeket egy későbbi kör veheti fel.

## Fő források
- https://docs.waveshare.com/ (sitemap.xml alapján termékoldalak + Resources-And-Documents)
- https://www.waveshare.com/wiki/ (ESP32-S3-Touch-LCD-4/-4.3/-7/-7B, ESP32-P4-WIFI6-Touch-LCD-3.4C/-4C/-7B, 7/8/10.1-DSI-TOUCH-A, 4-DSI-TOUCH-C, 7.5inch_e-Paper_HAT_Manual)
- https://esphome.io/components/display/mipi_rgb/, …/mipi_dsi/, …/mipi_spi/, …/epaper_spi/
- https://devices.esphome.io/ (Waveshare-ESP32-P4-Nano, -P4-ETH, -S3-ETH-8DI-8RO)
