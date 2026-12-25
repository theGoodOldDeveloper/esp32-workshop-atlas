# ESP32 HowTo

Képes útmutató ESP32 panelekhez, kijelzőkhöz és érzékelőkhöz, Home Assistant mellé. Magyarul: https://esp32.thegoodolddeveloper.cloud/hu, angolul: https://esp32.thegoodolddeveloper.cloud/en

*A picture guide to ESP32 boards, displays and sensors for Home Assistant, in Hungarian and English.*

15 panel, 30 kijelző, 44 érzékelő és kiegészítő, 1453 kész bekötés ESPHome-kóddal. Statikus oldal: Next.js, `output: "export"`, nginx.

A képek és az adatok forrása az oldalon, a „Képek és adatok forrása” menüben szerepel. A korábbi műhelyatlasz a `v2.0.0` címke alatt érhető el.

## Adatok

Minden tartalom a `../Dokumentacio/new-data` csomagból jön (nincs a tárolóban), itt kézzel ne írj át semmit.

```
npm run adatok      # átmásolja és ellenőrzi a csomagot, elkészíti a képváltozatokat és a keresőindexet
npm run ellenoriz   # csak ellenőriz; a build is ezzel kezdődik
```

Tartalmi hibát a `new-data/_generator` forrásában javíts, utána: `python _generator/build.py .`, majd `npm run adatok`.

## Két nyelv

- Az eszközök angol szövege a `new-data/_generator/angol.json` szótárból jön. Ha egy magyar szöveg megváltozik, vagy új kerül be, az `npm run adatok` megáll, és kiírja, minek nincs angol párja.
- Az oldal saját szövegei (menü, gombok, feliratok) a `src/lib/szovegek.ts` fájlban vannak, a két nyelv egymás mellett.
- Az oldalak közösek (`src/oldalak`), a `src/app/hu` és a `src/app/en` csak meghívja őket. A címek párjait (`/hu/panelek` és `/en/boards`) a `src/lib/ut.ts` tartja nyilván.

## Fejlesztés

```
npm install
npm run dev         # http://localhost:3000
npm test
npm run build       # out/
npm run kiszolgal   # az out/ mappa a http://localhost:4173 címen
```

## Futtatás szerveren

`docker compose up -d --build`. A konténer az Nginx Proxy Manager hálózatán `esp32-atlas` néven, a 3000-es porton érhető el, ugyanúgy, mint a korábbi oldal. A hálózat neve a `.env` fájlban állítható (minta: `.env.example`). A részletes lépések: [docs/VPSADMIN-PROMPT.md](docs/VPSADMIN-PROMPT.md).

A régi címeket a `docker/nginx.conf` irányítja át. A `public/sw.js` a korábbi oldal offline mentését törli a látogatók böngészőjéből, ezért ne töröld.
