<script lang="ts">
	import Moon from "@lucide/svelte/icons/moon";
	import Sun from "@lucide/svelte/icons/sun";
	import { getTheme, toggleTheme, THEME_CHANGE, type ThemeChangeDetail } from "@hmziqrs/brand-core/theme";
	import type { HTMLButtonAttributes } from "svelte/elements";
	import type { ThemeToggleProps } from "@hmziqrs/brand-core/props";
	import { cn } from "$brand/utils.js";
	import { brandSite, brandStrings } from "$brand/site.js";

	const t = brandStrings().theme;

	type Props = ThemeToggleProps &
		Omit<HTMLButtonAttributes, keyof ThemeToggleProps | "children" | "class" | "type" | "onchange"> & {
			onchange?: (dark: boolean) => void;
			toLight?: string;
			toDark?: string;
			class?: string;
		};

	let { onchange, label = t.toggle, toLight, toDark, class: className, ...rest }: Props = $props();

	let dark = $state(brandSite().theme.default !== "light");

	const name = $derived(toLight === undefined && toDark === undefined ? label : dark ? (toLight ?? t.toLight) : (toDark ?? t.toDark));

	$effect(() => {
		dark = getTheme().resolved === "dark";
		const follow = (event: Event) => (dark = (event as CustomEvent<ThemeChangeDetail>).detail.resolved === "dark");
		document.addEventListener(THEME_CHANGE, follow);
		return () => document.removeEventListener(THEME_CHANGE, follow);
	});

	function flip() {
		dark = toggleTheme() === "dark";
		onchange?.(dark);
	}
</script>

<button
	type="button"
	data-slot="theme-toggle"
	data-theme-toggle
	aria-pressed={dark}
	onclick={flip}
	aria-label={name}
	class={cn("inline-grid size-9 place-items-center rounded-control text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none [&_svg]:size-5", className)}
	{...rest}
>
	<Sun class="lucide hidden dark:block" aria-hidden="true" />
	<Moon class="lucide block dark:hidden" aria-hidden="true" />
</button>
