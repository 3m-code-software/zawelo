import { pageMarkup } from "../../../lib/pages/offers";

export const metadata = {
  title: "العروض — زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
