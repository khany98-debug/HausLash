export const metadata = {
  title: { absolute: "Korean Lash Lift in Stoke-on-Trent | Hauslash" },
  alternates: { canonical: "/" },
  description:
    "Considered Korean lash lifts in Stoke-on-Trent. Explore real results and reserve your Hauslash appointment online.",
  keywords: "lash lift, Korean lash lift, lash tinting, Stoke-on-Trent, beauty",
  openGraph: {
    title: "Korean Lash Lift in Stoke-on-Trent | Hauslash",
    description: "Professional Korean lash lifts in Stoke-on-Trent",
    url: "/",
    images: [
      {
        url: "/images/hauslash-social-preview.jpg",
        width: 1200,
        height: 630,
        alt: "Hauslash Korean lash lift studio in Stoke-on-Trent",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Korean Lash Lift in Stoke-on-Trent | Hauslash",
    description: "Professional Korean lash lifts in Stoke-on-Trent",
    images: ["/images/hauslash-social-preview.jpg"],
  },
};

import { EditorialHome } from "@/components/home/editorial-home";

export default function HomePage() {
  const business = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    "@id": "https://hauslash.co.uk/#business",
    name: "Hauslash",
    url: "https://hauslash.co.uk/",
    description: "Korean lash lifts and lash tinting in Stoke-on-Trent.",
    image: "https://hauslash.co.uk/images/hauslash-social-preview.jpg",
    areaServed: { "@type": "City", name: "Stoke-on-Trent" },
    sameAs: ["https://www.instagram.com/hauslash_co/"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Hauslash treatments",
      itemListElement: [
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Studio Korean lash lift" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Mobile Korean lash lift" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Patch test" } }
      ]
    }
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, "\u003c") }} />
    <EditorialHome />
  </>;
}
