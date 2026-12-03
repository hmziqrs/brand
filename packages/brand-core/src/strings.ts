/**
 * Every word the kit's site pieces write on their own: aria labels, button
 * words, empty states, form messages, group names. One dictionary with plain
 * English defaults, so a site can reword or translate the chrome in one place:
 * `defineSite({ strings: { footer: { rss: "Feed" } } })` (a partial, deep
 * override). Props on a piece still win over both.
 *
 * `{name}`-style holes are filled with `fill()`.
 */

/** The kit's chrome words, by piece. */
export interface KitStrings {
  nav: {
    /** The main nav's label. */
    main: string
    /** The phone menu button and panel. */
    menu: string
    /** The overflow menu when the links don't fit. */
    more: string
    /** The announcement's close button. */
    closeAnnouncement: string
    /** The header's GitHub button. */
    github: string
  }
  theme: {
    /** The theme toggle's label. */
    toggle: string
    /** A toggle that names what it does next (Svelte's): in dark mode. */
    toLight: string
    /** The same, in light mode. */
    toDark: string
  }
  footer: {
    /** The link columns' nav label. */
    columns: string
    /** The socials row's label. */
    socials: string
    /** The family row's name when the site config gives none. */
    family: string
    /** Before the RSS link under the newsletter: "Or follow the". */
    follow: string
    /** The RSS link's words. */
    rss: string
  }
  newsletter: {
    /** The email field's label. */
    label: string
    placeholder: string
    submit: string
    invalid: string
    captcha: string
    sending: string
    done: string
    /** `{time}` is the wait. */
    busy: string
    failed: string
    offline: string
    /** NewsletterBand's heading. */
    title: string
    /** NewsletterBand's feed button. */
    rss: string
  }
  consent: {
    title: string
    lede: string
    /** The link to the policy. */
    policy: string
    essential: string
    essentialNote: string
    essentialLabel: string
    decline: string
    accept: string
    choose: string
    save: string
    back: string
    /** The default optional kind. */
    analytics: string
    analyticsNote: string
  }
  post: {
    /** The contents box's label. */
    contents: string
    /** The related posts' heading. */
    related: string
    /** The byline's label. */
    writtenBy: string
    /** `{name}` and `{platform}`: "Ada on GitHub". */
    authorOn: string
    /** The big card's link words. */
    read: string
    /** PostList with nothing to show. */
    empty: string
  }
  share: {
    label: string
    more: string
    /** `{name}` is the network. */
    on: string
    copy: string
    /** The sentence variant's start: "Share this page on". */
    sentence: string
    /** Before the last network in the sentence: "or". */
    or: string
  }
  topics: {
    /** The chip that shows every topic. */
    all: string
    /** `{topic}`: MagazineIndex's empty topic. */
    empty: string
    search: string
    startHere: string
    latest: string
    furtherBack: string
    furtherBackHint: string
    shelf: string
    shelfLede: string
    /** TopicCards' mark on the picked topic. */
    showing: string
    /** TopicCards' count words: one post, many posts. */
    post: string
    posts: string
    /** `{minutes}` of reading in a topic. */
    minutes: string
    /** `{title}` of a topic's newest post. */
    latestTitle: string
  }
  legal: {
    /** Before the date: "Last updated". */
    updated: string
    contents: string
    summary: string
    questions: string
    documents: string
    /** Before "Last updated" on a legal page's note: "Legal". */
    kind: string
    /** The link to a document's change history. */
    history: string
  }
  notFound: {
    /** The heading over the suggested pages. */
    next: string
  }
  changelog: {
    search: string
    /** `{count}` older releases. */
    openOlder: string
    /** Before the query: "No change matches". */
    empty: string
    latest: string
    latestRelease: string
    hide: string
    /** `{count}` and `{s}` (the plural "s"). */
    showAll: string
    kinds: string
    /** Closes the older releases again. */
    fold: string
    /** After the query when a kind is picked: "in {kind}". */
    in: string
  }
  faq: {
    search: string
    reviewed: string
    topics: string
    /** Before the query: "No questions match". */
    empty: string
    emptyEnd: string
  }
  code: {
    /** The tab list over a block with versions. */
    versions: string
    copy: string
    copied: string
  }
  docs: {
    /** The docs menu's label. */
    pages: string
    /** The link to a page's source. */
    edit: string
    /** `{product}`: the link to the product's repository. */
    github: string
  }
  /** BackLink's default words. */
  back: string
}

