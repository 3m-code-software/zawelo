import { pageMarkup } from "../../../lib/pages/programs";

export const metadata = {
  title: "باقاتنا في مصر — زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
