import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle } from "@/components/ui";
import { Favorites } from "@/components/client/Favorites";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? { ...pageMeta(lang, "/favorites", t(lang, "favorites.title")), robots: { index: false } } : {};
}

export default async function FavoritesPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  return (
    <>
      <PageTitle title={t(lang, "favorites.title")} intro={t(lang, "favorites.intro")} />
      <Favorites lang={lang} />
    </>
  );
}
