import { pageMarkup } from "../../../lib/pages/contact";

export const metadata = {
  title: "تواصل معنا — زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
