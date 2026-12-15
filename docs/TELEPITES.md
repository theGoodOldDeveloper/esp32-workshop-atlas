# Telepítés – ESP32 • Home Assistant műhelyatlasz

Ez a leírás a Contabo VPS-re szól, Docker Compose-zal és Nginx Proxy Managerrel (NPM). Az alkalmazás egyetlen Node.js-konténer:

- Next.js standalone szerver, adatbázis és külső API-kulcs nélkül;
- a 3000-es porton fut, egészség-ellenőrző végpontja a `/api/health`.

> **Cél aldomain:** `esp32.thegoodolddeveloper.cloud` (a tulajdonos megerősítette).
>
> Az alkalmazás nem módosít DNS-t, VPS-beállítást vagy futó szolgáltatást.

## 1. Helyi indítás (fejlesztés)

```bash
cd atlas
npm ci
npm run dev        # http://localhost:3000 → /hu vagy /en a böngésző nyelve szerint
```

Éles módú próba helyben:

```bash
npm run build      # import + validálás + build + offline lista
npm start          # http://localhost:3000
```

## 2. A VPS-en (a vpsadminnak)

Előfeltételek:

- Docker és Docker Compose v2 telepítve;
- az NPM fut, és van egy Docker-hálózata (gyakran `npm_default`; a pontos nevet a `docker network ls` mutatja).

1. **DNS:** a vpsadmin vegyen fel egy `A` rekordot (IPv6 esetén `AAAA`-t is) az `esp32.thegoodolddeveloper.cloud` névre, a VPS IP-címére mutatva.
2. **Kód:** klónozd a nyilvános repót, például `/opt/esp32-atlas` alá:
   ```bash
   git clone https://github.com/theGoodOldDeveloper/esp32-workshop-atlas.git /opt/esp32-atlas
   ```
   A repóban nincs PDF, és a `.dockerignore` is kizárja őket.
3. **Beállítások:**
   ```bash
   cd /opt/esp32-atlas
   cp .env.example .env
   nano .env
   ```
   - `SITE_URL=https://esp32.thegoodolddeveloper.cloud`: a kanonikus és a `hreflang` linkek ebből készülnek. A build közben kerül be, ezért módosítás után újra kell buildelni.
   - `NPM_NETWORK=<az NPM hálózatának neve>`
   - `PORT=3000`: a hoszton csak a `127.0.0.1`-en nyílik meg.
   - A `MAILERLITE_FORM_URL` értékét ne változtasd meg.
4. **Indítás:**
   ```bash
   docker compose up -d --build
   docker compose ps                     # STATUS: healthy
   curl -s http://127.0.0.1:3000/api/health
   ```
5. **Nginx Proxy Manager → Proxy Hosts → Add:**
   - **Domain Names:** `esp32.thegoodolddeveloper.cloud`.
   - **Scheme:** `http`.
   - **Forward Hostname / IP:** `esp32-atlas`, mert a két konténer közös hálózaton van. Ha nincsenek közös hálózaton, `172.17.0.1` vagy a hoszt IP-je.
   - **Forward Port:** `3000`.
   - Kapcsold be a *Block Common Exploits* és a *Websockets Support* opciót. Az utóbbi nem kötelező, de nem árt.
   - **SSL fül:** *Request a new SSL Certificate* (Let's Encrypt), majd *Force SSL*, *HTTP/2* és *HSTS*.
6. **Ellenőrzés:**
   - A `https://esp32.thegoodolddeveloper.cloud/` magyar böngészőből `/hu`-ra, angolból `/en`-re irányít.
   - A „Kérem mindkét PDF-et” gomb új lapon a MailerLite-űrlapot nyitja meg.
   - A `https://esp32.thegoodolddeveloper.cloud/api/health` válasza `{"status":"ok",…}`.

## 3. Frissítés

```bash
cd /opt/esp32-atlas
git pull
docker compose up -d --build
docker image prune -f
```

A böngészők a következő látogatáskor jelzik: „Újabb adatverzió érhető el”. A service worker verziója buildenként változik.

## 4. Hibakeresés

| Tünet | Teendő |
|---|---|
| `network npm_default not found` | Az `.env` fájlban add meg az NPM tényleges hálózatnevét: `docker network ls`. |
| 502 Bad Gateway az NPM-ben | Nézd meg a `docker compose ps` állapotát és a `docker compose logs -f`-et. Ellenőrizd a Forward Hostname értékét (`esp32-atlas`) és a portot (3000). |
| Rossz domain a megosztott linkekben | Hibás a `SITE_URL`. Javítsd, majd `docker compose up -d --build`. |
| Régi tartalom egy böngészőben | Egyszeri újratöltés. Végső esetben: böngésző → webhelyadatok törlése. |

## 5. Biztonság és adatvédelem

- Nincs bejelentkezés, nincs süti a nyelvválasztáson (`lang`) kívül, és a szerver nem tárol személyes adatot.
- A kedvencek, jegyzetek és tervek csak a felhasználó böngészőjében vannak.
- A PDF-ek nincsenek a konténerben, a nyilvános fájlok között, a keresőindexben és az offline gyorsítótárban sem. A letöltés kizárólag a MailerLite-űrlapon át érhető el.
- A konténer nem root felhasználóval fut, `no-new-privileges` beállítással. A port csak a `127.0.0.1`-en érhető el, kifelé az NPM szolgál ki HTTPS-en.
- A `/local-pdf/…` fejlesztői útvonal élesben ki van kapcsolva. Az `ENABLE_LOCAL_PDF` értékét ne állítsd be.
