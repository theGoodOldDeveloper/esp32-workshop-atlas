# Deploy prompt a vpsadminnak

**Szereped:** a VPS üzemeltetője vagy. A `https://esp32.thegoodolddeveloper.cloud` oldal tartalma teljesen kicserélődik. A cím, a tároló, a konténer neve (`esp32-atlas`) és a belső port (3000) marad, ezért DNS-hez, tanúsítványhoz és az Nginx Proxy Managerhez (NPM) nem kell nyúlni.

| | |
|---|---|
| Tároló | https://github.com/theGoodOldDeveloper/esp32-workshop-atlas, `main` ág, `v3.1.0` címke (magyar és angol oldal; ha a `v3.0.0`-hoz kaptál már leírást, ez váltja le) |
| Mappa a szerveren | `/opt/esp32-atlas` (ha máshol van, azt használd) |
| Mi változik | Node-szerver helyett nginx szolgál ki statikus fájlokat |
| `.env` | marad, ahogy van: `NPM_NETWORK` és `PORT` kell belőle, a többi sort az új oldal nem használja |

## 1. Előtte

```bash
cd /opt/esp32-atlas
git status --short        # üres legyen; ha nem az, állj meg, és írd meg, mi módosult
git describe --tags       # jegyezd fel, ide állunk vissza, ha baj van (várhatóan v2.0.0)
grep -E '^(NPM_NETWORK|PORT)=' .env
```

## 2. Csere

```bash
git fetch --tags && git checkout main && git pull --ff-only
docker compose up -d --build
docker compose ps         # várd meg: healthy (kb. 30 s)
```

A build az adatokat is ellenőrzi, és kb. 3270 oldalt készít. Ha hibával leáll, a régi konténer fut tovább: ne javítsd kézzel, küldd el a hibaüzenetet.

## 3. Cloudflare

Az oldal Cloudflare mögött van. Csere után ürítsd a gyorsítótárat **csak erre az aldomainre** (Caching → Purge Cache → Custom purge → Hostname: `esp32.thegoodolddeveloper.cloud`). Ha a csomagban nincs hosztnév szerinti ürítés, ezt az egy URL-t ürítsd: `https://esp32.thegoodolddeveloper.cloud/sw.js`. Ez a fájl törli a régi oldal offline mentését a visszatérő látogatóknál. Más Cloudflare-beállításhoz ne nyúlj.

## 4. Ellenőrzés

```bash
A=https://esp32.thegoodolddeveloper.cloud
curl -s  $A/api/health                                                          # {"status":"ok","app":"esp32-howto"}
curl -s  $A/hu | grep -o '<h1[^>]*>[^<]*'                                       # Megmutatjuk, melyik drót hova megy.
curl -s  $A/en | grep -o '<h1[^>]*>[^<]*'                                       # We show you which wire goes where.
curl -s  $A/sw.js | grep -c unregister                                          # 1
for l in hu en; do curl -s -o /dev/null -H "Accept-Language: $l" -w "$l %{http_code} %{redirect_url}\n" $A/; done
#   hu 302 → /hu    en 302 → /en    (a kezdőcím a böngésző nyelve szerint választ)
for u in /hu/boards /hu/modules/M005 /en/modules/M005; do curl -s -o /dev/null -w "$u %{http_code} %{redirect_url}\n" $A$u; done
#   /hu/boards 301 → /hu/panelek    /hu/modules/M005 301 → /hu/erzekelok    /en/modules/M005 301 → /en/sensors
for u in /hu/panelek/esp32-devkit /hu/bekotes/esp32-c3-supermini/sht40 /en/boards /en/wiring/esp32-c3-supermini/sht40 /megosztas.png; do curl -s -o /dev/null -w "$u %{http_code}\n" $A$u; done   # 200
curl -s -o /dev/null -w '%{http_code}\n' $A/ESP32-HA.pdf                        # 404 (ez a helyes)
```

Böngészőben: nyisd meg a `/hu` oldalt olyan böngészőben is, amelyikben a régi oldal már járt. Az új kezdőlapnak kell megjelennie. A fejlécben az „English” gomb ugyanannak az oldalnak az angol párjára visz.

## 5. Visszaállás, ha baj van

```bash
cd /opt/esp32-atlas && git checkout v2.0.0 && docker compose up -d --build
```

## Korlátok

- Más konténerhez, proxy hosthoz, DNS-rekordhoz és tűzfalszabályhoz ne nyúlj.
- A port csak `127.0.0.1`-en nyíljon meg, kifelé az NPM szolgál ki.
- Az `.env` ne kerüljön a tárolóba, PDF ne kerüljön a szerverre.

## Mit küldj vissza

A 4. pont kimenetét, a `docker compose ps` sorát, és ami eltért ettől a leírástól. **Külön jelezd, ha minden rendben: a marketinges csak ezután teheti ki a posztot.**
