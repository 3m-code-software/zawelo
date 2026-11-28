import { homeMarkup } from "../lib/home-markup";

export default function HomePage() {
  return <div className="zw-home" dangerouslySetInnerHTML={{ __html: homeMarkup }} />;
}
