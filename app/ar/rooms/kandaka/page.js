import { pageMarkup } from "../../../../lib/pages/rooms/kandaka";

export const metadata = {
  title: "غرفة كنداكة — غرفة نوبية مريحة — زاولو",
  description: "غرفة دافئة بقوس نوبي فوق السرير ومصابيح خوص مضيئة. بسعر ممتاز.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
