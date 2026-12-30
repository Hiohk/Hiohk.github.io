import type { APIRoute } from "astro";
import { indexing } from "../seo";

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *
${indexing ? `Allow: /\nSitemap: ${new URL("/sitemap.xml", site)}` : "Disallow: /"}
`);
