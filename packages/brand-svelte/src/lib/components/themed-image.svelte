<script lang="ts">
	import type { HTMLImgAttributes } from "svelte/elements";
	import type { ThemedImageProps } from "@hmziqrs/brand-core/props";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";

	type Props = ThemedImageProps & Omit<HTMLImgAttributes, keyof ThemedImageProps | "src" | "alt" | "class"> & { class?: string };

	let { image, dark, loading = "lazy", fetchpriority, sizes, width, height, class: className, ...rest }: Props = $props();

	const urlOf = (src: ThemedImageProps["image"]["src"]) => (typeof src === "string" ? brandSite().link(src) : src.src);
	const sources = $derived(
		dark === undefined
			? [{ src: urlOf(image.src), cls: cn(image.lineArt && "invert dark:invert-0", className) }]
			: [
					{ src: urlOf(image.src), cls: cn(className, "dark:hidden") },
					{ src: urlOf(dark), cls: cn(className, "hidden dark:block") },
				],
	);
</script>

{#each sources as { src, cls }, index (index)}
	<img
		data-slot="themed-image"
		{src}
		alt={image.alt}
		width={width ?? image.width}
		height={height ?? image.height}
		{loading}
		decoding="async"
		{fetchpriority}
		{sizes}
		class={cls}
		{...rest}
	/>
{/each}
