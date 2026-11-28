import { pageMarkup } from "../../../../lib/pages/rooms/kashta";

export const metadata = {
  title: "غرفة كاشتا — غرفة نوبية مزدوجة — زاولو",
  description: "غرفة نوبية مزدوجة بقوس فوق السرير ومصابيح خوص ومكتب.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
