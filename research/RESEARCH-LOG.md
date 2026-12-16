# Kutatási napló / Research log

Ellenőrzés dátuma / Checked on: **2026-12-15**. Az ESPHome-oldalakon ekkor a „Update to ESPHome 2026.11.3 or later” biztonsági figyelmeztetés szerepelt, ezért a példák rögzített célverziója **ESPHome 2026.11.3**.

Módszer: az oldalakat letöltöttük (HTTP 200, átirányítás nélkül), a tartalomból tényeket emeltünk ki. A modellel kivonatolt értékeket „verified-summary” státusszal jelöljük; a pontos számokat (pl. címek) a gyártói adatlap is megerősíti, ahol ez fel van tüntetve. Ami nem szerepelt az oldalon, azt „not stated”-ként kezeljük, nem pótoljuk.

## Espressif fejlesztőpanelek – teljes tüsketáblák (letöltve, verbatim táblák)

| Panel | URL | Megjegyzés |
|---|---|---|
| ESP32-DevKitC V4 | https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html | J2/J3 19-19 tüske; GPIO6–11 flash; GPIO16/17 WROVER-en foglalt; nincs NC |
| ESP32-C3-DevKitM-1 | https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c3/esp32-c3-devkitm-1/user_guide.html | J1/J3 15-15; strapping GPIO2, 8, 9; RGB GPIO8; USB 18/19 |
| ESP32-S3-DevKitC-1 v1.1 | https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html | J1/J3 22-22; RGB GPIO38 (v1.0: 48); octal PSRAM: 35–37 foglalt; USB 19/20 |
| ESP32-C6-DevKitC-1 v1.2 | https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c6/esp32-c6-devkitc-1/user_guide.html | J1/J3 16-16; strapping 4, 5, 8, 9, 15; RGB GPIO8; USB 12/13; NC J1-16, J3-16 |
| ESP32-H2-DevKitM-1 | https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32h2/esp32-h2-devkitm-1/user_guide.html | Nincs Wi-Fi; RGB GPIO8; BOOT GPIO9; USB 26/27; 32k kristály GPIO13/14 |

A forrás-PDF 6–9. oldalán szereplő sorrend mind a négy panelnél egyezik a letöltött táblákkal.

## Új panelek

- **M5Stack ATOM Echo** – https://docs.m5stack.com/en/atom/atomecho – ESP32-PICO-D4, 4 MB flash; NS4168 erősítő (DATA G22, BCLK G19, LRCK G33), SPM1423 PDM mikrofon (CLK G33, DATA G23), SK6812 G27, gomb G39, Grove G26/G32. A G19/22/23/33 az audiónak fenntartott. 24×24×16,8 mm. Az oldal táblája a G33-at mikrofon CLK-ként és erősítő LRCK-ként is jelöli (közös órajel).
- **ESP32-S3-BOX-3** – https://github.com/espressif/esp-box/blob/master/docs/hardware_overview/esp32_s3_box_3/hardware_overview_for_box_3.md – ESP32-S3-WROOM-1, 16 MB Quad flash, 16 MB Octal PSRAM, 2,4" 320×240 érintőkijelző, két mikrofon, hangszóró, 6 tengelyes IMU, PCIe-bővítő; DOCK: 2 Pmod, 16 GPIO. GPIO-számok a szövegben nincsenek.
- **ESP32-2432S028R („Cheap Yellow Display”)** – https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display/blob/main/PINS.md – TFT HSPI: DC 2, MISO 12, MOSI 13, SCK 14, CS 15, BL 21; XPT2046 érintés: CLK 25, MOSI 32, CS 33, IRQ 36, MISO 39; SD: 5/18/19/23; RGB (aktív alacsony) 4/16/17; LDR 34; hangszóró 26; CN1: 22, 27. Közösségi dokumentáció (nem gyártói).
- **Seeed XIAO ESP32C6** – https://wiki.seeedstudio.com/xiao_esp32c6_getting_started/ – 4 MB flash; Wi-Fi 6, BLE 5.3, 802.15.4; RF-kapcsoló: GPIO3 LOW = engedélyezés, GPIO14 LOW = belső antenna; D4/SDA=GPIO22, D5/SCL=GPIO23, D6/TX=16, D7/RX=17; LED GPIO15; akkutöltő; 21×17,8 mm. Akkus üzemben az 5V tüskén nincs feszültség.
- **DFRobot FireBeetle 2 ESP32-C6 (DFR1075)** – https://wiki.dfrobot.com/SKU_DFR1075_FireBeetle_2_Board_ESP32_C6 – ESP32-C6FH4, 4 MB; natív USB CDC; LED IO15; BOOT IO9; akkufeszültség IO0; CN3165 napelemes töltő, max 0,5 A; 25,4×60 mm.
- **Seeed XIAO ESP32S3 / Sense** – https://wiki.seeedstudio.com/xiao_esp32s3_getting_started/ – ESP32-S3R8, 8 MB PSRAM + 8 MB flash; Sense: OV5640 kamera (XCLK 10, SIOD 40, SIOC 39, VSYNC 38, HREF 47, PCLK 13, Y2–Y9: 15,17,18,16,14,12,11,48), PDM mikrofon CLK 42 / DATA 41, SD CS 21. Akkus üzemben nincs 5 V.
- **WT32-ETH01** – a devices.esphome.io oldal 404-et adott (két útvonalon is). **Nyitott kérdés**: az adatokat gyártói adatlapból kell igazolni; addig „needs-check”.

