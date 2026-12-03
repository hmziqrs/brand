import { untrack } from "svelte";

/** True only after `flag()` has stayed true for `ms`. */
export function delayed(flag: () => boolean, ms = 300): { readonly current: boolean } {
	let current = $state(false);
	$effect(() => {
		if (!flag()) {
			current = false;
			return;
		}
		const timer = setTimeout(() => (current = true), ms);
		return () => {
			clearTimeout(timer);
			current = false;
		};
	});
	return {
		get current() {
			return current;
		},
	};
}

/** Updated once `value()` has stopped changing for `ms`. */
export function debounced<T>(value: () => T, ms = 250): { readonly current: T } {
	let current = $state(value()) as T;
	let timer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		const next = value();
		// Reading `current` here would make this effect its own dependency.
		if (untrack(() => current) === next) return;
		clearTimeout(timer);
		timer = setTimeout(() => (current = next), ms);
		return () => clearTimeout(timer);
	});
	return {
		get current() {
			return current;
		},
	};
}

/** Asks before unsaved work is lost on unload and on in-app link clicks. Back and forward are not guarded. */
export function unsavedChanges(dirty: () => boolean): void {
	$effect(() => {
		const warn = (event: BeforeUnloadEvent) => {
			if (!dirty()) return;
			event.preventDefault();
			// Chrome wants preventDefault, older engines the return value.
			event.returnValue = "";
		};
		// Capture phase: runs before any router's click handler, and both the anchor follow and the router honour preventDefault.
		const guard = (event: MouseEvent) => {
			if (
				!dirty() ||
				event.defaultPrevented ||
				event.button !== 0 ||
				event.metaKey ||
				event.ctrlKey ||
				event.shiftKey ||
				event.altKey
			)
				return;
			const anchor =
				event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
			if (!anchor) return;
			const href = anchor.getAttribute("href") ?? "";
			if (href === "" || href.startsWith("#") || anchor.hasAttribute("download")) return;
			if (anchor.rel.split(/\s+/).includes("external")) return;
			if (anchor.target && anchor.target !== "_self") return;
			const url = new URL(href, location.href);
			if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
			if (url.pathname === location.pathname && url.search === location.search) return;
			if (!confirm("Leave with unsaved changes?")) event.preventDefault();
		};
		window.addEventListener("beforeunload", warn);
		document.addEventListener("click", guard, true);
		return () => {
			window.removeEventListener("beforeunload", warn);
			document.removeEventListener("click", guard, true);
		};
	});
}
