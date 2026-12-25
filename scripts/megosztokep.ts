// A megosztáskor látszó képek (public/megosztas.png és public/share.png). Saját rajz, idegen fotó nincs benne: node scripts/megosztokep.ts
import { chromium } from "playwright-core";

const DROTOK = [["VCC", "3V3", "#d64545"], ["GND", "GND", "#8c98a5"], ["SCL", "GPIO7", "#e3a635"], ["SDA", "GPIO6", "#3b82f6"]] as const;
const sor = (i: number) => 330 + i * 58;
const SZOVEG = {
  "megosztas.png": ["Melyik drót hova megy?", "Panelek, kijelzők, érzékelők. Bekötés és ESPHome-kód, magyarul."],
  "share.png": ["Which wire goes where?", "Boards, displays, sensors. Wiring and ESPHome code."],
};
const svg = ([cim, alcim]: string[]) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Segoe UI, Arial, sans-serif">
<defs><linearGradient id="h" x2="0" y2="1"><stop stop-color="#0b1c2b"/><stop offset="1" stop-color="#12304a"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#h)"/>
<rect x="70" y="60" width="64" height="64" rx="12" fill="#2b8a9e"/><text x="102" y="102" font-size="30" font-weight="700" fill="#fff" text-anchor="middle">32</text>
<text x="154" y="103" font-size="34" font-weight="600" fill="#fff">ESP32 HowTo</text>
<text x="70" y="208" font-size="58" font-weight="700" fill="#fff">${cim}</text>
<text x="70" y="256" font-size="28" fill="#dceff2">${alcim}</text>
<rect x="70" y="295" width="330" height="250" rx="16" fill="#1f6f82"/><rect x="800" y="295" width="330" height="250" rx="16" fill="#050f18"/>
<text x="105" y="430" font-size="30" font-weight="600" fill="#fff">SHT40</text><text x="1095" y="430" font-size="30" font-weight="600" fill="#fff" text-anchor="end">ESP32-C3</text>
${DROTOK.map(([a, b, c], i) => `<path d="M372 ${sor(i)}H828" stroke="${c}" stroke-width="9"/><circle cx="372" cy="${sor(i)}" r="10" fill="#e3a635"/><circle cx="828" cy="${sor(i)}" r="10" fill="#e3a635"/><text x="350" y="${sor(i) + 9}" font-size="25" font-weight="600" fill="#fff" text-anchor="end">${a}</text><text x="850" y="${sor(i) + 9}" font-size="25" font-weight="600" fill="#fff">${b}</text>`).join("")}
<text x="70" y="594" font-size="24" fill="#a9bccc">esp32.thegoodolddeveloper.cloud</text></svg>`;
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [f, sz] of Object.entries(SZOVEG)) {
  await p.setContent(`<body style="margin:0">${svg(sz)}</body>`);
  await p.screenshot({ path: `public/${f}` });
}
await b.close();
