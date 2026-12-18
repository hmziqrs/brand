<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import type { SiteFooterProps } from "@hmziqrs/brand-core/props";
	import type { Social } from "@hmziqrs/brand-core/vocabulary";
	import { platformOf } from "@hmziqrs/brand-core/social";
	import { focusRing, signatureSize, type as typeRole } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/brand-utils.js";
	import { SIGNATURE_CLASS } from "@hmziqrs/brand-core/logo";
	import { brandSite } from "$brand/site.js";
	import { brandLocale } from "$brand/i18n.js";
	import { Button } from "$brand/ui/button/index.js";
	import { localizedPath } from "@hmziqrs/brand-core/i18n/routing";
	import { baseLocale, locales } from "$paraglide/runtime.js";
	import { brandkit_kit_footer_follow_rss } from "$paraglide/messages/brandkit_kit_footer_follow_rss.js";
	import { brandkit_kit_glyph_footer_hint } from "$paraglide/messages/brandkit_kit_glyph_footer_hint.js";
	import { footerLink, linkSegments } from "./footer-ui.js";
	import Container from "$brand/blocks/site/container.svelte";
	import DiagonalHatch from "./diagonal-hatch.svelte";
	import CopyRow from "./copy-row.svelte";
	import DitherName from "./dither-name.svelte";
	import DotName from "./dot-name.svelte";
	import FitWordmark from "./fit-wordmark.svelte";
	import HeatField from "./heat-field.svelte";
	import PixelName from "./pixel-name.svelte";
	import ShaderMaterial from "./shader-material.svelte";
	import Tag from "./tag.svelte";
	import VoxelField from "./voxel-field.svelte";
	import FooterShell from "./footer-shell.svelte";
	import FooterBrand from "./footer-brand.svelte";
	import FooterColumns from "./footer-columns.svelte";
	import FooterSocials from "./footer-socials.svelte";
	import Wordmark from "./wordmark.svelte";

	const config = brandSite();

	type Props = Omit<SiteFooterProps, "legal"> &
		Omit<HTMLAttributes<HTMLElement>, "children" | "class" | keyof SiteFooterProps> & {
			stage?: Snippet;
			intro?: Snippet;
			legal?: string | Snippet;
			legalAfter?: Snippet;
			end?: Snippet;
			class?: string;
		};

	let {
		variant: variantProp,
		backdrop = "none",
		wordmark: wordmarkProp,
		site: siteAlias,
		lede: ledeProp,
		tagline: taglineProp,
		columns: columnsProp,
		note: noteProp,
		rss: rssProp,
		maker: makerProp,
		socials: socialsProp,
		family: familyProp,
		more,
		credit = true,
		signature = config.signature,
		edit,
		href = config.link("/"),
		legal: legalProp = config.legal,
		github,
		x,
		size = "wide",
		stage: stageProp,
		intro: introProp,
		legalAfter: legalAfterProp,
		end: endProp,
		labels,
		hint: hintProp,
		status,
		command,
		contact,
		cta,
		aside,
		preset = "folded-foil",
		class: className,
		...rest
	}: Props = $props();

	const variant = $derived(variantProp ?? (backdrop === "none" ? config.footer.variant : "columns"));
	const backdropOn = $derived(backdrop !== "none");
	const wordmark = $derived(wordmarkProp ?? siteAlias ?? config.wordmark);
	const maker = $derived(makerProp === false ? undefined : (makerProp ?? config.maker));
	const lede = $derived(ledeProp ?? taglineProp ?? config.tagline);
	const family = $derived(familyProp ?? more ?? true);
	const columnList = $derived(
		columnsProp ??
			config.footer.columns.map((col) => ({
				...col,
				links: col.links.map((l) => ({ ...l, href: config.link(l.href), external: l.external ?? config.isExternal(l.href) })),
			})),
	);
	const asSocial = (s: Social | { label: string; href: string }): Social =>
		"platform" in s ? s : { platform: platformOf(s.label) ?? platformOf(s.href) ?? "link", href: s.href, label: s.label };
	const legacy: Social[] = $derived([...(github ? [{ platform: "github" as const, href: github }] : []), ...(x ? [{ platform: "x" as const, href: x }] : [])]);
	const socials: readonly Social[] = $derived(
		socialsProp?.map(asSocial) ?? (legacy.length ? legacy : backdropOn ? [] : config.socials.map((s) => ({ ...s, href: config.link(s.href) }))),
	);
	const note = $derived(noteProp);
	const footerLocale = brandLocale();
	const feedRss = $derived(
		config.feeds.rss ? config.link(localizedPath(config.feeds.rss, footerLocale, { locales, baseLocale })) : undefined,
	);
	const rssInLinks = $derived(
		Boolean(feedRss && (socials.some((s) => s.platform === "rss") || columnList.some((c) => c.links.some((l) => l.href === feedRss)))),
	);
	const rss = $derived(rssProp === false ? undefined : (rssProp ?? (rssInLinks ? undefined : feedRss)));
	const followSegments = $derived(
		labels?.followRss ? [{ text: labels.followRss, link: true }] : linkSegments(brandkit_kit_footer_follow_rss.parts()),
	);
	const hint = $derived(hintProp ?? labels?.hint ?? brandkit_kit_glyph_footer_hint());
	const statusTag = $derived(typeof status === "string" ? { label: status, href: undefined } : status);
	const legalText = $derived(typeof legalProp === "string" ? legalProp.trim() !== "" : Boolean(legalProp));

	const calm = $derived(variant === "calm");
	const full = $derived(calm || variant === "columns");
	const signed = $derived(full && Boolean(signature) && !backdropOn);
	const quiet = cn("text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none rounded-control", focusRing);
