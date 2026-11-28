import { pageMarkup } from "../../../../lib/pages/programs/discover-egypt-3-days";

export const metadata = {
  title: "اكتشف مصر — 3 أيام — زاولو",
  description: "الأهرامات والمتحف المصري الكبير · القاهرة الإسلامية والقبطية · الإسكندرية أو الفيوم",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
