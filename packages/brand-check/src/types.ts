export type SourceRule =
  | "colors"
  | "motion"
  | "controls"
  | "labels"
  | "above-h1"
  | "scale"
  | "scale-names"
  | "radius-nesting"
  | "classes"
  | "primitive-copy"
  | "wrapper"
  | "grey-surface"
  | "comments"
  | "suppressions"
  | "literal-text"
  | "rtl"
  | "intl"
  | "messages"
  | "locale-links"
  | "kit-shadow"
  | "sources"
  | "section-lede-prop"
  | "split-heading"
  | "hero-border";
export type HtmlRule =
  | "above-h1"
  | "labels"
  | "footer-form"
  | "duplicate-lede"
  | "site-chrome"
  | "sticky-nav"
  | "flat-mark"
  | "section-lede"
  | "gray-band"
  | "post-rows"
  | "material-use"
  | "glass-ground"
  | "unique-title"
  | "shared-og"
  | "empty-link"
  | "missing-asset"
  | "empty-search"
  | "link-slash";
export type Rule = SourceRule | HtmlRule;

export type Exemption = readonly string[] | ((file: string, rule: Rule) => boolean);

export interface Finding {
  rule: Rule;
  file: string;
  line?: number;
  message: string;
  snippet: string;
  slot?: string;
}

export interface Comment {
  kind: "line" | "block" | "html" | "shebang";
  start: number;
  end: number;
  line: number;
  text: string;
}

export interface GateContext {
  previous?: string;
  bin: boolean;
}

export interface ScanCache {
  gitTop: Map<string, string | null>;
  gitFiles: Map<string, readonly string[] | null>;
  changed: Map<string, Set<string>>;
  files: Map<string, Promise<string>>;
  sourcesAt: Map<string, string>;
}

export interface SourceOptions {
  rules?: readonly Rule[];
  exempt?: Exemption;
  cwd?: string;
  stylesheet?: string | readonly string[];
  defines?: readonly string[];
  ban?: readonly string[];
  kit?: readonly string[];
  since?: string;
  cache?: ScanCache;
}

export interface FamilyIcon {
  symbol: string;
  material?: string | null;
}

export interface HtmlOptions {
  rules?: readonly Rule[];
  finished?: boolean;
  siteMaterial?: string | null;
  family?: readonly FamilyIcon[];
  exempt?: Exemption;
  cwd?: string;
  cache?: ScanCache;
}
