import { SIDEBAR_COOKIE_NAME } from '$brand/ui/sidebar/constants.js';

export function load({ cookies }) {
	return { sidebarOpen: cookies.get(SIDEBAR_COOKIE_NAME) !== 'false' };
}
