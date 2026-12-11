export type JsonLd = Record<string, unknown>;
type DateLike = Date | string;

const CONTEXT = "https://schema.org";

export interface PersonInput {
  name: string;
  url?: string;
  image?: string;
  sameAs?: readonly string[];
}

export interface OrganizationInput {
  name: string;
  url?: string;
  logo?: string;
  sameAs?: readonly string[];
}

export interface WebSiteInput {
  name: string;
  url: string;
  description?: string;
  inLanguage?: string;
  publisher?: PersonInput | OrganizationInput;
  publisherType?: "person" | "organization";
}

export interface BlogPostingInput {
  headline: string;
  url: string;
  description?: string;
  image?: string | readonly string[];
  datePublished: DateLike;
  dateModified?: DateLike;
  author?: PersonInput | readonly PersonInput[];
  publisher?: OrganizationInput | PersonInput;
  publisherType?: "person" | "organization";
  keywords?: readonly string[];
  articleSection?: string;
  inLanguage?: string;
  isPartOf?: string | PartOfInput;
}

export interface PartOfInput {
  url: string;
  name?: string;
  type?: "Blog" | "WebSite" | "CollectionPage" | "WebPage";
}

export interface ListItemInput {
  name: string;
  url: string;
}

export interface BlogInput {
  name: string;
  url: string;
  description?: string;
  image?: string;
  inLanguage?: string;
  author?: PersonInput | readonly PersonInput[];
  publisher?: PersonInput | OrganizationInput;
  publisherType?: "person" | "organization";
  isPartOf?: string | PartOfInput;
  posts?: readonly BlogPostingInput[];
}

export interface CollectionPageInput {
  name: string;
  url: string;
  description?: string;
  image?: string;
  inLanguage?: string;
  isPartOf?: string | PartOfInput;
  breadcrumb?: readonly BreadcrumbInput[];
  items?: readonly ListItemInput[];
}

export interface BreadcrumbInput {
  name: string;
  url: string;
}

const iso = (input: DateLike): string => {
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? String(input) : date.toISOString();
};

function clean(obj: JsonLd): JsonLd {
  const out: JsonLd = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

function personNode(input: PersonInput): JsonLd {
  return clean({
    "@type": "Person",
    name: input.name,
    url: input.url,
    image: input.image,
    sameAs: input.sameAs ? [...input.sameAs] : undefined,
  });
}

function organizationNode(input: OrganizationInput): JsonLd {
  return clean({
    "@type": "Organization",
    name: input.name,
    url: input.url,
    logo: input.logo ? { "@type": "ImageObject", url: input.logo } : undefined,
    sameAs: input.sameAs ? [...input.sameAs] : undefined,
  });
}

const partyNode = (input: PersonInput | OrganizationInput, type: "person" | "organization" = "person"): JsonLd =>
  type === "organization" ? organizationNode(input) : personNode(input);

function partOfNode(
  input: string | PartOfInput | undefined,
  type: NonNullable<PartOfInput["type"]>,
): JsonLd | undefined {
  if (input === undefined) return undefined;
  const part = typeof input === "string" ? { url: input } : input;
  return clean({ "@type": part.type ?? type, "@id": part.url, url: part.url, name: part.name });
}

function people(input: PersonInput | readonly PersonInput[] | undefined): readonly PersonInput[] {
  const list: readonly PersonInput[] = input === undefined ? [] : Array.isArray(input) ? input : [input as PersonInput];
  return list;
}

const authorNode = (input: PersonInput | readonly PersonInput[] | undefined): JsonLd | JsonLd[] => {
  const authors = people(input);
  return authors.length === 1 && authors[0] ? personNode(authors[0]) : authors.map(personNode);
};

function itemList(items: readonly ListItemInput[]): JsonLd {
  return {
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: item.url })),
  };
}

function breadcrumbNode(items: readonly BreadcrumbInput[]): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function blogPostingNode(input: BlogPostingInput): JsonLd {
  return clean({
    "@type": "BlogPosting",
    headline: input.headline,
    description: input.description,
    url: input.url,
    mainEntityOfPage: { "@type": "WebPage", "@id": input.url },
    image: typeof input.image === "string" ? input.image : input.image ? [...input.image] : undefined,
    datePublished: iso(input.datePublished),
    dateModified: iso(input.dateModified ?? input.datePublished),
    author: authorNode(input.author),
    publisher: input.publisher ? partyNode(input.publisher, input.publisherType) : undefined,
    keywords: input.keywords?.length ? input.keywords.join(", ") : undefined,
    articleSection: input.articleSection,
    inLanguage: input.inLanguage,
    isPartOf: partOfNode(input.isPartOf, "Blog"),
  });
}

export function person(input: PersonInput): JsonLd {
  return { "@context": CONTEXT, ...personNode(input) };
}

export function organization(input: OrganizationInput): JsonLd {
  return { "@context": CONTEXT, ...organizationNode(input) };
}

export function webSite(input: WebSiteInput): JsonLd {
  return clean({
    "@context": CONTEXT,
    "@type": "WebSite",
    name: input.name,
    url: input.url,
    description: input.description,
    inLanguage: input.inLanguage,
    publisher: input.publisher ? partyNode(input.publisher, input.publisherType) : undefined,
  });
}

export function blogPosting(input: BlogPostingInput): JsonLd {
  return { "@context": CONTEXT, ...blogPostingNode(input) };
}

export function blog(input: BlogInput): JsonLd {
  return clean({
    "@context": CONTEXT,
    "@type": "Blog",
    "@id": input.url,
    name: input.name,
    url: input.url,
    description: input.description,
    image: input.image,
    inLanguage: input.inLanguage,
    author: authorNode(input.author),
    publisher: input.publisher ? partyNode(input.publisher, input.publisherType) : undefined,
    isPartOf: partOfNode(input.isPartOf, "WebSite"),
    blogPost: input.posts?.map((post) => blogPostingNode({ ...post, isPartOf: undefined })),
  });
}

export function collectionPage(input: CollectionPageInput): JsonLd {
  return clean({
    "@context": CONTEXT,
    "@type": "CollectionPage",
    "@id": input.url,
    name: input.name,
    url: input.url,
    description: input.description,
    image: input.image,
    inLanguage: input.inLanguage,
    isPartOf: partOfNode(input.isPartOf, "WebSite"),
    breadcrumb: input.breadcrumb?.length ? breadcrumbNode(input.breadcrumb) : undefined,
    mainEntity: input.items ? itemList(input.items) : undefined,
  });
}

export function breadcrumbList(items: readonly BreadcrumbInput[]): JsonLd {
  return { "@context": CONTEXT, ...breadcrumbNode(items) };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
