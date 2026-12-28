import { describe, expect, it } from "bun:test";
import { defineSite, familyMaterial, isCurrent, mergeSite } from "../src/site";
import { hmziq, hmziqMaterial, hmziqSites } from "../src/presets/hmziq";
import { texturesFor } from "../src/vite";
import { CREDIT_LABEL, KIT_URL } from "../src/credit";

const blog = defineSite({ preset: hmziq, id: "blog", url: "https://blog.hmziq.rs/" });
const acme = defineSite({ id: "acme", url: "https://acme.test" });

describe("defineSite neutral defaults", () => {
  it("names nobody: no family, author, socials, maker or roster icons", () => {
    expect(acme.name).toBe("acme");
    expect(acme.wordmark).toBe("acme");
    expect(acme.maker).toBeUndefined();
    expect(acme.entry).toBeUndefined();
    expect(acme.others).toEqual([]);
    expect(acme.family).toEqual({ title: "More sites", sites: [] });
    expect(acme.author).toBeUndefined();
    expect(acme.socials).toEqual([]);
    expect(acme.icons).toBe(false);
    expect(acme.signature).toBe(false);
    expect(acme.copyright.holder).toBe("acme");
    expect(acme.footer).toEqual({
      variant: "columns",
      columns: [],
      backdrop: "none",
      command: undefined,
      status: undefined,
    });
    expect(acme.theme).toEqual({ default: "dark", storageKey: "theme" });
    expect(acme.lang).toBe("en");
    expect(acme.locale).toBe("en_US");
  });

  it("credits the kit by default, rewords it, or drops it", () => {
    expect(acme.credit).toEqual({ label: CREDIT_LABEL, href: KIT_URL });
    expect(defineSite({ id: "a", url: "https://a.test", credit: false }).credit).toBe(false);
    expect(defineSite({ id: "a", url: "https://a.test", credit: { label: "Made with the hmziq kit" } }).credit).toEqual(
      { label: "Made with the hmziq kit", href: KIT_URL },
    );
    expect(() => defineSite({ id: "a", url: "https://a.test", credit: { label: "Made by us" } })).toThrow(
      /name the kit/,
    );
  });

  it("takes a family from the config and leaves itself out of the row", () => {
    const sites = [
      { id: "a", name: "A", symbol: "Aa", href: "https://a.test", note: "", material: "copper-sweep", maker: "by us" },
      { id: "b", name: "B", symbol: "Bb", href: "https://b.test", note: "", material: null },
    ];
    const s = defineSite({ id: "a", url: "https://a.test", family: { title: "Ours", sites } });
    expect(s.name).toBe("A");
    expect(s.maker).toBe("by us");
    expect(s.icons).toBe(true);
    expect(s.others.map((e) => e.id)).toEqual(["b"]);
    expect(s.family.title).toBe("Ours");
    expect(familyMaterial("Aa", s.family.sites)).toBe("copper-sweep");
    expect(familyMaterial("Zz", s.family.sites)).toBeNull();
    expect(familyMaterial("Aa")).toBeNull();
  });
});

