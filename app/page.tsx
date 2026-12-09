// The homepage: content/pages/index.html, rendered inside the shared header and footer from app/layout.tsx.
// It also carries the Organization and WebSite structured data (December 9, 2026), so search engines treat this page as the
// brand's main URL. The URLs are written out as the production domain, not SITE_URL, so a preview build never claims another one.
import type { Metadata } from "next";
import { page } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

const home = () => page("/")!;

const ORIGIN = "https://www.birdlinestudios.com";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${ORIGIN}/#organization`,
      name: "Birdline",
      alternateName: ["Birdline Studios", "Birdline AI"],
      legalName: "Mike Pagan Studio Inc.",
      url: `${ORIGIN}/`,
      logo: { "@type": "ImageObject", url: `${ORIGIN}/birdline-logo.png`, width: 180, height: 180 },
      description:
        "Birdline is an on-demand creative studio and production workspace for in-house teams. You get expert creatives, unlimited deliverables, and premium content every week.",
      email: "chirp@birdlinestudios.com",
      address: { "@type": "PostalAddress", addressLocality: "Torrance", addressRegion: "CA", addressCountry: "US" },
      sameAs: ["https://www.instagram.com/birdlinestudios/"],
    },
    {
      "@type": "WebSite",
      "@id": `${ORIGIN}/#website`,
      name: "Birdline",
      url: `${ORIGIN}/`,
      publisher: { "@id": `${ORIGIN}/#organization` },
    },
  ],
};

export function generateMetadata(): Metadata {
  return pageMetadata(home());
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        // the JSON is ours, but "<" is escaped anyway so no string in it can ever close the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <main dangerouslySetInnerHTML={{ __html: home().html }} />
    </>
  );
}
