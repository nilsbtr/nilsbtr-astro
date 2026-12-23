import { PROJECTS, type Project } from "./data";

/** The projects as schema.org describes a list of works, for search engines. */
export function describeProjects(site: URL) {
  const absolute = (href: string) => new URL(href, site).href;

  return {
    "@type": "ItemList",
    itemListElement: PROJECTS.map(({ schema, ...project }: Project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": schema.type,
        name: project.name,
        description: project.tagline,
        url: absolute(project.open.href),
        author: { "@id": `${absolute("/")}#person` },
        ...(project.source && { sameAs: project.source.href }),
        ...(schema.system && {
          operatingSystem: schema.system,
          applicationCategory: schema.category,
          offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
        }),
      },
    })),
  };
}
