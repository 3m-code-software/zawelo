import { pageMarkup } from "../../../../lib/pages/rooms/family-suite";

export const metadata = {
  title: "الجناح العائلي (غرفة 10 + 11) — غرفتان متصلتان — زاولو",
  description: "الغرفتان العائليتان معاً: غرفة مزدوجة وغرفة بسريرين يجمعهما باب داخلي، ولكل منهما كارت خاص.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
