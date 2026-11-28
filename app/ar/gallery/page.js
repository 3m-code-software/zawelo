import { pageMarkup } from "../../../lib/pages/gallery";

export const metadata = {
  title: "المعرض — زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
