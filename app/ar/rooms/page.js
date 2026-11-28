import { pageMarkup } from "../../../lib/pages/rooms";

export const metadata = {
  title: "الغرف والأجنحة — زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
