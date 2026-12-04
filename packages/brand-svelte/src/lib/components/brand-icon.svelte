<script lang="ts">
	import { cn, styleText } from "$brand/utils.js";

	let {
		/** Path data in a 24×24 box, e.g. from `simple-icons`. */
		icon,
		/** Without a label the SVG is aria-hidden; set it when the icon stands alone. */
		label,
		class: className,
		style,
		...rest
	}: {
		icon: { path: string };
		label?: string;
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
