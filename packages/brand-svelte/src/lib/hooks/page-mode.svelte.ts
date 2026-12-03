import { createSubscriber } from "svelte/reactivity";

const subscribe = createSubscriber((update) => {
	const observer = new MutationObserver(update);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
	return () => observer.disconnect();
});

/** "dark" or "light", kept current as the page's mode changes. */
export function pageMode(): "dark" | "light" {
	subscribe();
	return typeof document === "undefined" || document.documentElement.classList.contains("dark") ? "dark" : "light";
}
