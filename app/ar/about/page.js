import { pageMarkup } from "../../../lib/pages/about";

export const metadata = {
  title: "عن زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
