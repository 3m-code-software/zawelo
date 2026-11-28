import { pageMarkup } from "../../../../lib/pages/trips/saqqara-memphis-dahshur";

export const metadata = {
  title: "سقارة وممفيس ودهشور — زاولو",
  description: "هرم زوسر المدرج والعاصمة القديمة ممفيس والهرم المنحني.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
