<script lang="ts">
	import type { Snippet } from "svelte";
	import { siGithub, siX } from "simple-icons";
	import type { Newsletter } from "@hmziq/brand-core/vocabulary";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import { footerCredit } from "./footer-ui.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import Container from "$brand/blocks/site/container.svelte";
	import BrandIcon from "./brand-icon.svelte";
	import Mark from "./mark.svelte";
	import Wordmark from "./wordmark.svelte";

	type Column = { title: string; links: { label: string; href: string }[] };

	const config = brandSite();
	const t = config.strings;

	let {
		/** The wordmark. Default: the site config's wordmark. */
		site = config.wordmark,
		tagline,
		variant = "columns",
		columns = [],
		/** An email box under the tagline. `true` shows a mock that doesn't submit; a Newsletter makes it a plain form to its `action` (GET unless `method` says post). */
		newsletter = false,
		/** The family row (the site config's `family`); shows nothing when the config has none. */
		more = true,
		/** The giant name the footer ends on. Default: the site config's signature. */
		signature = config.signature,
		github,
		x,
		/** Default: the site config's legal line. */
		legal = config.legal,
		/** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
		credit = true,
		/** The kit Container width for the contents: default for most sites, wide to line up with a wide NavBar and wide page sections. */
		size = "default",
		/** A full-width background behind the contents: WashGlow, … The footer is the [data-pointer-host] it follows. */
		stage,
		class: className,
	}: {
		site?: string;
		tagline?: string;
		variant?: "columns" | "simple" | "minimal";
		columns?: Column[];
		newsletter?: boolean | Newsletter;
		more?: boolean;
		signature?: string | false;
		github?: string;
		x?: string;
		legal?: string;
		credit?: boolean;
		size?: "default" | "wide";
		stage?: Snippet;
		class?: string;
	} = $props();

	/** Every other family site: leaves out the config's id and `site` (an id or a name). */
	const others = $derived(config.family.sites.filter((f) => f.id !== config.id && f.id !== site && f.name !== site));
	const kitCredit = $derived(credit === false ? false : config.credit);
	const form = $derived(typeof newsletter === "object" ? newsletter : undefined);
	const link = "text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50";
</script>

{#snippet creditLine()}
	{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}
{/snippet}

{#snippet social()}
	<div class="flex items-center gap-1">
		{#if github}<a href={github} aria-label={t.nav.github} class={cn(link, "grid size-8 place-items-center rounded-md")}><BrandIcon icon={siGithub} class="size-4" /></a>{/if}
		{#if x}<a href={x} aria-label="X" class={cn(link, "grid size-8 place-items-center rounded-md")}><BrandIcon icon={siX} class="size-3.5" /></a>{/if}
	</div>
{/snippet}

<footer data-slot="site-footer" data-variant={variant} data-pointer-host={stage ? "" : undefined} class={cn("border-t", stage && "relative isolate overflow-hidden", className)}>
	{#if stage}<div class="absolute inset-0 -z-10">{@render stage()}</div>{/if}
	<Container {size} class="flex flex-col gap-8 py-10">
		{#if variant === "columns"}
			<div class="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
				<div class="flex flex-col gap-4">
					<Wordmark name={site} class="text-xl" />
					{#if tagline}<p class="max-w-xs text-sm leading-relaxed text-muted-foreground">{tagline}</p>{/if}
					{#if newsletter}
						<form
							class="flex max-w-sm gap-2"
							action={form?.action}
							method={form?.method ?? "get"}
							onsubmit={(e) => {
								if (!form) e.preventDefault();
							}}
						>
							<label for={`${site}-footer-email`} class="sr-only">{t.newsletter.label}</label>
							<Input id={`${site}-footer-email`} name={form?.rename?.email ?? "email"} type="email" required={!!form} placeholder={t.newsletter.placeholder} autocomplete="email" />
							<Button type="submit" variant="outline">{t.newsletter.submit}</Button>
						</form>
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
			{#if more && others.length}
				<div class="flex flex-col gap-4 border-t pt-8">
					<h2 class="text-sm font-medium">{config.family.title}</h2>
					<ul class="flex flex-wrap gap-x-6 gap-y-3 text-sm">
						{#each others as f (f.id)}<li><a href={f.href} class={cn(link, "inline-flex items-center gap-2")}><Mark symbol={f.symbol} material={f.material} />{f.name}</a></li>{/each}
					</ul>
				</div>
			{/if}
			{#if signature}
				<div class="@container overflow-hidden border-t pt-10">
					<Wordmark name={signature} class="block pb-[0.2em] leading-[0.74] tracking-[-0.05em]" style={{ fontSize: "33cqw" }} />
				</div>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-4 text-[0.8125rem] text-muted-foreground"><span>{legal}{@render creditLine()}</span>{@render social()}</div>
		{:else if variant === "simple"}
			<div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
				<Wordmark name={site} class="text-lg" />
				<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
					{#each columns.flatMap((c) => c.links).slice(0, 6) as l (l.label)}<li><a href={l.href} class={link}>{l.label}</a></li>{/each}
				</ul>
				{@render social()}
			</div>
			<p class="text-[0.8125rem] text-muted-foreground">{legal}{@render creditLine()}</p>
		{:else}
			<div class="flex flex-wrap items-center justify-between gap-4 text-[0.8125rem] text-muted-foreground">
				<span class="flex items-center gap-3"><Wordmark name={site} class="text-sm text-foreground" /><span>{legal}{@render creditLine()}</span></span>
				{@render social()}
			</div>
		{/if}
	</Container>
</footer>
