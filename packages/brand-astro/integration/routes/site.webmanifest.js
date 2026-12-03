// Serves site.webmanifest from the brand icon pack (see ../icons.js).
import { iconResponse } from "../icon-route.js";

export const prerender = true;

export function GET() {
  return iconResponse("site.webmanifest");
}
