import { hmziqSites as family } from "../../../packages/brand-core/src/presets/hmziq.ts";
import type { Ctx } from "./parts.ts";
import { settings, sizes } from "./settings.ts";
import { signedCard, signedSite, type SignedCard } from "./signed.ts";

type RenderCtx = Ctx & { theme: { dark: Record<string, string> } };
type Size = { width: number; height: number };

export function siteCardFor(id: string, size: Size): SignedCard {
  const site = family.find((s) => s.id === id);
  if (!site) throw new Error(`Site ${id} is missing.`);
  return {
    ...size,
    site: signedSite({ url: site.href, name: site.name, maker: site.maker }, site.symbol),
    title: settings.headlines[id] ?? site.note ?? site.name,
  };
}

export function ogExportCards(): Record<string, SignedCard> {
  const cards: Record<string, SignedCard> = {};
  for (const { id } of family) {
    cards[`sites/${id}/og-${sizes.og.width}x${sizes.og.height}.png`] = siteCardFor(id, sizes.og);
    cards[`sites/${id}/x-${sizes.xCard.width}x${sizes.xCard.height}.png`] = siteCardFor(id, sizes.xCard);
  }
  for (const { id, repo, card } of settings.github) {
    if (!repo) continue;
    const size = sizes.githubPreview;
    cards[`github/${id}-${size.width}x${size.height}.png`] = card ? { ...size, ...card } : siteCardFor(id, size);
  }
  return cards;
}

export function render(ctx: RenderCtx): Record<string, Buffer> {
  return Object.fromEntries(
    Object.entries(ogExportCards()).map(([file, card]) => [file, signedCard(ctx, ctx.theme.dark, card)]),
  );
}
