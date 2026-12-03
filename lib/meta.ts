// Meta's Conversions API: the server's copy of the booking form's Lead event (December 3, 2026).
//
// The browser sends Lead to the Meta pixel when a call request passes the form's checks (public/js/birdline.js), and /api/book
// sends the same event from the server with the same event ID, so Meta counts it once and still gets it when an ad blocker stops
// the pixel. Environment variables:
//   META_CAPI_ACCESS_TOKEN  Events Manager → Birdline Pixel → Settings → Conversions API → Generate access token. Without it the
//                           Lead reaches Meta from the browser only.
//   META_TEST_EVENT_CODE    optional: the code from Events Manager → Test events, so a test booking shows up there. Remove it after
//                           testing, or real leads keep landing in the test view.
//   META_GRAPH_VERSION      optional: the Graph API version to call. Default v26.0 (released July 29, 2026).
import { createHash } from "node:crypto";
import { META_PIXEL_ID, SITE_URL } from "@/lib/site";

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v26.0";

// what the visitor told the form, and the event ID the browser used for its Lead
export type MetaLead = { eventId: string; email: string; name: string; url: string; fbclid: string; clickedAt: number };
// what the request says about the browser: Meta matches the event to the person with these
export type MetaVisitor = { ip: string; userAgent: string; fbp: string; fbc: string };

// Meta asks for email and names lowercased, trimmed and SHA-256 hashed; names also without spaces or punctuation
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const nameKey = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export async function sendMetaLead(lead: MetaLead, visitor: MetaVisitor): Promise<void> {
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!token) {
    console.warn("[book] META_CAPI_ACCESS_TOKEN is not set: the Lead reached Meta from the browser only");
    return;
  }

  const words = lead.name.trim().split(/\s+/);
  const first = nameKey(words[0] || "");
  const last = words.length > 1 ? nameKey(words[words.length - 1]) : "";
  // the click ID, as the pixel's _fbc cookie writes it, when the cookie is missing but the landing address carried an fbclid
  const fbc = visitor.fbc || (lead.fbclid ? `fb.1.${lead.clickedAt || Date.now()}.${lead.fbclid}` : "");

  const userData: Record<string, string | string[]> = { em: [sha256(lead.email.trim().toLowerCase())] };
  if (first) userData.fn = [sha256(first)];
  if (last) userData.ln = [sha256(last)];
  if (visitor.ip) userData.client_ip_address = visitor.ip;
  if (visitor.userAgent) userData.client_user_agent = visitor.userAgent;
  if (visitor.fbp) userData.fbp = visitor.fbp;
  if (fbc) userData.fbc = fbc;

  const body: Record<string, unknown> = {
    data: [
      {
        event_name: "Lead",
        event_time: Math.floor(Date.now() / 1000),
        event_id: lead.eventId,
        action_source: "website",
        event_source_url: lead.url || SITE_URL,
        user_data: userData,
        custom_data: { content_name: "Book a call" },
      },
    ],
    access_token: token,
  };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${META_PIXEL_ID}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[book] Meta refused the Lead", res.status, (await res.text()).slice(0, 500));
      return;
    }
    console.log("[book] Lead sent to Meta", lead.eventId);
  } catch (err) {
    console.error("[book] could not reach Meta", err);
  }
}
