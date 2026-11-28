import { pageMarkup } from "../../../../lib/pages/rooms/family-a";

export const metadata = {
  title: "الغرفة العائلية أ — غرفة عائلية (متصلة) — زاولو",
  description: "غرفة مزدوجة متصلة بالغرفة العائلية ب عبر باب خاص — احجز الاثنتين للعائلات.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
