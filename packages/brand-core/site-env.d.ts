declare module "virtual:hmziq/site" {
  export const site: import("@hmziqrs/brand-core/site").Site;
  export const icons: { light: boolean } | false;
  export const version: string;
}

declare module "virtual:hmziq/icons-server" {
  export const dir: string | null;
  export const files: string[];
}
