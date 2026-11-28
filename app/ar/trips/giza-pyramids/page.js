import { pageMarkup } from "../../../../lib/pages/trips/giza-pyramids";

export const metadata = {
  title: "أهرامات الجيزة وأبو الهول — زاولو",
  description: "زيارة خاصة مع مرشد للهرم الأكبر وأبو الهول ونقطة البانوراما.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
