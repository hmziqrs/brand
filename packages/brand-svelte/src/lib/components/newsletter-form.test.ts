import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/svelte";
import { defineSite } from "@hmziqrs/brand-core/site";
import { brandSite, setBrandSite } from "$brand/site.js";
import NewsletterForm from "./newsletter-form.svelte";

const initial = brandSite();

afterEach(() => {
  cleanup();
  setBrandSite(initial);
});

describe("NewsletterForm", () => {
  test("posts to the endpoint as written behind the base path, also when pages end with a slash", () => {
    setBrandSite(
      defineSite({
        id: "example",
        url: "https://example.com",
        basePath: "/app",
        trailingSlash: "always",
        newsletter: { action: "/api/subscribe" },
      }),
    );
    render(NewsletterForm);
    expect(document.querySelector("form")?.getAttribute("action")).toBe("/app/api/subscribe");
  });
});
