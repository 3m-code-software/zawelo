import { pageMarkup } from "../../../../lib/pages/rooms/nefertari";

export const metadata = {
  title: "غرفة نفرتاري — غرفة نوبية بسريرين — زاولو",
  description: "سريران فرديان ومصابيح من الخوص وفن نوبي — غرفة دافئة ومميزة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
