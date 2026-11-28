import { pageMarkup } from "../../../../lib/pages/trips/old-cairo-khan-el-khalili";

export const metadata = {
  title: "القاهرة الإسلامية والقبطية وخان الخليلي — زاولو",
  description: "قلعة صلاح الدين والكنيسة المعلقة والسوق القديم.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
