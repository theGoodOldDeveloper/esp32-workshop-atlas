# Espressif – panelkatalógus kutatási napló (2026-12-16)

Szűkített kör a koordinátor kérésére: 11 rekord a `data/boards/catalog/espressif.json` fájlban. Fotó (Apache-2.0, esp-dev-kits repó): 9 rekordnál; minden fotó-, dokumentáció- és lábkiosztás-URL-re HTTP 200 jött vissza.

## Igazolt
- ESP32-C6-DevKitM-1 (B222), ESP32-C5-DevKitC-1 (X020), ESP32-C61-DevKitC-1, ESP32-C3-DevKitC-02, ESP32-S3-DevKitM-1, ESP32-S2-DevKitC-1, ESP32-DevKitM-1: az esp-dev-kits felhasználói útmutatója és rendelési táblázata alapján.
- ESP32-P4-Function-EV-Board (X023, v1.5.2) és ESP32-P4X-Function-EV-Board (v1.6): esp-dev-kits. A rádiót az ESP32-C6-MINI-1 társprocesszor adja (a `coprocessor` mezőben); maga a P4 nem tartalmaz rádiót.
- ESP32-S3-EYE (X021, v2.2): az esp-who Getting Started Guide alapján.
- ESP32-S3-Korvo-2 (X022, V3.1) és a Korvo-2-LCD V1.0: az ESP-ADF útmutatói alapján.

## Összevont
- ESP32-S2-DevKitC-1: N8R2 és 1U-N8R2 (antennaváltozatok) egy rekordban; a -1R/-1RU (EOL) csak a szövegben szerepel.
- ESP32-C6-DevKitM-1 / C3-DevKitC-02 / DevKitM-1: a NYÁK-antennás és a U.FL-es (-U) modulváltozat egy rekordban.
- ESP32-S3-Korvo-2: a kijelző az opcionális Korvo-2-LCD kártya, a `display` mező ezt írja le.

## Hiányos
- `dimsMm`: mindenhol null (a méretek csak PDF/DXF rajzban vannak, ezeket nem dolgoztam fel).
- ESP32-S3-Korvo-2: a `flashMB` és a `psramMB` null (a modul memóriája nincs megadva); az IO-bővítő típusát az útmutató nem nevezi meg; a kamera külön tartozék (`camera`: null).
- P4 boardok: a `display.touchIc` null; a kamera szenzortípusa nincs megnevezve (csak „2 MP MIPI-CSI”).
- ESP32-S3-EYE: a kijelző felbontása nincs megadva; nincs fotó (az esp-who licence nem egyértelmű, ezért nem esp-dev-kits kép).
- Az `esphome.st` mindenhol „ds” (a boardazonosítók az ESPHome `esp32/boards.py` listájából; eszközszintű oldalt nem ellenőriztem).

## Kizárt
- ESP32-H2-DevKitM-1, ESP32-S3-BOX-3 (és a BOX-3B változat): már szerepelnek az atlaszban.
- A szűkített kör miatt kimaradt (dokumentálva vannak, később felvehetők): S3-USB-OTG, S3-LCD-EV-Board(-2), C3-LCDkit, C3-DevKit-RUST-2, ESP8684-DevKitC-02/DevKitM-1, PICO-DevKitM-2, PICO-KIT(-1), Saola-1, S2-DevKitM-1, Kaluga-1, S2-HMI-DevKit-1, Ethernet-Kit, WROVER-KIT, P4X-C5-Function-EV, P4(X)-EYE, ESP-VoCat, ESP-DualKey, ESP-SensairShuttle, S3-Korvo-1, C3-Lyra, LyraT, LyraT-Mini, Thread BR board, S3-BOX/BOX-Lite, ESP-EYE, ESP8266-DevKitC (ennek a PDF-jét nem sikerült kiolvasni).
- ESP32-S31 alapú panelek (Mosaico, S31-Korvo-1, S31-Function-CoreBoard-1), ESP32-H4/H21: a chipcsalád nincs a sémában.
- ESP-Prog, ESP-Prog-2 és a Module-Prog panelek: programozó/debug eszközök.

## Fő források
- https://docs.espressif.com/projects/esp-dev-kits/en/latest/ (forrás: github.com/espressif/esp-dev-kits, Apache-2.0)
- https://www.espressif.com/en/products/devkits
- https://github.com/espressif/esp-who/blob/master/docs/en/get-started/ESP32-S3-EYE_Getting_Started_Guide.md
- https://docs.espressif.com/projects/esp-adf/en/latest/multimedia-boards/dev-boards/user-guide-esp32-s3-korvo-2.html
- https://github.com/esphome/esphome/blob/dev/esphome/components/esp32/boards.py