</script>

{#snippet stageContent()}
	{#if stageProp}{@render stageProp()}
	{:else if backdrop === "material"}
		<div class="absolute -inset-10 [filter:blur(10px)_brightness(0.7)_saturate(1.2)]">
			<ShaderMaterial {preset} rendering="image" controls={false} sizes="100vw" opacity={0.85} class="absolute inset-0 h-full w-full" />
		</div>
		<div class="absolute inset-0 bg-[linear-gradient(to_bottom,var(--background)_0%,color-mix(in_oklab,var(--background)_76%,transparent)_34%,color-mix(in_oklab,var(--background)_38%,transparent)_72%,color-mix(in_oklab,var(--background)_22%,transparent))]"></div>
	{:else}<DiagonalHatch class="-z-10 opacity-35" />{/if}
{/snippet}

{#snippet ctaButtons()}
	{#if cta}
		<Button href={cta.primary.href} size="lg">{cta.primary.label}<ArrowRight class="lucide" data-icon="inline-end" /></Button>
		{#if cta.secondary}<Button href={cta.secondary.href} size="lg" variant="outline">{cta.secondary.label}</Button>{/if}
	{/if}
{/snippet}

{#snippet backdropTop()}
	{#if backdrop === "glyph"}
		<div data-pointer-host>
			<Container {size} class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-12">
				{#if hint}<p class={cn(typeRole.small, "hidden sm:block")}>{hint}</p>{/if}
			</Container>
			<Container {size} class="pt-6 pb-4">
				<PixelName text={wordmark} look="glyphs" pitch={14} min={6} cols={90} reach={120} class="aspect-[2.4/1] sm:aspect-[3.6/1]" />
			</Container>
		</div>
	{:else if backdrop === "voxel"}
		<div data-pointer-host class="relative isolate overflow-hidden border-b border-border">
			<VoxelField size={22} reach={150} lift={72} quiet class="-z-20" />
			<div aria-hidden="true" class="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--background)_90%,transparent),color-mix(in_oklab,var(--background)_55%,transparent))] lg:bg-[linear-gradient(to_right,var(--background)_0%,color-mix(in_oklab,var(--background)_90%,transparent)_36%,transparent_68%)] rtl:lg:bg-[linear-gradient(to_left,var(--background)_0%,color-mix(in_oklab,var(--background)_90%,transparent)_36%,transparent_68%)]"></div>
			<Container {size} class="flex min-h-[clamp(320px,30vw,420px)] flex-col justify-center gap-6 py-16">
				{#if cta}<h2 class="max-w-[14ch] text-title font-medium text-balance">{cta.title}</h2>{/if}
				{#if command}<CopyRow value={command} kind="command" size="control" width="wide" copy="icon" class="w-full max-w-xl bg-background" />{/if}
				{#if cta}<div class="flex flex-wrap gap-3">{@render ctaButtons()}</div>{/if}
			</Container>
		</div>
	{:else if backdrop === "material" && cta}
		<Container {size} class="pt-16 sm:pt-24">
			<div class="flex flex-wrap items-end justify-between gap-x-12 gap-y-6 border-b border-border pb-12">
				<h2 class="max-w-[16ch] text-title font-medium text-balance">{cta.title}</h2>
				<div class="flex flex-wrap gap-3">{@render ctaButtons()}</div>
			</div>
		</Container>
	{/if}
{/snippet}

{#snippet backdropBody()}
	{#if backdrop === "dot"}
		<Container {size} class="mt-12">
			<div class="border-t border-border pt-8">
				<PixelName text={wordmark} look="dots" pitch={9} min={5} cols={140} reach={130} class="aspect-[5.4/1]" />
			</div>
		</Container>
	{:else if backdrop === "hatch"}
		<div data-pointer-host class="relative isolate mt-16 overflow-hidden border-t border-border">
			<DiagonalHatch variant="frame" class="-z-10 opacity-60" />
			<Container {size} class="py-12 sm:py-16">
				<DotName word={wordmark} class="mx-auto w-[min(100%,820px)]" />
			</Container>
		</div>
	{:else if backdrop === "heat"}
		<div class="relative mt-6">
			<div class="relative h-[clamp(150px,21vw,300px)]">
				<HeatField class="[mask-image:linear-gradient(to_bottom,black_58%,transparent)]" />
			</div>
			<Container {size} class="relative -mt-[clamp(52px,9.6vw,136px)]">
				<FitWordmark name={wordmark} max={250} />
			</Container>
		</div>
	{:else if backdrop === "material"}
		<Container {size} class="mt-16">
			<DitherName name={wordmark} block={6} animate />
		</Container>
	{/if}
{/snippet}

{#snippet footerChildren()}
	{@render backdropBody()}
	{#if signed && typeof signature === "string"}
		<Container {size} class="mt-12">
			<div class="@container overflow-hidden border-t border-border pt-12">
				<Wordmark name={signature} class={SIGNATURE_CLASS} style={{ fontSize: signatureSize(signature) }} />
			</div>
		</Container>
	{/if}
{/snippet}

{#snippet heatLegalAfter()}
	{#if aside}{#if legalText}{" · "}{/if}{aside}{/if}{@render legalAfterProp?.()}
{/snippet}

<FooterShell
	data-slot="site-footer"
	data-variant={variant}
	data-backdrop={backdropOn ? backdrop : undefined}
	data-pointer-host={stageProp || calm || backdrop === "dot" ? "" : undefined}
	family={full && family ? { site: siteAlias ?? (backdropOn ? wordmark : undefined) } : false}
	{size}
	{credit}
	legal={legalProp}
	legalAfter={backdrop === "heat" && aside ? heatLegalAfter : legalAfterProp}
	stage={stageProp || calm || backdrop === "material" ? stageContent : undefined}
	top={backdropOn ? backdropTop : undefined}
	children={footerChildren}
	class={cn(backdrop === "heat" && "overflow-hidden", backdrop === "material" && "dark", className)}
	{...rest}
>
	{#snippet brand()}
		<FooterBrand site={wordmark} maker={calm || backdropOn ? maker : undefined} {href} />
		{#if full && lede}<p class={backdropOn ? "max-w-[36ch] text-base" : cn(typeRole.body, "text-sm text-muted-foreground")}>{lede}</p>{/if}
		{#if full && (note || rss)}
			<p class="text-sm text-muted-foreground">
				{note}
				{#if rss}{note ? " " : ""}{#each followSegments as s, i (i)}{#if s.link}<a href={rss} class={cn(footerLink, "decoration-foreground/40")}>{s.text}</a>{:else}{s.text}{/if}{/each}{/if}
			</p>
		{/if}
		{#if full}{@render introProp?.()}{/if}
		{#if backdrop === "heat" && command}<CopyRow value={command} kind="command" size="control" width="wide" copy="icon" class="w-full max-w-sm bg-background" />{/if}
		{#if backdrop === "hatch" && contact}<Button href={contact.href} variant="outline" class="self-start">{contact.label}</Button>{/if}
		{#if statusTag}<Tag tone="green" marker href={statusTag.href} class="self-start">{statusTag.label}</Tag>{/if}
	{/snippet}
	{#snippet columns()}
		{#if variant === "simple" && columnList.length > 0}
			<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
				{#each columnList.flatMap((c) => c.links).slice(0, 6) as l, i (i)}
					<li><a href={l.href} class={quiet}>{l.label}</a></li>
				{/each}
			</ul>
		{:else if full && columnList.length > 0}
			<FooterColumns
				columns={columnList}
				class={backdrop === "material" ? "sm:grid-cols-4" : undefined}
				linkClass={backdrop === "material" ? "[text-shadow:0_1px_12px_var(--background)]" : undefined}
			/>
		{/if}
	{/snippet}
	{#snippet end()}
		{#if backdrop === "material" && aside}<span>{aside}</span>{/if}
		<FooterSocials {socials} />
		{#if edit}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}
		{@render endProp?.()}
	{/snippet}
</FooterShell>
