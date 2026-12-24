import { defineSite } from "@hmziqrs/brand-core/site";

export default defineSite({
  id: "example",
  url: "https://example.com",
  basePath: "/app",
  trailingSlash: "always",
  newsletter: { action: "/api/subscribe", page: "/newsletter" },
});
