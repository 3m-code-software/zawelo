import { notFound } from "next/navigation";

import { SLUGS, getPageData, isLocale } from "../../../lib/content.js";
import { getCatalogOverride } from "../../../lib/server/catalog.js";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return SLUGS.map((key) => ({ slug: key ? key.split("/") : [] }));
}

export async function generateMetadata({ params }) {
  const { lang, slug = [] } = await params;
  const key = slug.join("/");
  const base = isLocale(lang) ? getPageData(lang, key) : null;
  if (!base) return {};
  const override = await getCatalogOverride(lang, key);
  return {
    title: override?.title || base.title,
    description: override?.description || base.description,
  };
}

export default async function Page({ params }) {
  const { lang, slug = [] } = await params;
  const key = slug.join("/");
  const data = isLocale(lang) ? getPageData(lang, key) : null;
  if (!data) notFound();
  const override = await getCatalogOverride(lang, key);

  return (
    <div
      className={key === "" ? "zw-home" : "zw-page"}
      data-page={key || "home"}
      dangerouslySetInnerHTML={{ __html: override?.markup || data.markup }}
    />
  );
}
