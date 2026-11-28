import { pageMarkup } from "../../../../lib/pages/rooms/taharqa";

export const metadata = {
  title: "غرفة طهارقا — غرفة نوبية جراند — زاولو",
  description: "واسعة وهادئة — قوس نوبي فوق السرير بين مصباحين من الخوص.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