describe("the hmziq preset", () => {
  it("fills identity from the roster", () => {
    expect(blog.name).toBe("Blog");
    expect(blog.shortName).toBe("Blog");
    expect(blog.wordmark).toBe("blog");
    expect(blog.maker).toBe("by hmziq");
    expect(blog.entry?.id).toBe("blog");
    expect(blog.url).toBe("https://blog.hmziq.rs");
    expect(blog.signature).toBe(false);
    expect(blog.family.title).toBe("More sites");
    expect(blog.icons).toBe(true);
    expect(blog.author?.symbol).toBe("Hq");
    expect(blog.handle("x")).toBe("hmziqrs");
  });

  it("lets the input win, and maker: false shows none", () => {
    const s = defineSite({
      preset: hmziq,
      id: "blog",
      url: "https://x.dev",
      name: "Notes",
      shortName: "N",
      wordmark: "notes",
      maker: false,
      tagline: "Short",
      lang: "de",
      theme: { default: "light" },
    });
    expect([s.name, s.shortName, s.wordmark, s.maker, s.description, s.lang, s.theme.default]).toEqual([
      "Notes",
      "N",
      "notes",
      undefined,
      "Short",
      "de",
      "light",
    ]);
  });

  it("merges deeply under the input; arrays replace", () => {
    const merged = mergeSite({
      preset: hmziq,
      id: "blog",
      url: "https://x.dev",
      author: { name: "Someone" },
      family: [],
    });
    expect(merged.author).toEqual({ ...hmziq.author, name: "Someone" });
    expect(merged.family).toEqual([]);
    expect(defineSite({ ...hmziq, id: "blog", url: "https://x.dev" }).family.title).toBe("More sites");
  });

  it("works for an id off the roster", () => {
    const s = defineSite({ preset: hmziq, id: "side-project", url: "https://side.dev" });
    expect(s.entry).toBeUndefined();
    expect(s.name).toBe("side-project");
    expect(s.maker).toBeUndefined();
    expect(s.others).toHaveLength(hmziqSites.length);
  });

  it("gives the roster makers", () => {
    const maker = (id: string) => hmziqSites.find((e) => e.id === id)?.maker;
    expect(["blog", "labs", "freeoxide", "claude-multi", "supernsh"].map(maker)).toEqual([
      "by hmziq",
      "by hmziq",
      "by hmziq",
      "by hmziq",
      "by hmziq",
    ]);
    expect(["gpui-starter", "gpui-query", "gpui-form"].map(maker)).toEqual([
      "by freeoxide",
      "by freeoxide",
      "by freeoxide",
    ]);
    expect(["supermotion", "scode"].map(maker)).toEqual(["by supernsh", "by supernsh"]);
    expect(maker("oxlabs")).toBe("studio");
    expect(maker("hmziq")).toBeUndefined();
  });

  it("includes textured logo data URLs and URLs for supernsh, supermotion, and scode", () => {
    const byId = (id: string) => hmziqSites.find((entry) => entry.id === id);
    expect(byId("supernsh")?.href).toBe("https://supernsh.dev");
    expect(byId("supermotion")?.href).toBe("https://supermotion.fyi");
    expect(byId("scode")?.href).toBe("https://scode.fyi");
    for (const id of ["supernsh", "supermotion", "scode"]) {
      expect(byId(id)?.logo?.startsWith("data:image/webp;base64,")).toBe(true);
    }
  });

  it("maps marks to their initiative's metal", () => {
    expect(hmziqMaterial("Fx")).toBe("copper-sweep");
    expect(hmziqMaterial("Sn")).toBe("brushed-alloy");
    expect(hmziqMaterial("Gf")).toBe("copper-sweep");
    expect(hmziqMaterial("Bl")).toBeNull();
    expect(hmziqMaterial("Zz")).toBeNull();
  });

  it("gives every initiative site a material the textures package has", () => {
    for (const entry of hmziqSites.filter((site) => site.material !== null))
      expect(texturesFor([entry.material ?? ""]).files, entry.id).not.toEqual([]);
  });

  it("gives personal projects no material, initiatives one, and exposes the site's own", () => {
    const materials = (ids: string[]) =>
      new Set(hmziqSites.filter((entry) => ids.includes(entry.id)).map((entry) => entry.material));
    expect([...materials(["freeoxide", "gpui-starter", "gpui-query", "gpui-form"])]).toEqual(["copper-sweep"]);
    expect([...materials(["hmziq", "blog", "labs", "claude-multi"])]).toEqual([null]);
    expect(blog.material).toBeNull();
    expect(defineSite({ preset: hmziq, id: "gpui-form", url: "https://x.dev" }).material).toBe("copper-sweep");
    expect(defineSite({ preset: hmziq, id: "gpui-form", url: "https://x.dev", material: "terrazzo" }).material).toBe(
      "terrazzo",
    );
    expect(acme.material).toBeNull();
  });

  it("sets the family footer, and a site can override it", () => {
    expect([blog.signature, blog.credit, blog.footer.backdrop]).toEqual([false, false, "heat"]);
    const own = defineSite({
      preset: hmziq,
      id: "blog",
      url: "https://x.dev",
      signature: "Own words",
      credit: true,
      footer: { backdrop: "none", variant: "calm" },
    });
    expect([own.signature, own.footer.backdrop, own.footer.variant]).toEqual(["Own words", "none", "calm"]);
    expect(own.credit).not.toBe(false);
  });

  it("links the footer status under the base path", () => {
    const footer = (status: string | { label: string; href?: string }) =>
      defineSite({ id: "a", url: "https://a.test", basePath: "/kit", footer: { status, command: "bun add a" } }).footer;
    expect(footer({ label: "v1", href: "/changelog" }).status).toEqual({ label: "v1", href: "/kit/changelog" });
    expect(footer("v1").status).toEqual({ label: "v1" });
    expect(footer("v1").command).toBe("bun add a");
  });

  it("leaves itself out of others", () => {
    expect(blog.others.map((e) => e.id)).not.toContain("blog");
    expect(blog.others).toHaveLength(hmziqSites.length - 1);
  });

  it("computes the legal line for this year", () => {
    const year = new Date().getUTCFullYear();
    expect(blog.year).toBe(year);
    expect(blog.legal).toBe(`© ${year} hmziq.`);
    expect(acme.legal).toBe(`© ${year} acme.`);
    expect(defineSite({ id: "x", url: "https://x.dev", copyright: { holder: "freeoxide" } }).legal).toBe(
      `© ${year} freeoxide.`,
    );
  });
});

