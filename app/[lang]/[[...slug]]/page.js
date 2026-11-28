import { notFound } from "next/navigation";

import { SLUGS, getPageData, isLocale } from "../../../lib/content.js";

export function generateStaticParams() {
  return SLUGS.map((key) => ({ slug: key ? key.split("/") : [] }));
}

export async function generateMetadata({ params }) {
  const { lang, slug = [] } = await params;
  const data = isLocale(lang) ? getPageData(lang, slug.join("/")) : null;
  if (!data) return {};
  return { title: data.title, description: data.description };
}

export default async function Page({ params }) {
  const { lang, slug = [] } = await params;
  const key = slug.join("/");
  const data = isLocale(lang) ? getPageData(lang, key) : null;
  if (!data) notFound();

  return (
    <div
      className={key === "" ? "zw-home" : "zw-page"}
      data-page={key || "home"}
      dangerouslySetInnerHTML={{ __html: data.markup }}
    />
  );
}