## ESPHome komponensek (mind HTTP 200, 2026-12-15)

| Komponens | Platform | Busz / cím | Fő entitások / megjegyzés |
|---|---|---|---|
| scd30 | `scd30` | I²C 0x61 | co2, temperature, humidity; ASC alapból be |
| senseair | `senseair` | UART 9600 | co2; táp 4,5–5,25 V; ABC 180 h |
| sen5x | `sen5x` | I²C 0x69, SEL→GND | SEN50/54/55; pm1–pm10, T/RH, voc_index, nox_index (SEN55); `voc`/`nox` kulcs elavult |
| ens160 | `ens160_i2c` / `ens160_spi` | I²C 0x52 (0x53) | eco2, tvoc, aqi; első indításkor 1 óra |
| sgp30 | `sgp30` | I²C 0x58 | eco2, tvoc; első futás akár 12 óra |
| pmsa003i | `pmsa003i` | I²C 0x12 | pm1/2.5/10 + részecskeszám |
| dps310 | `dps310` | I²C 0x77 | DPS310 megszűnt, DPS368 drop-in |
| bmp3xx | `bmp3xx_i2c` / `bmp3xx_spi` | I²C 0x77 (0x76) | BMP388/BMP390 |
| shtcx | `shtcx` | I²C 0x70 | SHTC1/SHTC3 |
| tmp117 | `tmp117` | I²C 0x48–0x4B (ADD) | ±0,1 °C (−20…+50 °C) |
| mlx90614 | `mlx90614` | I²C | ambient + object; emissivity 1.0 alap |
| ld2412 | `ld2412` | UART 115200 | has_target / moving / still, gate energiák |
| ld2420 | `ld2420` | UART 256000 (≤v1.5.2) / 115200 (≥v1.5.3) | csak moving_distance + has_target; régebbi FW visszaírása tönkreteheti |
| seeed_mr24hpc1 | `seeed_mr24hpc1` | UART 115200 | has_target, movement_signs |
| a02yyuw | `a02yyuw` | UART 9600 | 3–450 cm; PWM/RS485 változat nem támogatott |
| as5600 | `as5600` | I²C 0x36 (AS5600L 0x40) | pozíció, magnet status |
| ina3221 | `ina3221` | I²C 0x40 | 3 csatorna |
| ina2xx | `ina2xx_i2c` / `ina2xx_spi` | I²C 0x40 | INA228/237/238 (I²C), INA229/239 (SPI); 85 V common mode |
| nau7802 | `nau7802` | I²C (cím nincs megadva; adatlap: 0x2A) | gain 128, nyers érték |
| pca9685 | `pca9685` | I²C 0x40 | 16 csatorna, 23,84–1525,88 Hz |
| mcp3008 | `mcp3008` | SPI | 8 csatorna, referencia 3,3 V |
| max17043 | `max17043` | I²C 0x36 | battery_voltage, battery_level |
| vl53l1x | `vl53l1x` | I²C 0x29 | rövid/közép/hosszú mód; XSHUT |
| max31855 | `max31855` | SPI | K-típus |
| apds9960 | `apds9960` | I²C 0x39 | szín, közelség, gesztus |
| tsl2591 | `tsl2591` | I²C 0x29 (0x28 is foglalt) | fix cím |
| pn532 | `pn532_i2c` / `pn532_spi` | I²C/SPI (DIP) | on_tag, NDEF |
| dfplayer | `dfplayer` | UART | erősítő 5 V 1 A |
| ili9xxx | `ili9xxx` | SPI | **ELAVULT** → mipi_spi |
| mipi_spi | `mipi_spi` | SPI | ST7789V, ILI9341 stb.; háttérfényt nem kezel |
| tm1637 | `tm1637` | CLK/DIO | 3,3 vagy 5 V |
| pulse_counter | `pulse_counter` | GPIO | ESP32 PCNT, max 8 csatorna |
| zigbee | `zigbee:` | 802.15.4 | nRF52, ESP32-C5/C6/H2; Z2M ≥ 2.8.0 |
| bme680 | `bme680` | I²C 0x76 alap (0x77) | heater 320 °C/150 ms |
| bme68x_bsec2 | `bme68x_bsec2_i2c` | I²C 0x76 | IAQ, CO2-egyenérték; BSEC2 licenc tiltja a lefordított firmware terjesztését |
| sht4x | `sht4x` | I²C 0x44 | heater_max_duty alap 0, max 0,05 |

