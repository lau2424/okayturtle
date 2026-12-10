import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";
import { robotsDisallow } from "@/lib/robots-rules";

// Rendu à la demande : l'adresse du site vient de l'environnement du serveur, pas de celui du build.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: robotsDisallow() }],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
