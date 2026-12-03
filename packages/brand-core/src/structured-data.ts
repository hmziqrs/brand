// schema.org JSON-LD builders. Each top-level builder adds @context; nested
// people and organizations don't repeat it. serializeJsonLd makes the result
// safe to put inside <script type="application/ld+json">.

export type JsonLd = Record<string, unknown>
type DateLike = Date | string

const CONTEXT = "https://schema.org"

export interface PersonInput {
  name: string
  url?: string
  image?: string
  /** Profile URLs (X, GitHub, ...). */
  sameAs?: readonly string[]
}

export interface OrganizationInput {
  name: string
  url?: string
  /** Logo URL. */
  logo?: string
  sameAs?: readonly string[]
}

export interface WebSiteInput {
  name: string
  url: string
  description?: string
  inLanguage?: string
  publisher?: PersonInput | OrganizationInput
  /** "person" (default) or "organization": the @type used for `publisher`. */
  publisherType?: "person" | "organization"
}

export interface BlogPostingInput {
  headline: string
  url: string
  description?: string
  image?: string | readonly string[]
  datePublished: DateLike
  dateModified?: DateLike
  author?: PersonInput | readonly PersonInput[]
  publisher?: OrganizationInput | PersonInput
  publisherType?: "person" | "organization"
  keywords?: readonly string[]
  articleSection?: string
  inLanguage?: string
}

export interface BreadcrumbInput {
  name: string
  url: string
}

const iso = (input: DateLike): string => {
  const date = input instanceof Date ? input : new Date(input)
  return Number.isNaN(date.getTime()) ? String(input) : date.toISOString()
}

/** Drop undefined values and empty arrays so the output stays tidy. */
function clean(obj: JsonLd): JsonLd {
  const out: JsonLd = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue
    if (Array.isArray(value) && value.length === 0) continue
    out[key] = value
  }
  return out
}

function personNode(input: PersonInput): JsonLd {
  return clean({ "@type": "Person", name: input.name, url: input.url, image: input.image, sameAs: input.sameAs ? [...input.sameAs] : undefined })
}

function organizationNode(input: OrganizationInput): JsonLd {
  return clean({
    "@type": "Organization",
    name: input.name,
    url: input.url,
    logo: input.logo ? { "@type": "ImageObject", url: input.logo } : undefined,
    sameAs: input.sameAs ? [...input.sameAs] : undefined,
  })
}

const partyNode = (input: PersonInput | OrganizationInput, type: "person" | "organization" = "person"): JsonLd =>
  type === "organization" ? organizationNode(input) : personNode(input)

export function person(input: PersonInput): JsonLd {
  return { "@context": CONTEXT, ...personNode(input) }
}

export function organization(input: OrganizationInput): JsonLd {
  return { "@context": CONTEXT, ...organizationNode(input) }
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
  })
}

export function blogPosting(input: BlogPostingInput): JsonLd {
  const authors = input.author === undefined ? [] : Array.isArray(input.author) ? input.author : [input.author as PersonInput]
  return clean({
    "@context": CONTEXT,
    "@type": "BlogPosting",
    headline: input.headline,
    description: input.description,
    url: input.url,
    mainEntityOfPage: { "@type": "WebPage", "@id": input.url },
    image: typeof input.image === "string" ? input.image : input.image ? [...input.image] : undefined,
    datePublished: iso(input.datePublished),
    dateModified: iso(input.dateModified ?? input.datePublished),
    author: authors.length === 1 ? personNode(authors[0]) : authors.map(personNode),
    publisher: input.publisher ? partyNode(input.publisher, input.publisherType) : undefined,
    keywords: input.keywords?.length ? input.keywords.join(", ") : undefined,
    articleSection: input.articleSection,
    inLanguage: input.inLanguage,
  })
}

export function breadcrumbList(items: readonly BreadcrumbInput[]): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
  }
}

/** JSON for a `<script type="application/ld+json">` body: `<`, U+2028 and U+2029 escaped. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")
}
