import { pageMarkup } from "../../../../lib/pages/rooms/hatshepsut";

export const metadata = {
  title: "غرفة حتشبسوت — غرفة مزدوجة سوبيريور — زاولو",
  description: "غرفة مزدوجة هادئة بسرير كوين ودولاب وحمام خاص.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
