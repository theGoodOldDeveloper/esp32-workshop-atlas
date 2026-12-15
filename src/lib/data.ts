/** Server-side access to the generated catalog and publication pages (build time / server only). */
import catalogJson from "@/generated/catalog.json";
import guideJson from "@/generated/guide.json";
import type { Catalog, Lang } from "./types";
import type { Guide } from "./build/guide";
import { toClientCatalog } from "./client-catalog";

export const catalog = catalogJson as unknown as Catalog;
export const guide = guideJson as unknown as Guide;

export const moduleById = (id: string) => catalog.modules.find((m) => m.id === id);
export const boardById = (id: string) => catalog.boards.find((b) => b.id === id);
export const taskById = (id: string) => catalog.tasks.find((t) => t.id === id);
export const projectById = (id: string) => catalog.projects.find((p) => p.id === id);
export const pageOf = (lang: Lang, n: number) => guide.pages[lang].find((p) => p.page === n);

let client: ReturnType<typeof toClientCatalog> | null = null;
export const clientCatalog = () => (client ??= toClientCatalog(catalog));

export const SITE_URL = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const LOCAL_PDF = process.env.NODE_ENV === "development" || process.env.ENABLE_LOCAL_PDF === "1";
