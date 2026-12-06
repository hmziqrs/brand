import { iconResponse } from "../icon-route.ts";

export const prerender = true;

export function GET() {
  return iconResponse("icon-512.png");
}
