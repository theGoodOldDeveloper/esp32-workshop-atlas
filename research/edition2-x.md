# Edition 2 – X-tételek kutatási naplója (2026-12-16)

Adatfájl: `data/research/edition2-x.json` (23 tétel: X001–X018, X024–X028; az X019–X023 paneleket más ügynökök dolgozzák fel).
Források: esphome.io, gyártói adatlapok és termékoldalak, home-assistant.io, zigbee2mqtt.io. Az espboards.dev és a tavir.hu oldalt nem használtuk.

## Igazolt
- **X001 AHT10**: ESPHome `aht10` (AHT20 variant). Aosong adatlap: 1,8–3,6 V, 0x38.
- **X003 HDC1080**: ESPHome `hdc1080`. TI adatlap: 2,7–5,5 V, fix 0x40. A beépített fűtést az ESPHome nem kapcsolja.
- **X005 MS5611**: ESPHome `ms5611` (alapcím 0x77). TE adatlap: 1,8–3,6 V, a CSB láb választ 0x76/0x77 között, I²C és SPI.
- **X007 SDP3x / SDP800**: ESPHome `sdp3x`. Sensirion adatlapok: 2,7–5,5 V; SDP3x: 0x21/0x22/0x23 (ADDR ellenállással), SDP800/810: 0x25, SDP801/811: 0x26.
- **X008 SDS011**: ESPHome `sds011` (9600 baud, 1–30 perces ciklus). Nova V1.3 specifikáció: 5 V, 3,3 V-os TTL UART, a lézer kb. 8000 óráig bírja.
- **X009 GP2Y1010AU0F**: van ESPHome `gp2y1010au0f` platform (ADC-érzékelő és bináris LED-kimenet, offset/szorzó). Sharp adatlap: 5 ± 0,5 V, 0,32 ms-os impulzus 10 ms-onként. Az ESPHome leírása az impulzusidőzítést nem részletezi.
- **X011 TSL2561**: ESPHome `tsl2561`. ams adatlap: 2,7–3,6 V; 0x29/0x39/0x49.
- **X012 MPU6886**: ESPHome `mpu6886`. TDK adatlap (M5Stack tárhelyén): VDD/VDDIO 1,71–3,45 V, 0x68/0x69.
- **X013 JSN-SR04T**: ESPHome `jsn_sr04t` (UART, 1-es és 2-es mód, 25–600 cm, módellenállás-táblázat).
- **X015 DS1307**: ESPHome `ds1307` time (0x68, read_time/write_time minta HA-szinkronnal).
- **X016 L9110S**: az ESPHome `hbridge` fan leírása név szerint említi az L9110S-t.
- **X024 ESP32-C61**: Espressif termékoldal és adatlap (3,0–3,6 V, 30 GPIO, Wi-Fi 6, BLE 5, nincs 802.15.4). Az ESPHome `esp32c61` változata csak ESP-IDF-fel működik.
- **X025 SNZB-06P**: Z2M eszközoldal (occupancy, timeout, sensitivity, illumination; firmware 1.0.5+ javasolt).
- **X026 Aqara FP2**: Aqara termékoldal: Wi-Fi, 30 zóna, max. 5 fő, fényérzékelő, Home Assistant HomeKit-en át, a Matter csak jövőbeli.
- **X027 NTAG213/216**: NXP: Type 2, ISO/IEC 14443A, 7 bájtos UID, 144/888 bájt. HA Tag integráció (tag_scanned: tag_id, device_id). ESPHome PN532: on_tag → homeassistant.tag_scanned.
- **X028 ZBDongle-E**: ZHA USB-felismerés (1A86:55D4). Z2M: `adapter: ember`, NCP 7.4.4+, csak szoftveres folyamatvezérlés.

## Hiányos
- **X002 HTU21D/Si7021/SHT21**: `supply`, `addresses`, `logic` = null. Három különböző chip, adatlapot nem olvastunk.
- **X004 DHT12**: a 2,7–5,5 V forrása a forgalmazónál (LCSC) tárolt Aosong-adatlap. A 0x5C cím csak közösségi forrásból (RobTillaart-könyvtár) származik, `logic` = null.
- **X006 BMP085**: a táp (VDDA 1,8–3,6 V) egy harmadik fél által tárolt Bosch-ismertetőből származik, a 0x77 cím az ESPHome alapértéke. A gyártási állapot (megszűnt-e) nincs igazolva.
- **X010 MAX44009**: `supply` = null, mert az analog.com időtúllépéssel válaszolt. Csak az ESPHome alapcíme (0x4A) igazolt, a 0x4B nem.
- **X014 DS1302**: `supply` = null (az analog.com nem válaszolt). Igazoltan nincs ESPHome-platform.
- **X015 DS1307**: `supply`, `logic` = null (az analog.com nem válaszolt).
- **X016 L9110S**: gyártó, táp és áramhatár = null, gyártói adatlap nincs.
- **X013 JSN-SR04T**: gyártó, táp és logikai szint = null, gyártói dokumentáció nincs.
- **X017 SIM900, X018 A7670**: `esphome` = null. A `sim800l` leírása csak a SIM800L-t nevezi meg. Táp és sávok nincsenek igazolva.
- **X025**: a ZHA-támogatás, a gyártói alkalmazás és a táp nincs ellenőrizve (a SONOFF-kézikönyvet nem olvastuk el).
- **X026**: a `vendorApp` értéke null, mert a termékoldal nem nevezte meg az alkalmazást.
- **X011**: a TSL2561-adatlap értékeit keresési kivonatból olvastuk, a PDF-et nem nyitottuk meg közvetlenül.

## Kizárt
- Az X019–X023 tételek (panelek) más ügynökökhöz tartoznak.
- Az espboards.dev és a tavir.hu „discovery” linkjeit szándékosan nem nyitottuk meg.

## Nyitott kérdések
1. A DS1307, DS1302 és MAX44009 tápfeszültségét az ADI-adatlapokból kell pótolni, ha az analog.com újra elérhető.
2. Az SDP31 termékoldala 3–3,6 V-ot ír, az adatlap (v1.1, 2022) 2,7–5,5 V-ot. Az adatlap értékét használtuk.
3. Kezeli-e a ZHA az SNZB-06P-t (quirk), és melyik gyártói alkalmazás tartozik hozzá (SONOFF-kézikönyv)?
4. Az FP2-nél ellenőrizni kell a Matter-támogatás jelenlegi állapotát és a gyártói alkalmazás nevét (Aqara-kézikönyv).
5. Az AHT10 és a BMP085 adatlapját nem a gyártó oldaláról töltöttük le, hanem tükörről. Gyártói URL-re kellene cserélni.
