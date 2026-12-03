// Serves favicon-light.svg from the brand icon pack (see ../icons.js).
import { iconResponse } from "../icon-route.js";

export const prerender = true;

export function GET() {
  return iconResponse("favicon-light.svg");
}
