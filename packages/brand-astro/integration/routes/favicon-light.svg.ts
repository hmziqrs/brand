import { iconResponse } from "../icon-route.ts";

export const prerender = true;

export function GET() {
  return iconResponse("favicon-light.svg");
}
