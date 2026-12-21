import type { MetadataRoute } from "next";
import { getPublicServices, getPublicStylists } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const routes = ["", "/services", "/stylists", "/about", "/gallery", "/contact", "/policies", "/faq"];
  const staticEntries = routes.map((route) => ({ url: `${base}${route}`, changeFrequency: "weekly" as const }));
  try {
    const [services, stylists] = await Promise.all([getPublicServices(), getPublicStylists()]);
    return [...staticEntries, ...services.map((service) => ({ url: `${base}/services/${service.id}`, changeFrequency: "weekly" as const })), ...stylists.map((stylist) => ({ url: `${base}/stylists/${stylist.id}`, changeFrequency: "weekly" as const }))];
  } catch { return staticEntries; }
}
