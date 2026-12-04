<script lang="ts">
	import type { Snippet } from "svelte";
	import { siGithub, siX } from "simple-icons";
	import type { SiteFooterProps } from "@hmziq/brand-core/props";
	import type { Newsletter } from "@hmziq/brand-core/vocabulary";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import { footerCredit, footerLink } from "./footer-ui.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import Container from "$brand/blocks/site/container.svelte";
	import BrandIcon from "./brand-icon.svelte";
	import FooterFamily from "./footer-family.svelte";
	import Wordmark from "./wordmark.svelte";

	const config = brandSite();
	const t = config.strings;

	let {
		variant = "columns",
		wordmark: wordmarkProp,
		site: siteAlias,
		lede: ledeProp,
		tagline: taglineProp,
		columns: columnsProp,
		newsletter: newsletterProp,
		note: noteProp,
		rss: rssProp,
		maker: _maker,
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
		class: className,
	}: SiteFooterProps & { variant?: "columns" | "simple" | "minimal"; stage?: Snippet; class?: string } = $props();

	const wordmark = $derived(wordmarkProp ?? siteAlias ?? config.wordmark);
	const lede = $derived(ledeProp ?? taglineProp ?? config.tagline);
	const family = $derived(familyProp ?? more ?? true);
	const columns = $derived(
		columnsProp ??
			config.footer.columns.map((col) => ({
				...col,
				links: col.links.map((l) => ({ ...l, href: config.link(l.href) })),
			})),
	);
	const fromConfig = $derived(
		config.newsletter ? { ...config.newsletter, action: config.link(config.newsletter.action), page: config.newsletter.page ? config.link(config.newsletter.page) : undefined } : undefined,
	);
	const news = $derived(
		newsletterProp === false ? undefined : newsletterProp === undefined ? fromConfig : newsletterProp === true ? (fromConfig ?? ({ action: config.link("/newsletter"), method: "get", mode: "form" } satisfies Newsletter as Newsletter)) : newsletterProp,
	);
	const form = $derived(news && (news.page ? ({ action: news.page, method: "get", mode: "form" } satisfies Newsletter as Newsletter) : news));
	const note = $derived(noteProp ?? news?.note);
	const rss = $derived(rssProp === false ? undefined : (rssProp ?? news?.rss ?? (config.feeds.rss ? config.link(config.feeds.rss) : undefined)));
	const kitCredit = $derived(credit === false ? false : config.credit);
	const link = "text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50";
</script>

{#snippet creditLine()}
	{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}
{/snippet}

{#snippet social()}
	<div class="flex items-center gap-1">
		{#if github}<a href={github} aria-label={t.nav.github} class={cn(link, "grid size-8 place-items-center rounded-md")}><BrandIcon icon={siGithub} class="size-4" /></a>{/if}
		{#if x}<a href={x} aria-label="X" class={cn(link, "grid size-8 place-items-center rounded-md")}><BrandIcon icon={siX} class="size-4" /></a>{/if}
	</div>
{/snippet}

<footer data-slot="site-footer" data-variant={variant} data-pointer-host={stage ? "" : undefined} class={cn("border-t", stage && "relative isolate overflow-hidden", className)}>
	{#if stage}<div class="absolute inset-0 -z-10">{@render stage()}</div>{/if}
	<Container size="wide" class="flex flex-col gap-8 py-10">
		{#if variant === "columns"}
			<div class="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
				<div class="flex flex-col gap-4">
					<a {href} class="self-start rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><Wordmark name={wordmark} class="text-xl" /></a>
					{#if lede}<p class="max-w-xs text-sm leading-relaxed text-muted-foreground">{lede}</p>{/if}
					{#if form}
						<form class="flex max-w-sm gap-2" action={form.action} method={form.method ?? "get"}>
							<label for={`${wordmark}-footer-email`} class="sr-only">{t.newsletter.label}</label>
							<Input id={`${wordmark}-footer-email`} name={form.rename?.email ?? "email"} type="email" required placeholder={t.newsletter.placeholder} autocomplete="email" />
							<Button type="submit" variant="outline">{t.newsletter.submit}</Button>
						</form>
					{/if}
					{#if form && (note || rss)}
						<p class="text-sm text-muted-foreground">{note}{#if rss}{` ${t.footer.follow} `}<a href={rss} class={cn(footerLink, "decoration-foreground/40")}>{t.footer.rss}</a>.{/if}</p>
					{/if}
				</div>
				{#if columns.length}
					<div class="grid grid-cols-2 gap-8 sm:grid-cols-3">
						{#each columns as col (col.title)}
							<div class="flex flex-col gap-3">
								<h2 class="text-sm font-medium">{col.title}</h2>
								<ul class="flex flex-col gap-2 text-sm">{#each col.links as l (l.label)}<li><a href={l.href} class={link}>{l.label}</a></li>{/each}</ul>
							</div>
						{/each}
					</div>
				{/if}
			</div>
			{#if family}
				<FooterFamily site={siteAlias} class="border-t pt-8" />
			{/if}
			{#if signature}
				<div class="@container overflow-hidden border-t pt-10">
					<Wordmark name={signature} class="block pb-[0.2em] leading-[0.74] tracking-[-0.05em]" style={{ fontSize: "33cqw" }} />
				</div>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
				<span>{legal}{@render creditLine()}</span>
				<span class="flex items-center gap-4">{@render social()}{#if edit}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}</span>
			</div>
		{:else if variant === "simple"}
			<div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
				<a {href} class="self-start rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><Wordmark name={wordmark} class="text-lg" /></a>
				<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
					{#each columns.flatMap((c) => c.links).slice(0, 6) as l (l.label)}<li><a href={l.href} class={link}>{l.label}</a></li>{/each}
				</ul>
				{@render social()}
			</div>
			<p class="text-sm text-muted-foreground">{legal}{@render creditLine()}{#if edit}{" "}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}</p>
		{:else}
			<div class="flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
				<span class="flex items-center gap-3"><a {href} class="rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><Wordmark name={wordmark} class="text-sm text-foreground" /></a><span>{legal}{@render creditLine()}</span></span>
				<span class="flex items-center gap-4">{@render social()}{#if edit}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}</span>
			</div>
		{/if}
	</Container>
</footer>
