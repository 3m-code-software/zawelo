import { pageMarkup } from "../../../../lib/pages/trips/sunset-camel-ride";

export const metadata = {
  title: "ركوب الجمال وقت الغروب عند الأهرامات — زاولو",
  description: "جولة على هضبة الجيزة والشمس تغرب خلف الأهرامات.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
