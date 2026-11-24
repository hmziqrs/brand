export const businesses = ["invoicing", "dog walking", "bread", "tax law", "plumbing", "gardening"] as const;

export type Business = (typeof businesses)[number];

export const skins = {
  invoicing: "glow",
  "dog walking": "saas",
  bread: "bento",
  "tax law": "editorial",
  plumbing: "glass",
  gardening: "brutal",
} as const;

export const words: Record<Business, { name: string; links: [string, string]; title: string; lede: string; cta: string }> = {
  invoicing: { name: "tally", links: ["Prices", "Sign in"], title: "Send an invoice in one minute.", lede: "Late payers get a reminder every Monday.", cta: "Send one free" },
  "dog walking": { name: "longlead", links: ["Walkers", "Prices"], title: "One long walk, every day.", lede: "Rain or not, with the same walker.", cta: "Book a walk" },
  bread: { name: "crumb", links: ["Loaves", "Find us"], title: "We bake at five and open at seven.", lede: "Three loaves on Mill Street, until they run out.", cta: "See today's loaves" },
  "tax law": { name: "hale & orr", links: ["Fees", "Contact"], title: "We answer your tax letters.", lede: "Send us the letter. We write back to the tax office.", cta: "Send a letter" },
  plumbing: { name: "plumbline", links: ["Prices", "Areas"], title: "A plumber who picks up the phone.", lede: "Call before noon and we come the same day.", cta: "Call 555 0134" },
  gardening: { name: "hedgerow", links: ["Prices", "Book"], title: "Your hedge, cut every third week.", lede: "We cut it and take the clippings with us.", cta: "Get a price" },
};

export const rotate = (business: Business, by: number): Business => businesses[(businesses.indexOf(business) + by) % businesses.length]!;