## Eltérések a forrásanyaghoz képest (javítás vagy pontosítás)

1. **M012 BME680** – a forrás alapcíme 0x77; az ESPHome `bme680` oldala 0x76-ot ad alapértéknek (0x77 választható). Nem hiba: a modul címe a hordozópaneltől függ. Teendő: a YAML-ban mindig adj meg `address`-t. Státusz: pontosítás.
2. **M058 ST7789** – a forrás már a `mipi_spi` oldalra mutat. Az `ili9xxx` elavult; új példák `mipi_spi`-t használnak.
3. **Zigbee (p13)** – a forrás állítása (C5, C6, H2) igazolva; kiegészítés: nRF52 is, Zigbee2MQTT ≥ 2.8.0.

## Forráslinkek élő-ellenőrzése (2026-12-15)

A két JSON és az ESP32-HA.md összes egyedi http(s) hivatkozása (138 db) HTTP 200-at adott (curl, átirányítás követésével; az esphome.io gyors egymás utáni kérésekre időtúllépést adott, lassított újrapróbával mind 200). Újrafuttatható: `npm run check:links`.

## Második kiadás összefésülése (2026-12-16)

**Források.** A szerző átadása (`edition2/`, a `data/edition2/` másolat), valamint a gyártói oldalak: Espressif, Waveshare, LilyGO, M5Stack, Seeed, Elecrow, Olimex, Adafruit és SparkFun. A modulokhoz az ESPHome komponensoldalai (esphome.io), a kész eszközökhöz a devices.esphome.io szolgált forrásul. Az ESPBoards-adatokat nem gyűjtöttük automatikusan (ÁSZF). Csak a szerző által átadott URL-eket használjuk: a lábkiosztást beágyazzuk, a termékoldalt linkeljük. A részletes, gyártónkénti naplók: `boards-espressif.md`, `boards-waveshare.md`, `boards-displays.md`, `edition2-x.md`.

**Összefésült (kód ← kutatási rekord).** 39 rekord: B201–B211, B214–B217, B221–B224, D004–D016, D019, D020 és X019. A teljes lista a `reports/edition2-merge.md` fájlban van. Ahol a kiadvány kódja és egy kutatási rekord ugyanazt az eszközt jelöli, a kutatási slug marad, és a kód mellé kerül.

**Hiányos: csak kiadványadat, nincs ellenőrzött gyártói rekord.**
- B212 reTerminal E1001 és B213 reTerminal E1002: két külön eszköz.
- B218 Heltec WiFi LoRa 32 V3.
- B219 XIAO ESP32S3 Wio-SX1262 Kit.
- B220 XIAO ESP32C5.
- D001–D003 XIAO kijelzők: SKU-kra bontva. Az nRF52840 Plus nem ESP32.

**Kizárt.** Duplikátumként kimaradt az E013 BME688 és az E079 MAX7219, mert már szerepelnek az atlaszban. A taxonómián kívüli mennyiségeket és buszokat a jelentés sorolja fel.

**Validálás.** A hat kidolgozott válasz YAML-je, a nyolc projekt és a hat kiadványrészlet 20/20 arányban átment az `esphome config` ellenőrzésen ESPHome 2026.11.3-mal.
- Nincs lefordítva, hardveren nincs tesztelve.
- Az érintést egy kijelzőn sem teszteltük.

**Hiányzó adatok.** Lásd: `docs/STATISZTIKA-ES-HIANYOK.md` (`npm run report`).
