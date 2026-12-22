import { afterEach, describe, expect, test } from "bun:test";
import { defineSite, type Site } from "@hmziqrs/brand-core/site";
import { setBrandSite } from "../site.ts";
import { localizedLink, localizeHref } from "./href.ts";

const siteWith = (trailingSlash?: Site["trailingSlash"]) =>
  defineSite({ id: "test", url: "https://test.example", ...(trailingSlash ? { trailingSlash } : {}) });
const routing = { locales: ["en", "ar"], baseLocale: "en" };

afterEach(() => setBrandSite(siteWith()));

describe("localizeHref and localizedLink", () => {
  test("follow the trailing slash the site sets", () => {
    setBrandSite(siteWith("always"));
    expect(localizeHref("/blog?page=2", "ar")).toBe("/ar/blog/?page=2");
    expect(localizedLink("/blog", "ar", { current: "en", routing }).href).toBe("/ar/blog/");
    setBrandSite(siteWith("never"));
    expect(localizeHref("/blog/", "en")).toBe("/blog");
  });

  test("leave the path alone when the site sets nothing", () => {
    setBrandSite(siteWith());
    expect(localizeHref("/blog", "ar")).toBe("/ar/blog");
    expect(localizeHref("/blog/", "ar")).toBe("/ar/blog/");
    expect(localizedLink("/blog", "ar", { current: "en", routing }).href).toBe("/ar/blog");
  });
});
