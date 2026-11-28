import { pageMarkup } from "../../../../lib/pages/rooms/nefertiti";

export const metadata = {
  title: "غرفة نفرتيتي — غرفة نوبية ديلوكس — زاولو",
  description: "أكثر غرفنا ألواناً: قوس فوق السرير وكرسي أخضر وفن نوبي وسرير كينج.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
