import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";

// Rendu à la demande : l'adresse du site vient de l'environnement du serveur, pas de celui du build.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/*/attempt/", "/*/dashboard", "/*/account", "/*/history", "/*/checkout/", "/*/login/", "/*/center/", "/*/invite", "/*/welcome", "/*/practice", "/*/exam"] }],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
