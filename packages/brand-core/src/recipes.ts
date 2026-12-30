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

const insetFocusRing = `${focusRing} focus-visible:ring-inset`;

export const measure = "max-w-[46rem]";

export const container = { narrow: "max-w-[46rem]", default: "max-w-5xl", wide: "max-w-[82rem]" } as const;

export type ContainerSize = keyof typeof container;

export const coverSizes = {
  band: "100vw",
  wide: "(min-width: 82rem) 79rem, 100vw",
  narrow: "(min-width: 46rem) 43rem, 100vw",
  half: "(min-width: 82rem) 39rem, (min-width: 40rem) 50vw, 100vw",
  third: "(min-width: 82rem) 26rem, (min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw",
} as const;

export const rail = "lg:grid lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16";

export const railList = "flex flex-col border-s";

export const railItem = `-ms-px flex min-w-0 flex-1 items-center gap-3 border-s border-transparent py-2 ps-4 text-start text-muted-foreground no-underline transition-colors ${insetFocusRing} hover:text-foreground focus-visible:text-foreground aria-[current]:border-primary aria-[current]:text-foreground motion-reduce:transition-none`;

export const railItemDeep = "ps-8 text-sm";

export const railNested = "ms-4 flex flex-col border-s";

export const railGroup = "group/rail flex flex-col gap-2";

export const railGroupTitle = "flex items-center gap-2 text-xs font-medium text-muted-foreground";

export const railMarker =
  "pointer-events-none absolute top-0 start-0 w-px bg-primary opacity-0 data-placed:opacity-100 data-glide:transition-[transform,height,opacity] data-glide:duration-300 data-glide:ease-out motion-reduce:transition-none";

export const railToggle =
  "group/toggle inline-flex size-6 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

export const railGroupToggle =
  "group/toggle flex min-w-0 flex-1 items-center gap-2 rounded-control text-start transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[expanded=false]:group-has-[[aria-current]]/rail:text-foreground motion-reduce:transition-none";

export const railAside = "lg:grid lg:grid-cols-[12rem_minmax(0,46rem)_minmax(0,1fr)] lg:gap-x-12";

export const chip =
  "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:text-foreground";

export const chipGroup = "flex flex-wrap gap-2";

export const tabStrip = {
  segmented:
    "inline-flex h-9 w-fit max-w-full min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden scrollbar-none rounded-control border p-1",
  line: "flex max-w-full min-w-0 gap-6 overflow-x-auto overflow-y-hidden scrollbar-none border-b",
} as const;

export const tabStripItem = {
  segmented:
    "inline-flex h-full shrink-0 items-center justify-center whitespace-nowrap rounded-control-inner px-3 [&>svg]:me-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary/10 aria-pressed:text-foreground aria-selected:bg-primary/10 aria-selected:text-foreground aria-[current=page]:bg-primary/10 aria-[current=page]:text-foreground dark:aria-pressed:bg-primary/20 dark:aria-pressed:text-brand-ink dark:aria-selected:bg-primary/20 dark:aria-selected:text-brand-ink dark:aria-[current=page]:bg-primary/20 dark:aria-[current=page]:text-brand-ink",
  line: "flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 border-transparent py-3 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:text-foreground aria-selected:border-primary aria-selected:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground",
} as const;

export const signatureSize = (name: string): string =>
  `min(${Math.min(33, 100 / (0.52 * name.length + 0.43)).toFixed(2)}cqw, 88px)`;

export const iconSize = { logo: "size-4", line: "size-4", tile: "size-5", lone: "size-5" } as const;

export const copyRow = {
  base: "flex min-w-0 items-center text-sm",
  width: { fit: "w-fit max-w-full", wide: "max-w-[52rem]" },
  frame: { card: "gap-4 rounded-card border", control: "gap-2 rounded-control border" },
  edge: {
    card: { button: "py-2 ps-6 pe-2", bare: "py-3 px-6" },
    control: { button: "py-1 ps-4 pe-1", bare: "py-1 px-4" },
  },
  button: { card: "rounded-card-inner", control: "rounded-control-inner" },
  value: {
    card: "min-w-0 flex-1 break-words",
    control: "min-w-0 flex-1 py-1 break-words",
  },
  command: {
    card: `min-w-0 flex-1 overflow-x-auto scroll-fade-x scrollbar-none whitespace-nowrap ${insetFocusRing}`,
    control: `min-w-0 flex-1 overflow-x-auto scroll-fade-x scrollbar-none py-1 whitespace-nowrap ${insetFocusRing}`,
  },
  url: {
    card: `min-w-0 flex-1 overflow-x-auto scroll-fade-x scrollbar-none text-start font-mono text-sm whitespace-nowrap ${insetFocusRing}`,
    control: `min-w-0 flex-1 overflow-x-auto scroll-fade-x scrollbar-none py-1 text-start font-mono text-sm whitespace-nowrap ${insetFocusRing}`,
  },
} as const;
