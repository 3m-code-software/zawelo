import { pageMarkup } from "../../../lib/pages/trips";

export const metadata = {
  title: "رحلات وجولات — زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
