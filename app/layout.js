import Script from "next/script";

import contact from "../config/contact.json";
import "./styles/12cf66eeff34d1d0.css";
import "./styles/3099b6746a231c0d.css";
import "./styles/fd2e83cb79df3617.css";
import "./styles/d325c72a30b5068c.css";

export const metadata = {
  title: "زاولو — احجز مكانك بسهولة.",
  description: "زاولو — احجز مكانك بسهولة. غرف وباقات ورحلات، مع إطلالة على الأهرامات وعلى بعد خطوات من المتحف المصري الكبير.",
  applicationName: "زاولو",
  openGraph: {
    title: "زاولو — احجز مكانك بسهولة.",
    description: "زاولو — احجز مكانك بسهولة.",
    locale: "ar_EG",
    type: "website",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#C2502B",
  colorScheme: "light",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Hotel",
  name: "زاولو",
  description: "زاولو — احجز مكانك بسهولة.",
  telephone: contact.phoneDisplay,
  email: contact.email,
  sameAs: [contact.facebook],
  address: {
    "@type": "PostalAddress",
    streetAddress: contact.addressFull,
    addressLocality: "الطالبية",
    addressRegion: "الجيزة",
    postalCode: contact.postalCode,
    addressCountry: "EG",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: contact.latitude,
    longitude: contact.longitude,
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className="js __variable_5ba5b1 __variable_498e3c __variable_c6658e __variable_145d65 __variable_14d268 __variable_92d913 __variable_00df8c __variable_05aaaf"
    >
      <body className="site">
        <Script
          id="zawelo-jsonld"
          type="application/ld+json"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
        <Script src="/contact.js" strategy="beforeInteractive" />
        <Script src="/site.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
