<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import { footerCredit } from "$brand/components/footer-ui.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Wordmark from "$brand/components/wordmark.svelte";
	import PixelName from "$brand/components/pixel-name.svelte";
	import FooterColumns from "$brand/components/footer-columns.svelte";
	import FooterFamily from "$brand/components/footer-family.svelte";
	import FooterSocials from "$brand/components/footer-socials.svelte";
	import { socialLabel } from "@hmziq/brand-core/social";
	import type { DotFooterProps } from "@hmziq/brand-core/props";

	let {
		site,
		maker,
		href = brandSite().link("/"),
		tagline,
		columns,
		status,
		socials = [],
		legal = brandSite().legal,
		credit,
		class: className,
	}: DotFooterProps & { class?: string } = $props();
	const kitCredit = $derived(credit === false ? false : brandSite().credit);
	const socialLinks = $derived(socials.map((s) => ("platform" in s ? { label: s.label ?? socialLabel(s.platform), href: s.href } : s)));
</script>

<footer data-pointer-host data-slot="dot-footer" class={cn("relative border-t border-border bg-background text-foreground", className)}>
	<Container size="wide" class="pt-16">
		<div class="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
			<div class="flex flex-col gap-5">
				<a {href} class="inline-flex items-baseline gap-2 self-start rounded-sm text-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
					<Wordmark name={site} />
					{#if maker}<span class="text-base text-foreground/80">{maker}</span>{/if}
				</a>
				<p class="max-w-[36ch] text-base leading-snug">{tagline}</p>
				{#if status}
					<span class="inline-flex items-center gap-2 self-start rounded-md border border-border px-3 py-1 text-sm font-medium">
						<i class="size-2 rounded-full bg-green motion-safe:animate-pulse"></i>{status}
					</span>
				{/if}
			</div>
			<FooterColumns {columns} />
		</div>
		<FooterFamily {site} class="mt-14 border-t border-border pt-8" />
	</Container>

	<Container size="wide" class="mt-10">
		<div class="border-t border-border pt-8">
			<PixelName text={site} look="dots" pitch={9} min={5} cols={140} reach={130} class="aspect-[5.4/1]" />
		</div>
	</Container>

	<Container size="wide" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-6 pb-10 font-mono text-xs">
		<span class="text-muted-foreground">{legal}{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}</span>
		{#if socialLinks.length}<FooterSocials links={socialLinks} />{/if}
	</Container>
</footer>
