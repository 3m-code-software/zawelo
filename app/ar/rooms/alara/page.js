import { pageMarkup } from "../../../../lib/pages/rooms/alara";

export const metadata = {
  title: "غرفة ألارا — غرفة نوبية كلاسيك — زاولو",
  description: "لوحات نوبية فوق السرير وركن للشاي ومساحة تخزين كبيرة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
