import type { MetadataRoute } from "next";
import { airports, countryPages, flightRoutes, siteUrl } from "@/lib/content";
import { blogPosts, isExpired } from "@/lib/blog";
import { departureCities } from "@/lib/cities";
import { guideCheckedOn, routeGuides } from "@/lib/route-guides";

export const dynamic = "force-static";

// Les URLs doivent correspondre exactement aux canonicals (trailingSlash: true).
// lastModified n’est renseigné que lorsque la date de révision est connue :
// une date « maintenant » à chaque build n’apporte aucune information à Google.
// Les pages légales sont volontairement absentes du sitemap.
const url = (path: string) => `${siteUrl}${path}/`;

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = ["", "/vols", "/hotels", "/voitures", "/esim", "/faq", "/a-propos", "/guides/bagage-cabine"];
  const latestPost = blogPosts.map((post) => post.updated).sort().at(-1);

  return [
    ...staticPages.map((path) => ({ url: url(path) })),
    { url: url("/blog"), lastModified: latestPost },
    ...blogPosts.filter((post) => !isExpired(post)).map((post) => ({ url: url(`/blog/${post.slug}`), lastModified: post.updated })),
    ...departureCities.map((city) => ({ url: url(`/vols/depuis/${city.slug}`), lastModified: "2026-11-02" })),
    ...flightRoutes.map((route) => ({ url: url(`/vols/${route.slug}`), lastModified: routeGuides[route.slug] && guideCheckedOn(routeGuides[route.slug]) > route.updated ? guideCheckedOn(routeGuides[route.slug]) : route.updated })),
    ...countryPages.map(({ slug }) => ({ url: url(`/destinations/${slug}`), lastModified: "2026-10-30" })),
    ...airports.map(({ slug }) => ({ url: url(`/aeroports/${slug}`) })),
  ];
}
