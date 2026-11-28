import { pageMarkup } from "../../../../lib/pages/rooms/khufu";

export const metadata = {
  title: "غرفة خوفو — غرفة ديلوكس بإطلالة — زاولو",
  description: "غرفة ديلوكس بركن جلوس وشباك يطل على المتحف المصري الكبير.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
