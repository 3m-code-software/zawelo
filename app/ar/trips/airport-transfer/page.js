import { pageMarkup } from "../../../../lib/pages/trips/airport-transfer";

export const metadata = {
  title: "توصيل المطار (القاهرة / سفنكس) — زاولو",
  description: "سيارة خاصة بسائق في انتظارك عند الوصول.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
