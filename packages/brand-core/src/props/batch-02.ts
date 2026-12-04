export type AppPageHeaderProps = {
  title: string;
  description?: string;
  back?: { label: string; href: string };
  tabs?: { label: string; href: string; count?: number }[];
  currentPath?: string;
  tabsLabel?: string;
};

export type AppTableFrameProps = {
  stickyFirstColumn?: boolean;
};

export type AuthLayoutProps = {
  variant?: "centered" | "split";
  title: string;
  description?: string;
};

export type BigNumbersProps = {
  /** Each number and its label: `["12", "releases"]`. */
  items: readonly (readonly [value: string, label: string])[];
};

export type BrandHeroProps = {
  title: string;
  accent?: string;
  lede: string;
  align?: "left" | "center";
  panel?: boolean;
  /** On with `panel`. */
  scrim?: boolean;
  titleClass?: string;
};

export type BrandIconProps = {
  /** An icon from `simple-icons`, e.g. `siGithub`, or any `{ path }` in its 24×24 box. */
  icon: { path: string };
  /** Give a label when the logo stands alone; leave it out next to text. */
  label?: string;
};
