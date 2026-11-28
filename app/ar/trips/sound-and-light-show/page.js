import { pageMarkup } from "../../../../lib/pages/trips/sound-and-light-show";

export const metadata = {
  title: "عرض الصوت والضوء بالأهرامات — زاولو",
  description: "حكاية الفراعنة بالضوء والصوت على الهضبة نفسها.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
