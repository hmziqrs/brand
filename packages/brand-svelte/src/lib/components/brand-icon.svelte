<script lang="ts">
	import { cn, styleText } from "$brand/utils.js";
	import type { BrandIconProps } from "@hmziq/brand-core/props";

	let {
		icon,
		label,
		class: className,
		style,
		...rest
	}: BrandIconProps & {
		class?: string;
		style?: Record<string, string>;
	} & Record<string, unknown> = $props();

	// brand-check-ignore-next-line scale
	const logoSize = "size-3.5 shrink-0";
</script>

<svg
	data-slot="brand-icon"
	viewBox="0 0 24 24"
	fill="currentColor"
	role={label ? "img" : undefined}
	aria-hidden={label ? undefined : true}
	aria-label={label}
	class={cn(logoSize, className)}
	style={styleText(style)}
	{...rest}
>
	<path d={icon.path} />
</svg>