describe("site.link", () => {
  const docs = defineSite({ id: "blog", url: "https://hmziq.rs", basePath: "/blog" });

  it("puts the base in front of site paths", () => {
    expect(docs.link("/posts/a")).toBe("/blog/posts/a");
    expect(docs.link("/")).toBe("/blog");
    expect(blog.link("/posts/a")).toBe("/posts/a");
  });

  it("passes absolute, mailto, hash and protocol-relative links through", () => {
    for (const href of ["https://x.com/a", "mailto:a@b.c", "#top", "//cdn.dev/a.png", "?q=1"])
      expect(docs.link(href)).toBe(href);
  });

  it("bases topic and tag pages from the config", () => {
    const s = defineSite({
      id: "blog",
      url: "https://hmziq.rs",
      basePath: "/blog/",
      topics: { href: (t) => `/category/${t}` },
      tags: { href: (t) => `/tags/${t}` },
    });
    expect(s.topicHref?.("rust")).toBe("/blog/category/rust");
    expect(s.tagHref?.("cli")).toBe("/blog/tags/cli");
    expect(blog.topicHref).toBeUndefined();
  });

  it("applies trailingSlash mode to internal routes while skipping file paths", () => {
    const always = defineSite({
      id: "blog",
      url: "https://blog.hmziq.rs",
      trailingSlash: "always",
      tags: { href: (t) => `/tags/${t}` },
    });
    expect(always.link("/")).toBe("/");
    expect(always.link("/posts")).toBe("/posts/");
    expect(always.link("/rss.xml")).toBe("/rss.xml");
    expect(always.tagHref?.("cli")).toBe("/tags/cli/");
    const never = defineSite({ id: "blog", url: "https://blog.hmziq.rs", trailingSlash: "never" });
    expect(never.link("/posts/")).toBe("/posts");
    expect(never.link("/")).toBe("/");
  });

  it("posts the contact form to the endpoint as written, whatever trailingSlash says", () => {
    const actionFor = (action: string) =>
      defineSite({
        id: "blog",
        url: "https://blog.hmziq.rs",
        basePath: "/kit",
        trailingSlash: "always",
        contact: { action },
      }).contact?.action;
    expect(actionFor("/api/contact")).toBe("/kit/api/contact");
    expect(actionFor("https://api.example.com/contact")).toBe("https://api.example.com/contact");
  });
});

