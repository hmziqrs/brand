import { hmziqSites as family } from "../../../packages/brand-core/src/presets/hmziq.ts";
import { background, type Ctx, mark, measure, png, text, wrap, wordmark } from "./parts.ts";
import { settings, sizes } from "./settings.ts";

type RenderCtx = Ctx & { theme: { dark: Record<string, string> } };

const found = family.find((s) => s.id === "hmziq");
if (!found) throw new Error("Site hmziq is missing.");
const hmziq = found;

function thumbnail(ctx: RenderCtx, title: string): Buffer {
  const page = ctx.theme.dark;
  const { width: W, height: H } = sizes.thumbnail;
  const pad = 282;
  const markSize = 360;
  const nameSize = 148;

  const gap = Math.round(pad * 0.5);
  const bandTop = pad + markSize + gap;
  const bandBottom = H - pad - Math.round(nameSize * 0.75) - gap;
  const opts = (size: number) => ({ size, weight: 500, tracking: -0.03 }) as const;

  let size = 250;
  let lines = wrap(ctx, title, opts(size), W - 2 * pad);
  const inkHeight = (ls: string[], s: number) => {
    const inks = ls.map((line) => measure(ctx, line, opts(s)));
    return (ls.length - 1) * s * 1.12 + (inks[0]?.top ?? 0) * -1 + (inks.at(-1)?.bottom ?? 0);
  };
  while (inkHeight(lines, size) > bandBottom - bandTop && size > 250 * 0.6) {
    size *= 0.94;
    lines = wrap(ctx, title, opts(size), W - 2 * pad);
  }
  const lineHeight = size * 1.12;
  const inks = lines.map((line) => measure(ctx, line, opts(size)));

  const inkTop = inks[0]?.top ?? 0;
  const inkBottom = (lines.length - 1) * lineHeight + (inks.at(-1)?.bottom ?? 0);
  const firstBaseline = (bandTop + bandBottom) / 2 - (inkTop + inkBottom) / 2;

  const name = wordmark(ctx, page, hmziq.name, { size: nameSize });
  const body = [
    background(ctx, page, W, H),
    `<g transform="translate(${pad} ${pad})">${mark(ctx, page, hmziq.symbol, markSize)}</g>`,
    ...lines.map((line, i) =>
      text(
        ctx,
        line,
        { x: pad, y: firstBaseline + i * lineHeight },
        opts(size),
        ctx.svgPaint(ctx.color(page, "foreground")),
      ),
    ),
    name.svg(pad, H - pad - name.bottom),
  ];
  return png(ctx, W, H, body.join("\n"));
}

export function render(ctx: RenderCtx): Record<string, Buffer> {
  return {
    [`youtube/thumbnail-sample-${sizes.thumbnail.width}x${sizes.thumbnail.height}.png`]: thumbnail(
      ctx,
      settings.sampleVideo.title,
    ),
  };
}
