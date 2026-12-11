import { SIDEBAR_COOKIE_NAME } from "$brand/ui/sidebar/constants.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = ({ cookies }) => {
  return { sidebarOpen: cookies.get(SIDEBAR_COOKIE_NAME) !== "false" };
};
