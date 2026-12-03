// Serves apple-touch-icon.png from the brand icon pack (see ../icons.js).
import { iconResponse } from "../icon-route.js";

export const prerender = true;

export function GET() {
  return iconResponse("apple-touch-icon.png");
}
