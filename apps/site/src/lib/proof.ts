export const businesses = [
  ["invoicing", "glow"],
  ["dog walking", "saas"],
  ["bread", "bento"],
  ["tax law", "editorial"],
  ["plumbing", "glass"],
  ["gardening", "brutal"],
] as const;

export const headlines = [
  ["invoicing", "glow", 9],
  ["tax law", "editorial", 16],
  ["bread", "bento", 25],
  ["gardening", "brutal", 12],
] as const;

export const fonts = {
  before: ["Invoicing, reimagined", "Navigate your taxes with confidence", "Artisan bread, elevated", "Transform your outdoor space"],
  after: ["Send an invoice in one minute.", "We answer your tax letters.", "We bake at five and open at seven.", "Your hedge, cut every third week."],
} as const;

export const steps = [
  "Use Claude, and have it build artifacts.",
  "Give it all of your sites.",
  "Give it websites you love.",
  "Give it something you like.",
  "Ask for landing page variants.",
  "Decide on a color.",
  "Ask for light and dark modes.",
  "Ask for a simple, unique graphic.",
  "Ask for variants of sections.",
  "Move on to other pages.",
  "Create more identity.",
] as const;
