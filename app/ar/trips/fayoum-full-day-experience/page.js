import { pageMarkup } from "../../../../lib/pages/trips/fayoum-full-day-experience";

export const metadata = {
  title: "Fayoum full-day Experience — زاولو",
  description: "فندق نوبي بوتيك في الجيزة على بعد دقائق من المتحف المصري الكبير والأهرامات. احجز مباشرة بأفضل سعر.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
