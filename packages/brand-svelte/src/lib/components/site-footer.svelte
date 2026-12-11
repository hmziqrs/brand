<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { SiteFooterProps } from "@hmziqrs/brand-core/props";
	import type { Newsletter, Social } from "@hmziqrs/brand-core/vocabulary";
	import { focusRing, signatureSize, type as typeRole } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/utils.js";
	import { SIGNATURE_CLASS } from "@hmziqrs/brand-core/logo";
	import { brandSite } from "$brand/site.js";
	import { footerCredit, footerLink } from "./footer-ui.js";
	import NewsletterForm from "./newsletter-form.svelte";
	import Container from "$brand/blocks/site/container.svelte";
	import DiagonalHatch from "./diagonal-hatch.svelte";
	import FooterColumns from "./footer-columns.svelte";
	import FooterFamily from "./footer-family.svelte";
	import FooterSocials from "./footer-socials.svelte";
	import Wordmark from "./wordmark.svelte";

	const config = brandSite();
	const t = config.strings;

	type Props = SiteFooterProps & Omit<HTMLAttributes<HTMLElement>, "children" | "class" | keyof SiteFooterProps> & {
		stage?: Snippet;
		legalAfter?: Snippet;
		class?: string;
	};

	let {
		variant = config.footer.variant,
		wordmark: wordmarkProp,
		site: siteAlias,
		lede: ledeProp,
		tagline: taglineProp,
		columns: columnsProp,
		newsletter: newsletterProp,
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
		legal = config.legal,
		github,
		x,
		size: _size,
		stage,
		legalAfter,
		class: className,
		...rest
	}: Props = $props();

	const wordmark = $derived(wordmarkProp ?? siteAlias ?? config.wordmark);
	const maker = $derived(makerProp === false ? undefined : (makerProp ?? config.maker));
	const lede = $derived(ledeProp ?? taglineProp ?? config.tagline);
	const family = $derived(familyProp ?? more ?? true);
	const columns = $derived(
		columnsProp ??
			config.footer.columns.map((col) => ({
				...col,
				links: col.links.map((l) => ({ ...l, href: config.link(l.href), external: l.external ?? config.isExternal(l.href) })),
			})),
	);
	const fromConfig = $derived(
		config.newsletter ? { ...config.newsletter, action: config.link(config.newsletter.action), page: config.newsletter.page ? config.link(config.newsletter.page) : undefined } : undefined,
	);
	const news = $derived(
		newsletterProp === false ? undefined : newsletterProp === undefined ? fromConfig : newsletterProp === true ? (fromConfig ?? ({ action: config.link("/newsletter"), method: "get", mode: "form" } satisfies Newsletter as Newsletter)) : newsletterProp,
	);
	const form = $derived(news && (news.page ? ({ action: news.page, method: "get", mode: "form" } satisfies Newsletter as Newsletter) : news));
	const legacy: Social[] = $derived([...(github ? [{ platform: "github" as const, href: github }] : []), ...(x ? [{ platform: "x" as const, href: x }] : [])]);
	const socials: readonly Social[] = $derived(
		socialsProp ?? (legacy.length ? legacy : config.socials.map((s) => ({ ...s, href: config.link(s.href) }))),
	);
	const note = $derived(noteProp ?? news?.note);
	const feedRss = $derived(config.feeds.rss ? config.link(config.feeds.rss) : undefined);
	const rssInLinks = $derived(
		Boolean(feedRss && (socials.some((s) => s.platform === "rss") || columns.some((c) => c.links.some((l) => l.href === feedRss)))),
	);
	const rss = $derived(rssProp === false ? undefined : (rssProp ?? news?.rss ?? (rssInLinks ? undefined : feedRss)));
	const kitCredit = $derived(credit === false ? false : config.credit);

	const calm = $derived(variant === "calm");
	const full = $derived(calm || variant === "columns");
	const quiet = cn("text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none rounded-control", focusRing);
</script>

<footer
	data-slot="site-footer"
	data-variant={variant}
	data-pointer-host={stage || calm ? "" : undefined}
	class={cn("border-t border-border text-foreground", (stage || calm) && "relative isolate overflow-hidden", className)}
	{...rest}
>
	{#if stage}<div class="absolute inset-0 -z-10">{@render stage()}</div>{:else if calm}<DiagonalHatch class="-z-10 opacity-35" />{/if}
	<Container size="wide" class={cn("flex flex-col", full ? "gap-12 pt-16 pb-12" : "gap-6 py-12")}>
		{#if full}
			<div class="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
				<div class="flex max-w-md flex-col gap-6">
					<a {href} class={cn("inline-flex items-baseline gap-2 self-start rounded-control text-xl", focusRing)}>
						<Wordmark name={wordmark} />
						{#if calm && maker}<span class="text-[0.8em] text-muted-foreground">{maker}</span>{/if}
					</a>
					{#if lede}<p class={cn(typeRole.body, "text-sm text-muted-foreground")}>{lede}</p>{/if}
					{#if form}<NewsletterForm config={form} variant="inline" uid={`${config.id}-footer-newsletter`} />{/if}
					{#if form && (note || rss)}
						<p class="text-sm text-muted-foreground">
							{note}
							{#if rss}
								{note ? " " : ""}{t.footer.follow}{" "}<a href={rss} class={cn(footerLink, "decoration-foreground/40")}>{t.footer.rss}</a>.
							{/if}
						</p>
					{/if}
				</div>
				{#if columns.length > 0}
					<FooterColumns {columns} />
				{/if}
			</div>
			{#if family}
				<FooterFamily site={siteAlias} class="border-t border-border pt-8" />
			{/if}
			{#if signature}
				<div class="@container overflow-hidden border-t border-border pt-12">
					<Wordmark name={signature} class={SIGNATURE_CLASS} style={{ fontSize: signatureSize(signature) }} />
				</div>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm">
				<span class="text-muted-foreground">{legal}{@render legalAfter?.()}{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}</span>
				<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
					<FooterSocials {socials} />
					{#if edit}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}
				</div>
			</div>
		{/if}
		{#if variant === "simple"}
			<div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
				<a {href} class={cn("self-start rounded-control text-lg", focusRing)}><Wordmark name={wordmark} /></a>
				{#if columns.length > 0}
					<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
						{#each columns.flatMap((c) => c.links).slice(0, 6) as l (l.href)}
							<li><a href={l.href} class={quiet}>{l.label}</a></li>
						{/each}
					</ul>
				{/if}
				<div class="flex items-center gap-3">
					<FooterSocials {socials} />
				</div>
			</div>
			<p class="text-sm text-muted-foreground">
				{legal}{@render legalAfter?.()}{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}
				{#if edit}{" "}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}
			</p>
		{/if}
		{#if variant === "minimal"}
			<div class="flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
				<span class="flex items-center gap-3">
					<a {href} class={cn("rounded-control text-sm text-foreground", focusRing)}><Wordmark name={wordmark} /></a>
					{legal}{@render legalAfter?.()}{#if kitCredit}<span>{"· "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a></span>{/if}
				</span>
				<div class="flex items-center gap-3">
					<FooterSocials {socials} />
					{#if edit}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}
				</div>
			</div>
		{/if}
	</Container>
</footer>
