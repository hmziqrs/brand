import { describe, expect, it } from "bun:test";
import { createI18nMiddleware } from "../src/i18n/middleware.ts";

function astroError(name: string, message: string): Error {
  return Object.assign(new Error(message), { name });
}

type Outcome = { status: number; body: string } | { error: Error };

type Handler = (input: { request: Request; locale: string }) => Response | Promise<Response>;

const paraglide = (request: Request, handler: Handler) => {
  const url = new URL(request.url);
  const arabic = url.pathname === "/ar" || url.pathname.startsWith("/ar/");
  const path = arabic ? url.pathname.slice("/ar".length) || "/" : url.pathname;
  return handler({ request: new Request(new URL(path + url.search, url.origin)), locale: arabic ? "ar" : "en" });
};

const noStaticPath = (path: string) =>
  astroError(
    "NoMatchingStaticPathFound",
    `A getStaticPaths() route pattern was matched, but no matching static path was found for requested path \`${path}\`.`,
  );

async function expectRejectsWith(promise: Promise<unknown>, expected: unknown): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBe(expected);
    return;
  }
  throw new Error("Expected promise to reject");
}

function run(pathname: string, own: number, rewrites: Record<string, Outcome>): Promise<Response> {
  const url = new URL(pathname, "https://site.test");
  const context = {
    url,
    request: new Request(url),
    isPrerendered: false,
    locals: {} as Record<string, unknown>,
    rewrite: (target: string | URL): Promise<Response> => {
      const path = new URL(String(target), url.origin).pathname;
      const outcome = rewrites[path] ?? { status: 200, body: "rewritten " + path };
      if ("error" in outcome) return Promise.reject(outcome.error);
      return Promise.resolve(new Response(outcome.body, { status: outcome.status }));
    },
  };
  const next = () => Promise.resolve(new Response("own " + url.pathname, { status: own }));
  const middleware = createI18nMiddleware({ paraglide });
  return Promise.resolve(middleware(context as never, next as never)) as Promise<Response>;
}

describe("i18n middleware", () => {
  it("serves a localized route the app already has", async () => {
    const res = await run("/ar/docs/introduction/", 200, {});
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("own /ar/docs/introduction/");
  });

  it("rewrites a localized request to the base route when the app has no localized route", async () => {
    const res = await run("/ar/tags/news/", 404, {});
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("rewritten /tags/news/");
  });

  it("answers 404 with the localized 404 page when the base dynamic route has no page for the slug", async () => {
    const res = await run("/ar/docs/missing/", 404, {
      "/docs/missing/": { error: noStaticPath("/docs/missing/") },
      "/404": { status: 200, body: "arabic 404" },
    });
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("arabic 404");
  });

  it("answers 404 for every dynamic kind of missing page, not only docs", async () => {
    const targets = [
      "/blog/missing/",
      "/category/missing/",
      "/tags/missing/",
      "/missing.md",
      "/og/missing.png",
      "/missing.txt",
    ];
    for (const target of targets) {
      const res = await run("/ar" + target, 404, {
        [target]: { error: noStaticPath(target) },
        "/404": { status: 200, body: "arabic 404" },
      });
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("arabic 404");
    }
  });

  it("answers 404 with the localized 404 page when the base route itself answers 404", async () => {
    const res = await run("/ar/tags/nope/", 404, {
      "/tags/nope/": { status: 404, body: "base 404" },
      "/404": { status: 200, body: "arabic 404" },
    });
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("arabic 404");
  });

  it("lets a render error in the base route propagate instead of turning it into a 404", async () => {
    const broken = new Error("Cannot read properties of undefined");
    await expectRejectsWith(
      run("/ar/docs/broken/", 404, {
        "/docs/broken/": { error: broken },
        "/404": { status: 200, body: "arabic 404" },
      }),
      broken,
    );
  });

  it("answers 404 when the production build has no prerendered route for the rewritten path", async () => {
    const res = await run("/ar/docs/lookup/", 404, {
      "/docs/lookup/": {
        error: new Error("Unexpectedly unable to find a component instance for route /docs/[...slug]"),
      },
      "/404": { status: 200, body: "arabic 404" },
    });
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("arabic 404");
  });

  it("lets a different error that mentions a route propagate", async () => {
    const other = new Error("Unexpectedly unable to render route /docs/[...slug]");
    await expectRejectsWith(
      run("/ar/docs/other/", 404, {
        "/docs/other/": { error: other },
        "/404": { status: 200, body: "arabic 404" },
      }),
      other,
    );
  });

  it("answers a plain missing localized page with the localized 404 page", async () => {
    const res = await run("/ar/nope", 404, {
      "/nope": { status: 404, body: "not found" },
      "/404": { status: 200, body: "arabic 404" },
    });
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("arabic 404");
  });

  it("serves a base-locale request on its own path", async () => {
    const res = await run("/docs/intro/", 200, {});
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("own /docs/intro/");
  });
});