/** A deep partial: any key at any depth can be left out. */
export type DeepPartial<T> = { [K in keyof T]?: T[K] extends string ? string : T[K] extends object ? DeepPartial<T[K]> : T[K] }

/** The defaults: plain English. */
export const kitStrings: KitStrings = {
  nav: {
    main: "Main",
    menu: "Menu",
    more: "More",
    closeAnnouncement: "Close the announcement",
    github: "GitHub",
  },
  theme: { toggle: "Dark mode", toLight: "Switch to light", toDark: "Switch to dark" },
  footer: {
    columns: "Footer",
    socials: "Elsewhere",
    family: "More sites",
    follow: "Or follow the",
    rss: "RSS feed",
  },
  newsletter: {
    label: "Email address",
    placeholder: "you@example.com",
    submit: "Subscribe",
    invalid: "Enter an email address like you@example.com.",
    captcha: "Finish the check above the button, then try again.",
    sending: "Subscribing…",
    done: "Almost there. Check your inbox and confirm your address.",
    busy: "Too many tries from here. Try again in {time}.",
    failed: "That didn't go through. Check the address and try again.",
    offline: "Couldn't reach the server. Check your connection and try again.",
    title: "Get the next post by email.",
    rss: "RSS",
  },
  consent: {
    title: "Cookies",
    lede: "We use essential cookies to make the site work. With your yes, we'd also use a few to understand visits.",
    policy: "How we use them",
    essential: "Essential",
    essentialNote: "Sign-in and security. Always on.",
    essentialLabel: "Essential, always on",
    decline: "Only essential",
    accept: "Accept all",
    choose: "Choose",
    save: "Save my choices",
    back: "Back",
    analytics: "Analytics",
    analyticsNote: "Counts visits so we can see which pages help.",
  },
  post: {
    contents: "On this page",
    related: "More from the blog",
    writtenBy: "Written by",
    authorOn: "{name} on {platform}",
    read: "Read the post",
    empty: "No posts match that. Try another word or topic.",
  },
  share: {
    label: "Share this post",
    more: "Or share on",
    on: "Share on {name}",
    copy: "Copy link",
    sentence: "Share this page on",
    or: "or",
  },
  topics: {
    all: "All",
    empty: "No posts in {topic} yet.",
    search: "Search posts",
    startHere: "Start here",
    latest: "Latest",
    furtherBack: "Further back",
    furtherBackHint: "Point at a title to see its drawing",
    shelf: "Read by category.",
    shelfLede: "Pick one to filter the latest posts. Pick it again to see everything.",
    showing: "Showing",
    post: "post",
    posts: "posts",
    minutes: "{minutes} min of reading",
    latestTitle: "Latest: {title}",
  },
  legal: {
    updated: "Last updated",
    contents: "Contents",
    summary: "The short version",
    questions: "Questions",
    documents: "Legal documents",
    kind: "Legal",
    history: "Every change is in the GitHub history",
  },
  notFound: { next: "Try one of these" },
  changelog: {
    search: "Search the changes",
    openOlder: "Open all {count} older releases",
    empty: "No change matches",
    latest: "Latest",
    latestRelease: "Latest release",
    hide: "Hide the changes",
    showAll: "Show all {count} change{s}",
    kinds: "Kinds of change",
    fold: "Fold the older releases",
    in: "in {kind}",
  },
  faq: {
    search: "Search questions",
    reviewed: "Reviewed",
    topics: "Topics",
    empty: "No questions match",
    emptyEnd: "Try another word.",
  },
  code: { versions: "Versions", copy: "Copy", copied: "Copied" },
  docs: { pages: "Docs pages", edit: "Edit this page on GitHub", github: "{product} on GitHub" },
  back: "Back",
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype

/**
 * Merges plain objects key by key; arrays, functions and every other value in
 * `over` replace what is in `base`. `undefined` in `over` keeps `base`.
 */
export function deepMerge<T>(base: T, over: unknown): T {
  if (over === undefined) return base
  if (!isPlainObject(base) || !isPlainObject(over)) return over as T
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(over)) {
    if (value === undefined) continue
    out[key] = key in out ? deepMerge(out[key], value) : value
  }
  return out as T
}

/** The defaults with a site's (or a piece's) overrides on top. */
export function resolveStrings(...overrides: (DeepPartial<KitStrings> | undefined)[]): KitStrings {
  return overrides.reduce<KitStrings>((acc, over) => deepMerge(acc, over), kitStrings)
}

/** Fills `{name}` holes: `fill("Share on {name}", { name: "X" })`. Unknown holes stay as written. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (hole, key: string) => (key in values ? String(values[key]) : hole))
}
