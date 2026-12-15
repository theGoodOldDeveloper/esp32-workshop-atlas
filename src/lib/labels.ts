import type { Lang, Taxonomy, L10n } from "./types";
import type { Facet } from "./filters";

type Tax = Pick<Taxonomy, "categories" | "buses" | "quantities" | "roles" | "kinds" | "rooms" | "tasks" | "technologies" | "esphomeSupport" | "certainty" | "difficulty" | "origin">;

const FACET_GROUP: Record<Facet, keyof Tax | null> = {
  cat: "categories",
  bus: "buses",
  q: "quantities",
  task: "tasks",
  room: "rooms",
  role: "roles",
  tech: "technologies",
  kind: "kinds",
  es: "esphomeSupport",
  origin: "origin",
  cert: "certainty",
  logic: null,
  diff: "difficulty",
};

export function facetLabel(tax: Tax, facet: Facet, key: string, lang: Lang): string {
  if (facet === "logic") return key === "unknown" ? (lang === "hu" ? "ismeretlen" : "unknown") : `${key.replace(".", lang === "hu" ? "," : ".")} V`;
  const g = FACET_GROUP[facet];
  const v = g ? (tax[g] as Record<string, L10n>)[key] : undefined;
  return v ? v[lang] : key;
}

export function groupLabel(tax: Tax, group: "q" | "bus" | "tech" | "role" | "task", key: string, lang: Lang): string {
  const map = { q: tax.quantities, bus: tax.buses, tech: tax.technologies, role: tax.roles, task: tax.tasks }[group] as Record<string, L10n>;
  return map[key]?.[lang] ?? key;
}
