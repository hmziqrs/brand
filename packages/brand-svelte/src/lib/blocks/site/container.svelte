<script lang="ts">
	import { cn, styleText } from "$brand/utils.js";
	import type { ContainerProps } from "@hmziq/brand-core/props";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		size = "default",
		width,
		class: className,
		style,
		children,
		...rest
	}: ContainerProps &
		Omit<HTMLAttributes<HTMLDivElement>, keyof ContainerProps | "style"> & {
			class?: string;
			style?: Record<string, string>;
			children?: import("svelte").Snippet;
		} = $props();

	const widths = { narrow: "max-w-[46rem]", default: "max-w-5xl", wide: "max-w-[82rem]" } as const;
</script>

<div class={cn("mx-auto w-full px-6", widths[width ?? size], className)} style={styleText(style)} {...rest}>
	{@render children?.()}
</div>
