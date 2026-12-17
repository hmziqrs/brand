export const type = {
  display: "text-display font-medium text-balance [overflow-wrap:anywhere]",
  title: "text-title font-medium text-balance [overflow-wrap:anywhere]",
  headline: "text-headline font-medium text-balance [overflow-wrap:anywhere]",
  section: "text-section font-medium text-balance",
  band: "text-title font-medium text-balance [overflow-wrap:anywhere]",
  item: "text-lg font-medium",
  lede: "text-lede text-muted-foreground max-w-prose [overflow-wrap:anywhere]",
  body: "text-body",
  small: "text-sm text-muted-foreground",
  label: "text-sm font-medium text-muted-foreground",
  number: "font-medium tabular-nums text-brand-ink",
} as const;

export type TypeRole = keyof typeof type;

export const typeSizes = ["display", "title", "headline", "section", "figure", "lede", "body", "code"] as const;

export type TypeSize = (typeof typeSizes)[number];

export const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export const measure = "max-w-[46rem]";

export const container = { narrow: "max-w-[46rem]", default: "max-w-5xl", wide: "max-w-[82rem]" } as const;

export type ContainerSize = keyof typeof container;

export const rail = "lg:grid lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16";

export const railList = "flex flex-col border-s";

export const railItem =
  "-ms-px flex min-w-0 flex-1 items-center gap-3 border-s border-transparent py-2 ps-4 text-start text-muted-foreground no-underline transition-colors outline-none hover:text-foreground focus-visible:text-foreground aria-[current]:border-primary aria-[current]:text-foreground motion-reduce:transition-none";

export const railItemDeep = "ps-8 text-sm";

export const railNested = "ms-4 flex flex-col border-s";

export const railGroup = "flex flex-col gap-2";

export const railGroupTitle = "flex items-center gap-2 text-xs font-medium text-muted-foreground";

export const railMarker =
  "pointer-events-none absolute top-0 start-0 w-px bg-primary opacity-0 data-placed:opacity-100 data-glide:transition-[transform,height,opacity] data-glide:duration-300 data-glide:ease-out motion-reduce:transition-none";

export const railToggle =
  "group/toggle inline-flex size-6 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

export const railAside = "lg:grid lg:grid-cols-[12rem_minmax(0,46rem)_minmax(0,1fr)] lg:gap-x-12";

export const signatureSize = (name: string): string =>
  `${Math.min(33, 100 / (0.52 * name.length + 0.43)).toFixed(2)}cqw`;

export const iconSize = { logo: "size-4", line: "size-4", tile: "size-5", lone: "size-5" } as const;
