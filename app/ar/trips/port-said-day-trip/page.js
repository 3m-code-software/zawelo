import { pageMarkup } from "../../../../lib/pages/trips/port-said-day-trip";

export const metadata = {
  title: "Port Said Day Trip — زاولو",
  description: "فندق نوبي بوتيك في الجيزة على بعد دقائق من المتحف المصري الكبير والأهرامات. احجز مباشرة بأفضل سعر.",
};

export default function Page() {
  return <div className="zw-page" dangerouslySetInnerHTML={{ __html: pageMarkup }} />;
}
