import { pageMarkup } from "../../../../lib/pages/rooms/tutankhamun";

export const metadata = {
  title: "غرفة توت عنخ آمون — غرفة ثلاثية — زاولو",
  description: "غرفة ثلاثية واسعة بثلاثة أسرّة فردية — مثالية للأصدقاء والعائلات الصغيرة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
