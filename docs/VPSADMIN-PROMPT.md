# Prompt a vpsadminnak

Az alábbi szöveg egyben bemásolható: emberi kollégának vagy AI-ügynöknek is szól.

---

**Szereped:** a Contabo VPS üzemeltetője vagy. A feladat egy új, statikus jellegű Next.js-webalkalmazás élesítése egy új aldomainen. A meglévő szolgáltatásokat ne érintsd.

## Alapadatok

| | |
|---|---|
| Alkalmazás | ESP32 • Home Assistant műhelyatlasz (kétnyelvű, EN/HU) |
| Forráskód (nyilvános) | https://github.com/theGoodOldDeveloper/esp32-workshop-atlas |
| Aldomain | `esp32.thegoodolddeveloper.cloud` |
| Futtatás | Docker Compose, egyetlen konténer: `esp32-atlas`, Node 22, belső port 3000 |
| Fordított proxy | a meglévő Nginx Proxy Manager (NPM), Let's Encrypt-tanúsítvánnyal |
| Health check | `GET /api/health` → `{"status":"ok",…}` |
| Erőforrás | kb. 400 MB image, 100–150 MB RAM; adatbázis, kötet és titkos kulcs nincs |

Részletes leírás a repóban: `docs/TELEPITES.md`.

## Teendők

1. **DNS**
   - Vegyél fel egy `A` rekordot a `esp32.thegoodolddeveloper.cloud` névre, a VPS IPv4-címére mutatva. Ha a VPS-nek van IPv6-címe, `AAAA` rekordot is.
   - Ellenőrzés: `dig +short esp32.thegoodolddeveloper.cloud` a VPS IP-jét adja.
2. **Az NPM Docker-hálózatának neve**
   - Keresd meg: `docker network ls`, vagy `docker inspect <npm-konténer> --format '{{json .NetworkSettings.Networks}}'`.
   - Gyakran `npm_default` vagy `proxy`.
3. **Kód és beállítás**
   ```bash
   git clone https://github.com/theGoodOldDeveloper/esp32-workshop-atlas.git /opt/esp32-atlas
   cd /opt/esp32-atlas
   cp .env.example .env
   ```
   Az `.env` fájlban állítsd be:
   ```
   SITE_URL=https://esp32.thegoodolddeveloper.cloud
   NPM_NETWORK=<a 2. pontban talált hálózatnév>
   PORT=3000          # ha foglalt a hoszton, válassz másikat (csak 127.0.0.1-en nyílik meg)
   ```
   A `MAILERLITE_FORM_URL` értékét ne módosítsd. Az `ENABLE_LOCAL_PDF` értékét ne állítsd be.
4. **Build és indítás**
   ```bash
   docker compose up -d --build
   docker compose ps                       # várd meg: STATUS = healthy (kb. 20–30 s)
   docker compose exec esp32-atlas wget -qO- http://127.0.0.1:3000/api/health
   ```
   A build 5–10 percig tart: az adatimport, a validálás és kb. 1700 oldal előállítása itt fut le. Ha a build adat- vagy validálási hibával áll le, ne javítsd kézzel, hanem jelezd vissza a hibaüzenetet.
5. **Nginx Proxy Manager → Proxy Hosts → Add Proxy Host**
   - **Domain Names:** `esp32.thegoodolddeveloper.cloud`.
   - **Scheme:** `http`.
   - **Forward Hostname / IP:** `esp32-atlas` (konténernév a közös hálózaton).
   - **Forward Port:** `3000` (ez a konténer belső portja, akkor is, ha a `.env`-ben más a `PORT`).
   - Bekapcsolandó: *Cache Assets*: **ki**, *Block Common Exploits*: be, *Websockets Support*: be.
   - **SSL fül:** *Request a new SSL Certificate*, *Force SSL*, *HTTP/2 Support*, *HSTS Enabled*.
   - Egyéni Nginx-konfiguráció nem kell. A gyorsítótárazást, a nyelvi átirányítást és a service workert az alkalmazás maga kezeli.

## Átvételi ellenőrzés

Futtasd le, és az eredményt küldd vissza:

```bash
curl -sI https://esp32.thegoodolddeveloper.cloud/ -H 'Accept-Language: hu-HU' | grep -i '^location'   # → .../hu
curl -sI https://esp32.thegoodolddeveloper.cloud/ -H 'Accept-Language: en-US' | grep -i '^location'   # → .../en
curl -s  https://esp32.thegoodolddeveloper.cloud/api/health                                           # → "status":"ok"
curl -s -o /dev/null -w '%{http_code}\n' https://esp32.thegoodolddeveloper.cloud/hu/modules/M005      # → 200
curl -s -o /dev/null -w '%{http_code}\n' https://esp32.thegoodolddeveloper.cloud/sw.js                # → 200
curl -s -o /dev/null -w '%{http_code}\n' https://esp32.thegoodolddeveloper.cloud/ESP32-HA.pdf         # → 404 (helyes!)
curl -s https://esp32.thegoodolddeveloper.cloud/hu | grep -o 'rel="canonical" href="[^"]*"'           # → https://esp32.thegoodolddeveloper.cloud/hu
```

Böngészőben ellenőrizd:

- Érvényes a tanúsítvány.
- A „Kérem mindkét PDF-et” gomb új lapon a MailerLite-űrlapot nyitja meg. Az űrlapot nem kell kitölteni.

## Frissítés később

```bash
cd /opt/esp32-atlas && git pull && docker compose up -d --build && docker image prune -f
```

## Korlátok

- Más konténerhez, proxy hosthoz, DNS-rekordhoz és tűzfalszabályhoz ne nyúlj. Kivétel a fenti új `A`/`AAAA` rekord és az új proxy host.
- Az `.env` fájl ne kerüljön vissza a repóba.
- PDF-et ne tegyél a szerverre. A kiadványt kizárólag a MailerLite-űrlap küldi ki e-mailben.
- A konténer port-hozzárendelése csak `127.0.0.1`-re szóljon; kifelé csak az NPM szolgáljon ki (80/443).

## Mit küldj vissza

- Az átvételi ellenőrzés kimenetét.
- A `docker compose ps` sorát.
- A használt NPM-hálózat nevét.
- Ha valami eltért ettől a leírástól: mit és miért.

## Frissítés a v2.0.0 kiadásra (második kiadás)

Új környezeti változó, kötet és port nem kell. A build hosszabb (kb. 1700 statikus oldal), és a memóriaigénye is nagyobb, ezért legalább 2 GB szabad RAM kell hozzá.

```bash
cd /opt/esp32-atlas && git fetch --tags && git checkout main && git pull && docker compose up -d --build && docker image prune -f
docker compose ps                                                    # STATUS = healthy
curl -s https://esp32.thegoodolddeveloper.cloud/api/health           # "dataVersion":"2026.12.16-…", "modules":285
```

Böngészőben ellenőrizd ezeket az oldalakat:

- `/hu/displays`
- `/hu/choose`
- `/hu/mounting`
- `/hu/guide/130`

**Visszaállítás, ha baj van:**

```bash
cd /opt/esp32-atlas && git checkout v1.0.0 && docker compose up -d --build
```
