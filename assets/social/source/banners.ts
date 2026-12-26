import { hmziqSites as family } from "../../../packages/brand-core/src/presets/hmziq.ts";
import { logoDefaults } from "../../../packages/brand-core/src/logo.ts";
import { background, type Ctx, mark, measure, png, symbolAndSquare, text, wrap, wordmark } from "./parts.ts";
import { settings, sizes } from "./settings.ts";
import { siteCover } from "./site-cover.ts";

type RenderCtx = Ctx & { theme: { dark: Record<string, string> } };

function needSite(id: string) {
  const site = family.find((item) => item.id === id);
  if (!site) throw new Error(`Site ${id} is missing.`);
  return site;
}

const hmziq = needSite("hmziq");

function avatar(ctx: RenderCtx, symbol: string): Buffer {
  const page = ctx.theme.dark;
  const S = sizes.avatar;
  let fontSize = logoDefaults.symbolSize * S;
  let content = symbolAndSquare(ctx, page, symbol, fontSize);
  const reach = () => Math.hypot(content.ink.width / 2, Math.max(-content.ink.top, content.ink.bottom));
  while (reach() > S * 0.4) {
    fontSize *= 0.95;
    content = symbolAndSquare(ctx, page, symbol, fontSize);
  }
  const x = (S - content.ink.width) / 2;
  const y = S / 2 - (content.ink.top + content.ink.bottom) / 2;
  const body = [
    `<rect x="0" y="0" width="${S}" height="${S}" ${ctx.svgPaint(ctx.color(page, logoDefaults.tile))}/>`,
    content.svg(x, y),
  ];
  return png(ctx, S, S, body.join("\n"));
}

function banner(ctx: RenderCtx, width: number, height: number, kind: "x" | "linkedin"): Buffer {
  const page = ctx.theme.dark;
  const tagline = settings.headlines.hmziq;
  const isX = kind === "x";
  const pad = isX ? 150 : 96;
  const markSize = isX ? 128 : 104;
  const nameSize = isX ? 76 : 60;
  const tagSize = isX ? 28 : 25;
  const tagLineHeight = tagSize * 1.35;

  const name = wordmark(ctx, page, hmziq.name, { size: nameSize });
  const nameInk = measure(ctx, hmziq.name, { size: nameSize, weight: 600, tracking: -0.02 });
  const lines = wrap(ctx, tagline ?? "", { size: tagSize }, width - 2 * Math.max(pad, 150) - (isX ? markSize + 72 : 0));
  const tagInks = lines.map((line) => measure(ctx, line, { size: tagSize }));

  const markGap = 36;
  const blockTop = isX ? nameInk.top : -markSize;
  const blockBottom = name.bottom + 36 + (lines.length - 1) * tagLineHeight + (tagInks.at(-1)?.bottom ?? 0);
  const nameBaseline = height / 2 - (blockTop + blockBottom) / 2;
  const tagBaseline = (i: number) => nameBaseline + name.bottom + 36 + i * tagLineHeight;

  const out: string[] = [background(ctx, page, width, height)];
  if (isX) {
    out.push(name.svg(pad, nameBaseline));
    lines.forEach((line, i) =>
      out.push(
        text(
          ctx,
          line,
          { x: pad, y: tagBaseline(i) },
          { size: tagSize },
          ctx.svgPaint(ctx.color(page, "muted-foreground")),
        ),
      ),
    );
    out.push(
      `<g transform="translate(${width - pad - markSize} ${Math.round((height - markSize) / 2)})">${mark(ctx, page, hmziq.symbol, markSize)}</g>`,
    );
  } else {
    const right = width - pad;
    out.push(
      `<g transform="translate(${right - markSize} ${nameBaseline + nameInk.top - markSize - markGap})">${mark(ctx, page, hmziq.symbol, markSize)}</g>`,
    );
    out.push(name.svg(right - name.width, nameBaseline));
    lines.forEach((line, i) =>
      out.push(
        text(
          ctx,
          line,
          { x: right - (tagInks[i]?.width ?? 0), y: tagBaseline(i) },
          { size: tagSize },
          ctx.svgPaint(ctx.color(page, "muted-foreground")),
        ),
      ),
    );
  }
  return png(ctx, width, height, out.join("\n"));
}

