import {
  shareHref,
  shareOrder,
  socialIcon,
  socialLabel,
  socialPlatforms,
  type SocialPlatform,
} from "@hmziqrs/brand-core/social";
import type { Tone } from "@hmziqrs/brand-core/tones";
import { site } from "#brand/site.ts";

const logo = (platform: SocialPlatform): string => {
  const glyph = socialIcon(platform);
  return glyph.kind === "logo" ? glyph.path : "";
};

/** @deprecated use socialIcon from "@hmziqrs/brand-core/social" */
export const shareIcons = {
  x: logo("x"),
  hn: logo("hackernews"),
  reddit: logo("reddit"),
  facebook: logo("facebook"),
  telegram: logo("telegram"),
  linkedin: logo("linkedin"),
} as const;

type ShareNetworkItem = {
  name: string;
  icon: string;
  href: (url: string, title: string) => string;
  tone?: Tone;
};

/** @deprecated use SocialPlatform and shareOrder from "@hmziqrs/brand-core/social" */
export type ShareNetwork = ShareNetworkItem;

/** @deprecated use shareOrder and shareHref from "@hmziqrs/brand-core/social" */
export const shareNetworks: ShareNetworkItem[] = shareOrder.map((platform) => ({
  name: socialLabel(platform),
  icon: logo(platform),
  tone: socialPlatforms[platform].tone,
  href: (url: string, title: string) =>
    shareHref(platform, { url, title, via: platform === "x" ? site.handle("x") : undefined }),
}));
