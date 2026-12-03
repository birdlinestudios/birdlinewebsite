// The document every page shares: the fonts, the site's CSS (app/globals.css), the header, the page itself (<main>, from each
// route's page.tsx), the footer, the media lightbox, the booking modal, and the site's scripts (public/js/birdline.js), which run
// after the page is on screen. The header, footer, lightbox and modal come from content/chrome.json as the generator wrote them.
// The script is asked for by an address that ends in a hash of its content (chrome.json's "script"), so a page always runs the
// script it was built with and never a copy a browser kept from an earlier deployment.
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { createElement } from "react";
import { chrome, type Part } from "@/lib/content";
import { META_PIXEL_ID, SITE_URL } from "@/lib/site";
import "./globals.css";

// Meta's pixel base code, verbatim apart from the ID: it loads fbevents.js and records a PageView. Every page here is a full page load
// (the links are plain <a> tags), so each page view runs it once.
const META_PIXEL =
  "!function(f,b,e,v,n,t,s)\n{if(f.fbq)return;n=f.fbq=function(){n.callMethod?\nn.callMethod.apply(n,arguments):n.queue.push(arguments)};\n" +
  "if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';\nn.queue=[];t=b.createElement(e);t.async=!0;\n" +
  "t.src=v;s=b.getElementsByTagName(e)[0];\ns.parentNode.insertBefore(t,s)}(window, document,'script',\n" +
  "'https://connect.facebook.net/en_US/fbevents.js');\n" +
  `fbq('init', '${META_PIXEL_ID}');\nfbq('track', 'PageView');`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL), // every absolute URL in the metadata is made against this (lib/site.ts)
  title: "Birdline",
  openGraph: { siteName: "Birdline", type: "website", locale: "en_US" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f1a4a",
};

// One of the shared parts, rendered as the element the generator wrote (its tag and attributes) with its HTML inside.
function Fragment({ part }: { part: Part }) {
  return createElement(part.tag, { ...part.attrs, dangerouslySetInnerHTML: { __html: part.html } });
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const c = chrome();
  return (
    <html lang="en">
      <head>
        {/* The Google tag for the GTM-5P37SSRM container, first in <head> as Google's install steps ask (November 10, 2026). The
            inline part is Google's own snippet, verbatim. */}
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-5P37SSRM" />
        <script
          dangerouslySetInnerHTML={{
            __html: "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());",
          }}
        />
        {/* The Google tag for the Google Ads account (AW-18369278264), which Google Ads reads conversions through, in <head> as
            its install steps ask (November 12, 2026). Both parts are Google's own snippet, verbatim, so it repeats the dataLayer
            lines above; that is harmless. It is here as plain <script> tags because GoogleAnalytics below can only be used once
            (a second one shares its script ids and never loads) and loads after the page is interactive, not in <head>. */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=AW-18369278264" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\n\ngtag('config', 'AW-18369278264');",
          }}
        />
        {/* The Meta pixel (META_PIXEL_ID, lib/site.ts), in <head> as Meta's install steps ask (December 3, 2026), so Meta ads can
            measure and optimize for Studios call requests. The booking events, Lead and Schedule, are sent from public/js/birdline.js;
            the same Lead also goes to Meta from /api/book. The <noscript> image at the end of <body> is Meta's fallback. */}
        <script dangerouslySetInnerHTML={{ __html: META_PIXEL }} />
        {c.fonts.map((href) => (
          <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
      </head>
      <body>
        <div className="page">
          <Fragment part={c.topMark} />
          <Fragment part={c.header} />
          {children}
          <Fragment part={c.footer} />
          <Fragment part={c.lightbox} />
          <Fragment part={c.book} />
        </div>
        <Script src={c.script ?? "/js/birdline.js"} strategy="afterInteractive" />
        <SpeedInsights />
        {/* GA4 (property 563739787) through gtag.js, wired directly rather than through the GTM container so it collects now. In-site
            navigations count as page views through the stream's enhanced measurement (page changes on history events, on by
            default). If a GA4 tag is ever added to GTM-5P37SSRM, take this out, or page views double. */}
        <GoogleAnalytics gaId="G-NYB8HESJB3" />
        <noscript>
          <img height="1" width="1" alt="" style={{ display: "none" }} src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`} />
        </noscript>
      </body>
    </html>
  );
}
