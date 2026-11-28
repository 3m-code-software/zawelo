import { pageMarkup } from "../../../../lib/pages/trips/nile-dinner-cruise";

export const metadata = {
  title: "عشاء في رحلة نيلية — زاولو",
  description: "بوفيه مفتوح وعرض شرقي حي وأضواء القاهرة من النيل.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
