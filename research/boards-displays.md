# Kijelzős lapok (displays) – kutatási napló, 2026-12-16

Kimenet: `data/boards/catalog/displays.json` – 31 lap + 2 UART-HMI panel (`panels`).
A koordinátor kérésére a kör szűkítve lett: a már elkészült Elecrow-rekordok megmaradtak, ezen felül csak a kódolt lapok kerültek be.

## Igazolt
- Elecrow CrowPanel ESP32 HMI 2.4/2.8/3.5/4.3/5.0/7.0 (alap sorozat) – wiki, webshop és gyári méretrajz-PDF (`mech`: körvonal, 4× Ø3,2 furat; a furatok koordinátái a test bal felső sarkától, előlnézetből, mm-ben).
- Elecrow CrowPanel Advance 2.4/2.8/3.5/4.3/5.0/7.0 (ESP32-S3; **D014** = 7.0) – webshop spec + wiki + GitHub README (7.0).
- Elecrow CrowPanel Advanced ESP32-P4 5"/7"/9"/10.1" (**B202** = 5") – webshop spec + wiki.
- Elecrow CrowPanel Rotary 1.28/1.46/2.1 (**B205** = 2.1).
- Elecrow CrowPanel E-Paper 1.54/2.13/2.9/3.7/4.2/5.79 (**B210** = 4.2, **B211** = 5.79).
- Wireless-Tag WT32-SC01 Plus (**B204**) – Smart Panlee ZX3D50CE02S adatlap (rajz, lábkiosztás, elektromos adatok).
- M5Stack Dial (**D019**) – docs.m5stack.com.
- Panelek: Nextion NX8048T070 (**D022**) – nextion.tech adatlap + esphome.io nextion komponens; DWIN DMG80480C070_06W (**D023**) – dwin-global.com termékoldalak.

## Összevont
- Elecrow 7" Home Assistant Smart Control Panel (DHA02007C) → az Advanced 7" ESP32-P4 rekord `variants` mezőjébe (azonos hardver, HA-firmware).
- Sunton 4827S043 / 8048S050 / 8048S070: a C (GT911) változat a rekord; az R (XPT2046) és N (érintés nélküli) változat csak a `limits` szövegben szerepel.

## Hiányos
- Sunton ESP32-4827S043 (B209), ESP32-8048S050 (D008), ESP32-8048S070 (D011), Guition ESP32-S3-4848S040 (D005): **nincs gyártói dokumentáció**; forrás: rzeldent/platformio-espressif32-sunton, Makerfabs (viszonteladó) wiki, devices.esphome.io – `st: "community"`. `mech`, `dimsMm`, `power` (Guition) null. A 8048S050/070 és a GUITION-4848S040 esphome.io mipi_rgb előre definiált modellként szerepel (`esphome.st: "ver"`).
- Elecrow Advance és P4 lapok: furatpozíció nincs publikálva (`holes: []`); P4-nél `esphome: null` (nincs ellenőrzött board-azonosító).
- Elecrow E-Paper 1.54: a wiki táblázata a 2.9"-os adatait másolja; felbontás (152×152) a felhasználói kézikönyvből; aktív terület null; webshop-oldal 404.
- Elecrow E-Paper 4.2/5.79: befoglaló méret nincs (csak 3D-fájl), `bodyMm: null`.
- WT32-SC01 Plus: furatok (4× Ø2,3, 51,39×75,14 mm osztás) csak megjegyzésben, mert a széltől mért helyzet nincs megadva; flash a modultól függ (N4R2/N8R2/N16R2).
- M5Stack Dial: aktív terület/furat nincs megadva.
- DWIN 06W: furatkép nincs; adatlap csak ZIP-ben.

## Kizárt
- Makerfabs MaTouch sorozat, eredeti WT32-SC01, Guition JC-sorozat, a többi Sunton (2432S024/S032, 3248S035, 8048S043, 2424S012, 1732S019) és a többi Nextion/DWIN modell: a koordinátor szűkítése miatt nem kerültek be (a Makerfabs-wiki adatai részben összegyűjtve, de nincsenek kiírva).
- ESP32-2432S028R: már szerepel az atlaszban.

## Fő források
- https://www.elecrow.com/wiki/CrowPanel_ESP32_HMI_Wiki_Content.html és a termékoldalak / letöltések (elecrow.com/download/...)
- https://img01.71360.com/file/read/www2/M00/44/23/rBwBEmRaCvuAX1KHABi3-yFxud8814.pdf (ZX3D50CE02S / SC01 Plus adatlap)
- https://docs.m5stack.com/en/core/M5Dial
- https://nextion.tech/datasheets/nx8048t070/ , https://esphome.io/components/display/nextion/
- https://www.dwin-global.com/7-inch-hmi-tft-lcd-touch-display-modeldmg80480c070_06wcommercial-grade-product/
- https://esphome.io/components/display/mipi_rgb/ , https://devices.esphome.io/devices/guition-esp32-s3-4848s040/
- https://github.com/rzeldent/platformio-espressif32-sunton (közösségi)
