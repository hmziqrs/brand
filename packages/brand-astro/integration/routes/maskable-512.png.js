// Serves maskable-512.png from the brand icon pack (see ../icons.js).
import { iconResponse } from "../icon-route.js";

export const prerender = true;

export function GET() {
  return iconResponse("maskable-512.png");
}
