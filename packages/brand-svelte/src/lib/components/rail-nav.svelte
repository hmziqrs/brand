<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import Rail from "./rail.svelte";
	import type { RailNavItem, RailNavProps } from "@hmziqrs/brand-core/props";

	let {
		items,
		current,
		numbered = false,
		kind = "location",
		"data-slot": slot = "rail-nav",
		item,
		after,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> &
		RailNavProps & {
			class?: string;
			item?: Snippet<[RailNavItem, number, boolean]>;
			after?: Snippet<[RailNavItem, number]>;
		} = $props();
</script>

<Rail {...rest} {items} {current} {numbered} driver={kind === "page" ? "route" : "static"} data-slot={slot} class={className} {item} {after} />
