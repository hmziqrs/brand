<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { type } from "@hmziq/brand-core/recipes";
	import { brandSite } from "$brand/site.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Wordmark from "$brand/components/wordmark.svelte";
	import PixelName from "$brand/components/pixel-name.svelte";
	import FooterColumns from "$brand/components/footer-columns.svelte";
	import FooterFamily from "$brand/components/footer-family.svelte";
	import FooterSocials from "$brand/components/footer-socials.svelte";
	import { footerCredit, footerLabel } from "$brand/components/footer-ui.js";
	import { socialLabel } from "@hmziq/brand-core/social";
	import type { GlyphFooterProps } from "@hmziq/brand-core/props";

	let {
		site,
		maker,
		href = brandSite().link("/"),
		tagline,
		columns,
		eyebrow,
		hint = "Run the cursor through the name",
		socials = [],
		legal = brandSite().legal,
		credit,
		class: className,
	}: GlyphFooterProps & { class?: string } = $props();
	const kitCredit = $derived(credit === false ? false : brandSite().credit);
	const socialLinks = $derived(socials.map((s) => ("platform" in s ? { label: s.label ?? socialLabel(s.platform), href: s.href } : s)));
</script>

<footer data-slot="glyph-footer" class={cn("relative border-t border-border bg-background text-foreground", className)}>
	<div data-pointer-host>
		<Container size="wide" class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-12">
			{#if eyebrow}<p class={footerLabel}>{eyebrow}</p>{/if}
			{#if hint}<p class={cn(type.small, "hidden sm:block")}>{hint}</p>{/if}
		</Container>
		<Container size="wide" class="pt-6 pb-4">
			<PixelName text={site} look="glyphs" pitch={14} min={6} cols={90} reach={120} class="aspect-[2.4/1] sm:aspect-[3.6/1]" />
		</Container>
	</div>

	<Container size="wide">
		<div class="grid gap-12 border-t border-border pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
			<div class="flex flex-col gap-6">
				<a {href} class="inline-flex items-baseline gap-2 self-start rounded-control text-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
					<Wordmark name={site} />
					{#if maker}<span class="text-base text-foreground/80">{maker}</span>{/if}
				</a>
				<p class="max-w-[38ch] text-base">{tagline}</p>
			</div>
			<FooterColumns {columns} />
		</div>
		<FooterFamily {site} class="mt-16 border-t border-border pt-8" />
	</Container>

	<Container size="wide" class="pb-12">
		<div class="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-6 text-sm">
			<span class="text-muted-foreground">{legal}{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}</span>
			{#if socialLinks.length}<FooterSocials links={socialLinks} />{/if}
		</div>
	</Container>
</footer>
