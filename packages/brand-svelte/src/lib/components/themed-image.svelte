<script lang="ts">
	import type { HTMLImgAttributes } from "svelte/elements";
	import type { ThemedImageProps } from "@hmziqrs/brand-core/props";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";
	import { mapSrcset } from "@hmziqrs/brand-core/paths";

	type Props = ThemedImageProps & Omit<HTMLImgAttributes, keyof ThemedImageProps | "src" | "alt" | "class"> & { class?: string };

	let { image, dark, loading = "lazy", fetchpriority, sizes, srcset, width, height, class: className, ...rest }: Props = $props();

	const ownSet = $derived(srcset ?? (image.srcset ? mapSrcset(image.srcset, brandSite().link) : undefined));
	const urlOf = (src: ThemedImageProps["image"]["src"]) => (typeof src === "string" ? brandSite().link(src) : src.src);
	const loadingFor = (theme: "light" | "dark") => {
		const fallback = brandSite().theme.default;
		return loading === "eager" && fallback !== "system" && fallback !== theme ? "lazy" : loading;
	};
	const sources = $derived(
		dark === undefined
			? [{ src: urlOf(image.src), set: ownSet, cls: cn(image.lineArt && "invert dark:invert-0", className), load: loading }]
			: [
					{ src: urlOf(image.src), set: ownSet, cls: cn(className, "dark:hidden"), load: loadingFor("light") },
					{ src: urlOf(dark), set: srcset, cls: cn(className, "hidden dark:block"), load: loadingFor("dark") },
				],
	);
</script>

{#each sources as { src, set, cls, load }, index (index)}
	<img
		data-slot="themed-image"
		{src}
		alt={image.alt}
		width={width ?? image.width}
		height={height ?? image.height}
		loading={load}
		decoding="async"
		{fetchpriority}
		srcset={set}
		sizes={set ? sizes : undefined}
		class={cls}
		{...rest}
	/>
{/each}
