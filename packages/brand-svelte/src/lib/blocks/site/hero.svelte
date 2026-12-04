<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import Rings from "$brand/components/rings.svelte";
	import Container from "./container.svelte";
	import HeroTitle from "./hero-title.svelte";
	import HeroLede from "./hero-lede.svelte";
	import HeroActions from "./hero-actions.svelte";
	import HeroNotes from "./hero-notes.svelte";
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { HeroProps } from "@hmziq/brand-core/props";

	let {
		title,
		accent,
		lede,
		rings = brandSite().id,
		actions,
		note,
		aside,
		asideSize = "half",
		below,
		class: className,
		...rest
	}: Omit<HeroProps, "title" | "lede"> &
		Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
			class?: string;
			title?: Snippet | string;
			lede?: Snippet | string;
			actions?: Snippet;
			note?: Snippet;
			aside?: Snippet;
			below?: Snippet;
		} = $props();

	const wide = $derived(Boolean(aside) && asideSize === "wide");
	const ringSeed = $derived(!aside && rings ? rings : undefined);
	const hasAside = $derived(Boolean(aside) || Boolean(ringSeed));
	const parts = $derived.by(() => {
		if (typeof title !== "string") return { lead: "", hit: "", tail: "" };
		const at = accent ? title.indexOf(accent) : -1;
		if (!accent || at < 0) return { lead: title, hit: "", tail: "" };
		return { lead: title.slice(0, at), hit: accent, tail: title.slice(at + accent.length) };
	});
</script>

<Container width="wide" data-slot="hero" class={cn("grid items-center gap-10 md:gap-12", hasAside && !wide && "md:grid-cols-2", wide && "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]", className)} {...rest}>
	<div class="flex max-w-xl flex-col gap-6">
		<HeroTitle size={wide ? "compact" : "default"}>{#if typeof title === "string"}{parts.lead}{#if parts.hit}<span class="text-primary">{parts.hit}</span>{/if}{parts.tail}{:else if title}{@render title()}{/if}</HeroTitle>
		{#if lede}{#if typeof lede === "string"}<HeroLede>{lede}</HeroLede>{:else}<HeroLede>{@render lede()}</HeroLede>{/if}{/if}
		{#if actions}<HeroActions>{@render actions()}</HeroActions>{/if}
		{#if note}<HeroNotes>{@render note()}</HeroNotes>{/if}
	</div>
	{#if aside}<div class="min-w-0">{@render aside()}</div>{/if}
	{#if ringSeed}
		<div data-slot="hero-rings" class="hidden min-w-0 md:block">
			<Rings seed={ringSeed} class="w-full" />
		</div>
	{/if}
	{#if below}<div class="mt-2 min-w-0 md:col-span-full">{@render below()}</div>{/if}
</Container>
