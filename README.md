# ESP32 HowTo

Képes, magyar útmutató ESP32 panelekhez, kijelzőkhöz és érzékelőkhöz. Statikus oldal: Next.js, `output: "export"`.

## Adatok

Minden tartalom a `../Dokumentacio/new-data` csomagból jön, itt kézzel ne írj át semmit.

```
npm run adatok      # átmásolja és ellenőrzi a csomagot, elkészíti a képváltozatokat és a keresőindexet
npm run ellenoriz   # csak ellenőriz; a build is ezzel kezdődik
```

Tartalmi hibát a `new-data/_generator` forrásában javíts, utána: `python _generator/build.py .`, majd `npm run adatok`.

## Fejlesztés

```
npm install
npm run dev         # http://localhost:3000
npm test
npm run build       # out/
npm run kiszolgal   # az out/ mappa a http://localhost:4173 címen
```

## Futtatás szerveren

`docker compose up -d --build`. A konténer az Nginx Proxy Manager hálózatán `esp32-howto` néven, a 80-as porton érhető el. A hálózat neve a `.env` fájlban állítható (minta: `.env.example`).
