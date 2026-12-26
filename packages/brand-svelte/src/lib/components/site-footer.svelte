<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { SiteFooterProps } from "@hmziqrs/brand-core/props";
	import type { Social } from "@hmziqrs/brand-core/vocabulary";
	import { focusRing, signatureSize, type as typeRole } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/brand-utils.js";
	import { SIGNATURE_CLASS } from "@hmziqrs/brand-core/logo";
	import { brandSite } from "$brand/site.js";
	import { brandLocale } from "$brand/i18n.js";
	import { localizedPath } from "@hmziqrs/brand-core/i18n/routing";
	import { baseLocale, locales } from "$paraglide/runtime.js";
	import { brandkit_kit_footer_follow_rss } from "$paraglide/messages/brandkit_kit_footer_follow_rss.js";
	import { footerLink, linkSegments } from "./footer-ui.js";
	import Container from "$brand/blocks/site/container.svelte";
	import DiagonalHatch from "./diagonal-hatch.svelte";
	import CopyRow from "./copy-row.svelte";
	import FitWordmark from "./fit-wordmark.svelte";
	import ContourField from "./contour-field.svelte";
	import HeatField from "./heat-field.svelte";
	import Tag from "./tag.svelte";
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
		backdrop = config.footer.backdrop,
		wordmark: wordmarkProp,
		lede: ledeProp,
		columns: columnsProp,
		note: noteProp,
		rss: rssProp,
		maker: makerProp,
		socials: socialsProp,
		family: familyProp,
		credit = true,
		signature = config.signature,
		edit,
		href = config.link("/"),
		legal: legalProp = config.legal,
		size = "wide",
		stage: stageProp,
		intro: introProp,
		legalAfter: legalAfterProp,
		end: endProp,
		labels,
		status = config.footer.status,
		command = config.footer.command,
		aside,
		class: className,
		...rest
	}: Props = $props();

	const variant = $derived(variantProp ?? (backdrop === "none" ? config.footer.variant : "columns"));
	const backdropOn = $derived(backdrop !== "none");
	const contour = $derived(backdrop === "contour");
	const actions = $derived(backdrop === "heat" || contour);
	const wordmark = $derived(wordmarkProp ?? config.wordmark);
	const maker = $derived(makerProp === false ? undefined : (makerProp ?? config.maker));
	const lede = $derived(ledeProp ?? config.tagline);
	const family = $derived(familyProp ?? true);
	const columnList = $derived(
		columnsProp ??
			config.footer.columns.map((col) => ({
				...col,
				links: col.links.map((l) => ({ ...l, href: config.link(l.href), external: l.external ?? config.isExternal(l.href) })),
			})),
	);
	const socials: readonly Social[] = $derived(
		socialsProp ?? (backdropOn ? [] : config.socials.map((s) => ({ ...s, href: config.link(s.href) }))),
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
	const statusTag = $derived(typeof status === "string" ? { label: status, href: undefined } : status);
	const legalText = $derived(typeof legalProp === "string" ? legalProp.trim() !== "" : Boolean(legalProp));

	const calm = $derived(variant === "calm");
	const full = $derived(calm || variant === "columns");
	const resolvedFamily = $derived(
		!full || family === false
			? false
			: typeof family === "object"
				? { site: backdropOn ? wordmark : undefined, ...family }
				: { site: backdropOn ? wordmark : undefined },
	);
	const signed = $derived(full && Boolean(signature) && !backdropOn);
	const quiet = cn("text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none rounded-control", focusRing);
</script>

{#snippet stageContent()}
	{#if stageProp}{@render stageProp()}
	{:else if contour}
		<ContourField />
		<div data-slot="footer-floor"></div>
	{:else}<DiagonalHatch class="-z-10 opacity-35" />{/if}
{/snippet}

{#snippet backdropBody()}
	{#if backdrop === "heat"}
		<div class="relative mt-6">
			<div class="relative h-[clamp(120px,13vw,190px)]">
				<HeatField class="[mask-image:linear-gradient(to_bottom,black_58%,transparent)]" />
			</div>
			<Container {size} class="relative -mt-[clamp(28px,4.6vw,60px)]">
				<FitWordmark name={wordmark} max={88} glint={config.material ?? true} />
			</Container>
		</div>
	{:else if contour}
		<div data-slot="footer-clearing" aria-hidden="true"></div>
		<Container {size} class="relative">
			<FitWordmark name={wordmark} max={88} glint />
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

{#snippet asideLegalAfter()}
	{#if aside}{#if legalText}{" · "}{/if}{aside}{/if}{@render legalAfterProp?.()}
{/snippet}

<FooterShell
	data-slot="site-footer"
	data-variant={variant}
	data-backdrop={backdropOn ? backdrop : undefined}
	data-pointer-host={stageProp || calm || contour ? "" : undefined}
	veil={contour}
	family={resolvedFamily}
	{size}
	{credit}
	legal={legalProp}
	legalAfter={actions && aside ? asideLegalAfter : legalAfterProp}
	stage={stageProp || calm || contour ? stageContent : undefined}
	children={footerChildren}
	class={cn(backdrop === "heat" && "overflow-hidden", className)}
	{...rest}
>
	{#snippet brand()}
		<FooterBrand site={wordmark} maker={calm || backdropOn ? maker : undefined} {href} />
		{#if full && lede}<p class={backdropOn ? "max-w-[36ch] text-base" : cn(typeRole.body, "text-sm text-muted-foreground")}>{lede}</p>{/if}
		{#if full && (note || rss)}
			<p class="text-sm text-muted-foreground">
				{note}
				{#if rss}{note ? " " : ""}{#each followSegments as s, i (i)}{#if s.link}<a href={rss} target="_blank" rel="noopener noreferrer" class={cn(footerLink, "decoration-foreground/40")}>{s.text}</a>{:else}{s.text}{/if}{/each}{/if}
			</p>
		{/if}
		{#if full}{@render introProp?.()}{/if}
		{#if actions && command}<CopyRow value={command} kind="command" size="control" width="wide" copy="icon" class="w-full max-w-sm bg-background" />{/if}
		{#if statusTag}<Tag tone="green" marker href={statusTag.href} target={statusTag.href ? "_blank" : undefined} rel={statusTag.href ? "noopener noreferrer" : undefined} class="self-start">{statusTag.label}</Tag>{/if}
	{/snippet}
	{#snippet columns()}
		{#if variant === "simple" && columnList.length > 0}
			<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
				{#each columnList.flatMap((c) => c.links).slice(0, 6) as l, i (i)}
					<li><a href={l.href} target="_blank" rel="noopener noreferrer" class={quiet}>{l.label}</a></li>
				{/each}
			</ul>
		{:else if full && columnList.length > 0}
			<FooterColumns columns={columnList} />
		{/if}
	{/snippet}
	{#snippet end()}
		<FooterSocials {socials} />
		{#if edit}<a href={edit.href} target="_blank" rel="noopener noreferrer" class={footerLink}>{edit.label}</a>{/if}
		{@render endProp?.()}
	{/snippet}
</FooterShell>
