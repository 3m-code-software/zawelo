import Script from "next/script";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";

import contact from "../../config/contact.json";
import { ADDRESSES, DIRS, LOCALES, TAGLINES, isLocale } from "../../lib/content.js";
import "../styles/12cf66eeff34d1d0.css";
import "../styles/3099b6746a231c0d.css";
import "../styles/fd2e83cb79df3617.css";
import "../styles/d325c72a30b5068c.css";
import "../styles/zz-zawelo.css";
import "../styles/zz-booking.css";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#C2502B",
  colorScheme: "light",
};

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const tagline = TAGLINES[lang];
  return {
    title: tagline,
    description: tagline,
    applicationName: lang === "ar" ? "زاولو" : "Zawelo",
    openGraph: {
      title: tagline,
      description: tagline,
      locale: lang === "ar" ? "ar_EG" : `${lang}_EG`,
      type: "website",
    },
  };
}

export default async function RootLayout({ children, params }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const tagline = TAGLINES[lang];
  const brand = lang === "ar" ? "زاولو" : "Zawelo";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: brand,
    description: tagline,
    telephone: contact.phoneDisplay,
    email: contact.email,
    sameAs: [contact.facebook],
    address: {
      "@type": "PostalAddress",
      streetAddress: ADDRESSES[lang] ?? contact.addressFull,
      addressLocality: lang === "ar" ? "الطالبية" : "Talbia",
      addressRegion: lang === "ar" ? "الجيزة" : "Giza",
      postalCode: contact.postalCode,
      addressCountry: "EG",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: contact.latitude,
      longitude: contact.longitude,
    },
  };

  return (
    <html
      lang={lang}
      dir={DIRS[lang]}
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
        <Script src="/dynamic.js" strategy="beforeInteractive" />
        <Script src="/contact.js" strategy="beforeInteractive" />
        <Script src="/booking-data.js" strategy="beforeInteractive" />
        <Script src="/site.js" strategy="afterInteractive" />
        <Script src="/booking.js" strategy="afterInteractive" />
        <Analytics />
      </body>
    </html>
  );
}
