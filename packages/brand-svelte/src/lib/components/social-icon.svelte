<script lang="ts">
	import type { SocialIconProps } from "@hmziqrs/brand-core/props";
	import type { HTMLAttributes } from "svelte/elements";
	import BrandIcon from "./brand-icon.svelte";

	let {
		platform,
		label,
		class: className,
		"data-slot": slot = "social-icon",
		...rest
	}: SocialIconProps &
		Omit<HTMLAttributes<HTMLSpanElement>, "children" | "class" | "style" | keyof SocialIconProps> & {
			class?: string;
			style?: Record<string, string>;
		} = $props();
</script>

<BrandIcon {...rest} {platform} {label} class={className} data-slot={slot} />