describe("site.isCurrent", () => {
  it("is segment-aware", () => {
    expect(blog.isCurrent({ href: "/blog" }, "/blog")).toBe(true);
    expect(blog.isCurrent({ href: "/blog" }, "/blog/")).toBe(true);
    expect(blog.isCurrent({ href: "/blog" }, "/blog/a?x=1#y")).toBe(true);
    expect(blog.isCurrent({ href: "/blog" }, "/blogger")).toBe(false);
    expect(blog.isCurrent({ href: "/blog/" }, "/blog/a")).toBe(true);
  });

  it("only matches / at /", () => {
    expect(blog.isCurrent({ href: "/" }, "/")).toBe(true);
    expect(blog.isCurrent({ href: "/" }, "/posts/a")).toBe(false);
  });

  it("takes match paths", () => {
    const item = { href: "/posts", match: ["/category", "/tags"] };
    expect(blog.isCurrent(item, "/category/rust")).toBe(true);
    expect(blog.isCurrent(item, "/tags")).toBe(true);
    expect(blog.isCurrent(item, "/about")).toBe(false);
  });

  it("strips the base from the path", () => {
    const s = defineSite({ id: "blog", url: "https://hmziq.rs", basePath: "/blog" });
    expect(s.isCurrent({ href: "/" }, "/blog")).toBe(true);
    expect(s.isCurrent({ href: "/" }, "/blog/")).toBe(true);
    expect(s.isCurrent({ href: "/posts" }, "/blog/posts/a")).toBe(true);
    expect(s.isCurrent({ href: "/" }, "/blog/posts")).toBe(false);
    expect(isCurrent({ href: "/posts" }, "/blog/posts", "/blog")).toBe(true);
  });

  it("never matches external or missing hrefs", () => {
    expect(blog.isCurrent({ href: "https://x.com/" }, "/")).toBe(false);
    expect(blog.isCurrent({}, "/")).toBe(false);
  });
});

describe("site.isExternal", () => {
  it("is true only for http(s) on another host", () => {
    expect(blog.isExternal("https://x.com/hmziqrs")).toBe(true);
    expect(blog.isExternal("//cdn.example.com/a")).toBe(true);
    expect(blog.isExternal("https://blog.hmziq.rs/posts")).toBe(false);
    expect(blog.isExternal("https://hmziq.rs")).toBe(true);
    expect(blog.isExternal("/posts")).toBe(false);
    expect(blog.isExternal("#top")).toBe(false);
    expect(blog.isExternal("mailto:a@b.c")).toBe(false);
  });
});

describe("topics, tags, dates and handles", () => {
  const s = defineSite({
    id: "blog",
    url: "https://blog.hmziq.rs",
    topics: { tones: { Rust: "pink" }, label: (t) => t.toUpperCase() },
    tags: { label: (t) => `#${t}` },
    dates: { month: "long" },
    socials: [
      { platform: "x", href: "https://x.com/hmziqrs?ref=a" },
      { platform: "github", href: "https://github.com/hmziqrs", handle: "@octo" },
      { platform: "linkedin", href: "https://www.linkedin.com/in/hmziq/" },
      { platform: "mail", href: "mailto:hi@hmziq.rs" },
    ],
  });

  it("takes a topic's tone from the config, any case, else from its name", () => {
    expect(s.topicTone("Rust")).toBe("pink");
    expect(s.topicTone("rust")).toBe("pink");
    expect(["teal", "purple", "pink"]).toContain(s.topicTone("web"));
    expect(blog.topicTone("web")).toBe(s.topicTone("web"));
  });

  it("labels topics and tags", () => {
    expect(s.topicLabel("ai")).toBe("AI");
    expect(blog.topicLabel("ai")).toBe("ai");
    expect(s.tagLabel("cli")).toBe("#cli");
    expect(blog.tagLabel("cli")).toBe("cli");
  });

  it("writes dates in the site's month style", () => {
    expect(s.date("2026-09-03")).toBe("September 3, 2026");
    expect(blog.date("2026-09-03")).toBe("Sep 3, 2026");
  });

  it("finds handles from the profile URL or the handle given", () => {
    expect(s.handle("x")).toBe("hmziqrs");
    expect(s.handle("github")).toBe("octo");
    expect(s.handle("linkedin")).toBe("hmziq");
    expect(s.handle("mail")).toBe("hi@hmziq.rs");
    expect(s.handle("youtube")).toBeUndefined();
  });
});
