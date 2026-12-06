import { iconResponse } from "../icon-route.ts";

export const prerender = true;

export function GET() {
  return iconResponse("site.webmanifest");
}
