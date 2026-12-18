<script module lang="ts">
	import Link from "@lucide/svelte/icons/link";
	import Mail from "@lucide/svelte/icons/mail";
	import Rss from "@lucide/svelte/icons/rss";

	const lines = { mail: Mail, rss: Rss, link: Link } as const;
</script>

<script lang="ts">
	import { socialIcon } from "@hmziqrs/brand-core/social";
	import { cn, styleText } from "$brand/brand-utils.js";
	import type { BrandIconProps } from "@hmziqrs/brand-core/props";

	let {
		icon,
		platform,
		label,
		class: className,
		style,
		"data-slot": slot = "brand-icon",
		...rest
	}: BrandIconProps & {
		class?: string;
		style?: Record<string, string>;
	} & Record<string, unknown> = $props();

	const logoSize = "size-glyph shrink-0";
	const glyph = $derived(platform ? socialIcon(platform) : undefined);
	const Line = $derived(glyph?.kind === "line" ? lines[glyph.icon] : undefined);
</script>

{#if glyph}
	<span
		data-slot={slot}
		data-platform={platform}
		data-kind={glyph.kind}
		role={label && glyph.kind !== "name" ? "img" : undefined}
		aria-label={glyph.kind !== "name" ? label : undefined}
		aria-hidden={label || glyph.kind === "name" ? undefined : "true"}
		class={cn("inline-flex shrink-0 items-center", glyph.kind === "name" && "text-sm font-medium", className)}
		style={styleText(style)}
		{...rest}
	>
		{#if glyph.kind === "logo"}<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class={logoSize}><path d={glyph.path} /></svg>{/if}
		{#if Line}<Line class="lucide size-4" aria-hidden="true" />{/if}
		{#if glyph.kind === "name"}{glyph.text}{/if}
	</span>
{:else if icon}
	<svg
		data-slot={slot}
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
{/if}
