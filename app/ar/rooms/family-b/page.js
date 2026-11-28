import { pageMarkup } from "../../../../lib/pages/rooms/family-b";

export const metadata = {
  title: "الغرفة العائلية ب — غرفة عائلية (متصلة) — زاولو",
  description: "غرفة بسريرين متصلة بالغرفة العائلية أ — مثالية للأطفال.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
