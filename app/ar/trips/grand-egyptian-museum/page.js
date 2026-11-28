import { pageMarkup } from "../../../../lib/pages/trips/grand-egyptian-museum";

export const metadata = {
  title: "جولة المتحف المصري الكبير — زاولو",
  description: "كنوز توت عنخ آمون كاملة والدرج العظيم ورمسيس الثاني، مع مرشد متخصص.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
