/** Labels of the board and display facets (EN/HU). Vendors, resolutions and family names are shown as is. */
import type { Lang } from "./types";

type Dict = Record<string, { en: string; hu: string }>;

export const HW_FACET_TITLE: Dict = {
  fam: { en: "SoC family", hu: "SoC-család" },
  vendor: { en: "Vendor", hu: "Gyártó" },
  form: { en: "Form factor", hu: "Kialakítás" },
  radio: { en: "Radio", hu: "Rádió" },
  feat: { en: "On board", hu: "A panelen" },
  depth: { en: "Record depth", hu: "Adatlap mélysége" },
  es: { en: "ESPHome board", hu: "ESPHome-panel" },
  kind: { en: "Device type", hu: "Eszköztípus" },
  size: { en: "Size", hu: "Méret" },
  res: { en: "Resolution", hu: "Felbontás" },
  aspect: { en: "Aspect ratio", hu: "Képarány" },
  round: { en: "Round", hu: "Kerek" },
  tech: { en: "Panel technology", hu: "Paneltechnológia" },
  touch: { en: "Touch", hu: "Érintés" },
  buttons: { en: "Buttons", hu: "Nyomógomb" },
  encoder: { en: "Rotary encoder", hu: "Forgógomb" },
  bus: { en: "Display bus", hu: "Kijelzőbusz" },
  soc: { en: "SoC", hu: "SoC" },
  psram: { en: "PSRAM", hu: "PSRAM" },
  host: { en: "Needs a host", hu: "Gazdát igényel" },
  net: { en: "Network", hu: "Hálózat" },
  local: { en: "Local UI", hu: "Helyi felület" },
  poe: { en: "PoE", hu: "PoE" },
  measured: { en: "Measured size", hu: "Mért méret" },
  docs: { en: "Documentation", hu: "Dokumentáció" },
  support: { en: "ESPHome support", hu: "ESPHome-támogatás" },
};

const V: Dict = {
  "?": { en: "unknown", hu: "ismeretlen" },
  yes: { en: "yes", hu: "igen" },
  no: { en: "no", hu: "nem" },
  none: { en: "none", hu: "nincs" },
  host: { en: "from the host", hu: "a gazdától függ" },
  // forms
  devkit: { en: "DevKit", hu: "DevKit" },
  mini: { en: "Mini", hu: "Mini" },
  compact: { en: "Compact", hu: "Kompakt" },
  feather: { en: "Feather", hu: "Feather" },
  display: { en: "Display", hu: "Kijelző" },
  "display-board": { en: "Display board", hu: "Kijelzős panel" },
  epaper: { en: "e-Paper", hu: "e-Paper" },
  camera: { en: "Camera", hu: "Kamera" },
  audio: { en: "Audio", hu: "Hang" },
  wearable: { en: "Wearable", hu: "Viselhető" },
  industrial: { en: "Industrial", hu: "Ipari" },
  ethernet: { en: "Ethernet", hu: "Ethernet" },
  "module-board": { en: "Module board", hu: "Modulpanel" },
  other: { en: "Other", hu: "Egyéb" },
  // features
  touch: { en: "Touch", hu: "Érintés" },
  poe: { en: "PoE", hu: "PoE" },
  battery: { en: "Battery charging", hu: "Akkutöltés" },
  sd: { en: "microSD", hu: "microSD" },
  lora: { en: "LoRa", hu: "LoRa" },
  rs485: { en: "RS485", hu: "RS485" },
  can: { en: "CAN", hu: "CAN" },
  psram: { en: "PSRAM", hu: "PSRAM" },
  "usb-native": { en: "Native USB", hu: "Natív USB" },
  pinout: { en: "Interactive pinout", hu: "Interaktív lábkiosztás" },
  photo: { en: "Open-licence photo", hu: "Szabad licencű fotó" },
  // depth
  full: { en: "Full atlas sheet", hu: "Teljes atlaszlap" },
  sheet: { en: "Publication sheet", hu: "Kiadványlap" },
  catalog: { en: "Researched catalogue", hu: "Kutatott katalógus" },
  ver: { en: "checked", hu: "ellenőrzött" },
  ds: { en: "typical, re-check", hu: "tipikus, ellenőrizendő" },
  // display kinds
  complete: { en: "Complete controller", hu: "Komplett kezelő" },
  "bare-display": { en: "Bare display", hu: "Puszta kijelző" },
  "expansion-display": { en: "Expansion display", hu: "Bővítő kijelző" },
  "uart-hmi": { en: "UART HMI", hu: "UART HMI" },
  "epaper-panel": { en: "e-Paper panel", hu: "e-Paper panel" },
  // sizes
  lt2: { en: "under 2″", hu: "2″ alatt" },
  "2-3.5": { en: "2–3.5″", hu: "2–3,5″" },
  "3.5-5": { en: "3.5–5″", hu: "3,5–5″" },
  "5-7": { en: "5–7″", hu: "5–7″" },
  "7-10": { en: "7–10″", hu: "7–10″" },
  "10+": { en: "10″ and up", hu: "10″ felett" },
  capacitive: { en: "capacitive", hu: "kapacitív" },
  resistive: { en: "resistive", hu: "rezisztív" },
  wifi: { en: "Wi-Fi", hu: "Wi-Fi" },
  ble: { en: "Bluetooth", hu: "Bluetooth" },
  "802154": { en: "Thread/Zigbee", hu: "Thread/Zigbee" },
  lvgl: { en: "local LVGL", hu: "helyi LVGL" },
  hmi: { en: "serial HMI", hu: "soros HMI" },
  outline: { en: "outline only", hu: "csak körvonal" },
  profile: { en: "display profile", hu: "kijelzőprofil" },
  component: { en: "ESPHome component", hu: "ESPHome-komponens" },
};

export function hwValue(lang: Lang, facet: string, v: string, extra?: Record<string, { en: string; hu: string } | string>): string {
  const e = extra?.[v];
  if (e) return typeof e === "string" ? e : e[lang];
  if (facet === "feat" && v === "display") return lang === "hu" ? "Kijelző" : "Display";
  return V[v]?.[lang] ?? v;
}

export const hwTitle = (lang: Lang, facet: string) => HW_FACET_TITLE[facet]?.[lang] ?? facet;
