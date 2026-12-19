export function seo(title: string, description: string) {
  return { meta: [
    { title: `${title} | جملة مارت` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | جملة مارت` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] };
}
