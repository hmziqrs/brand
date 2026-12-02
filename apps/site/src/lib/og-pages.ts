export type OgCard = {
  slug: string;
  title: string;
  label: string;
  /** Replaces the default rings, which are drawn from the slug. */
  graphic?: "wall" | "rules" | "dropped" | "splash";
  tone?: "orange";
};

export const siteCard: OgCard = { slug: "rings", title: "You must've come across sites like these.", label: "Rings" };

export const exampleCards: OgCard[] = [
  { slug: "wall", title: "You must've come across sites like these.", label: "Slop wall", graphic: "wall" },
  { slug: "band", title: "The rules I give every agent.", label: "Orange band", graphic: "rules", tone: "orange" },
  { slug: "list", title: "What I use now, and what I stopped using.", label: "Struck-through list", graphic: "dropped" },
  { slug: "frame", title: "The raw files for every video.", label: "Video frame", graphic: "splash" },
];