function uploadList(): string {
  const sites = family
    .map(
      (s) =>
        `| ${s.name} | \`sites/${s.id}/og-${sizes.og.width}x${sizes.og.height}.png\` | \`sites/${s.id}/x-${sizes.xCard.width}x${sizes.xCard.height}.png\` |`,
    )
    .join("\n");
  const confirmed = settings.github
    .filter((r) => r.repo)
    .map((r) => `| \`${r.repo}\` | \`github/${r.id}-${sizes.githubPreview.width}x${sizes.githubPreview.height}.png\` |`)
    .join("\n");
  const waiting = settings.github
    .filter((r) => !r.repo)
    .map((r) => needSite(r.id).name)
    .join(", ");
  return `# Social images: the upload list

Every file here is generated (\`bun run render-assets --only social\`). Uploads are done by hand, from this list.

## The accounts

Personal accounts: GitHub \`${settings.accounts.github}\`, X \`@${settings.accounts.x}\`, LinkedIn \`${settings.accounts.linkedin}\`.

| Account | Photo | Cover |
| --- | --- | --- |
| X \`@${settings.accounts.x}\` | \`avatars/hmziq-400x400.png\` | \`x/header-${sizes.xHeader.width}x${sizes.xHeader.height}.png\` |
| LinkedIn \`${settings.accounts.linkedin}\` | \`avatars/hmziq-400x400.png\` | \`linkedin/background-${sizes.linkedinBackground.width}x${sizes.linkedinBackground.height}.png\` |
| GitHub \`${settings.accounts.github}\` | \`avatars/hmziq-400x400.png\` | — |

## GitHub repo previews

Upload each PNG manually in GitHub under **Repository → Settings → General → Social preview → Edit → Upload an image** (GitHub has no REST/GraphQL API to set repository social previews).

| Repo | File |
| --- | --- |
${confirmed}

No preview exists for ${waiting} yet; each renders and uploads the day its repository name is confirmed. Files are PNG under 1 MB, as GitHub asks.

## Site cards

Each site's cards go live when that site serves its own head; until then they stay files here.

| Site | og:image | X card |
| --- | --- | --- |
${sites}

## Blog covers

\`blog/cover-sample-${sizes.cover.width}x${sizes.cover.height}.png\`, \`blog/og-sample-${sizes.blogOg.width}x${sizes.blogOg.height}.png\`, \`blog/og-sample-rings-${sizes.blogOg.width}x${sizes.blogOg.height}.png\`, and \`blog/og-sample-page-${sizes.blogOg.width}x${sizes.blogOg.height}.png\` prove the cover templates (\`assets/social/source/post-cover.ts\`); real covers render per post from its title and date.

## Facebook

\`facebook/cover-sample-${sizes.facebookCover.width}x${sizes.facebookCover.height}.png\` proves the cover template (\`assets/social/source/site-cover.ts\`), at twice the 851 by 315 Facebook asks for. The name stays in the middle third, so the phone and computer crops keep it.

## YouTube

\`youtube/thumbnail-sample-${sizes.thumbnail.width}x${sizes.thumbnail.height}.png\` proves the 16:9 thumbnail template (\`assets/social/source/thumbnail.ts\`); real thumbnails render per video from its title. Nothing uploads until the channel is confirmed.

## Avatars

One per site (\`avatars/<site>-${sizes.avatar}x${sizes.avatar}.png\`), for any account a site opens later. Each keeps the mark's content inside the centered 40% circle, so platform circle crops are safe.
`;
}

export function render(ctx: RenderCtx): Record<string, Buffer | string> {
  const files: Record<string, Buffer | string> = {};
  for (const site of family) {
    files[`avatars/${site.id}-${sizes.avatar}x${sizes.avatar}.png`] = avatar(ctx, site.symbol);
  }
  files[`x/header-${sizes.xHeader.width}x${sizes.xHeader.height}.png`] = banner(
    ctx,
    sizes.xHeader.width,
    sizes.xHeader.height,
    "x",
  );
  files[`linkedin/background-${sizes.linkedinBackground.width}x${sizes.linkedinBackground.height}.png`] = banner(
    ctx,
    sizes.linkedinBackground.width,
    sizes.linkedinBackground.height,
    "linkedin",
  );
  const { width, height } = sizes.facebookCover;
  files[`facebook/cover-sample-${width}x${height}.png`] = siteCover(ctx, ctx.theme.dark, {
    name: hmziq.name,
    platform: "facebook",
  });
  files["upload-list.md"] = uploadList();
  return files;
}
