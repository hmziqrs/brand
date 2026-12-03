<script lang="ts">
	import Moon from "@lucide/svelte/icons/moon";
	import Sun from "@lucide/svelte/icons/sun";
	import { getTheme, toggleTheme, THEME_CHANGE, type ThemeChangeDetail } from "@hmziq/brand-core/theme";
	import { cn } from "$brand/utils.js";
	import { brandStrings } from "$brand/site.js";

	const t = brandStrings().theme;

	let {
		onchange,
		/** The label in dark mode. Default: the site's strings ("Switch to light"). */
		toLight = t.toLight,
		/** The label in light mode. Default: the site's strings ("Switch to dark"). */
		toDark = t.toDark,
		class: className,
	}: { onchange?: (dark: boolean) => void; toLight?: string; toDark?: string; class?: string } = $props();

	let dark = $state(true);

	// Read what the page shows and follow every later change (another toggle, another tab, the system),
	// without installing the theme runtime until someone presses the button.
	$effect(() => {
		dark = getTheme().resolved === "dark";
		const follow = (event: Event) => (dark = (event as CustomEvent<ThemeChangeDetail>).detail.resolved === "dark");
		document.addEventListener(THEME_CHANGE, follow);
		return () => document.removeEventListener(THEME_CHANGE, follow);
	});

	/** Core's toggle stores the choice and repaints the page at once: color only, nothing moves. */
	function flip() {
		dark = toggleTheme() === "dark";
		onchange?.(dark);
	}
</script>

<button
	type="button"
	data-theme-toggle
	aria-pressed={dark}
	onclick={flip}
	aria-label={dark ? toLight : toDark}
	class={cn("inline-grid size-9 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none [&_svg]:size-4.5", className)}
>
	{#if dark}<Sun class="lucide" />{:else}<Moon class="lucide" />{/if}
</button>
