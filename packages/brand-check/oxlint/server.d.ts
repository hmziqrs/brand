import type { OxlintConfig, OxlintOverride } from "oxlint";

export declare function serverOverride(files: readonly string[]): OxlintOverride;

declare const config: OxlintConfig;
export default config;
