import type { Snippet } from "svelte";

export type DetailItem = {
  label: Snippet | string;
  value?: Snippet | string;
  copy?: string;
  mono?: boolean;
};
