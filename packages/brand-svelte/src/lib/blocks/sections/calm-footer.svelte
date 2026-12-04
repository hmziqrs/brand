<script lang="ts">
	import type { CalmFooterProps } from "@hmziq/brand-core/props";
	import type { Newsletter } from "@hmziq/brand-core/vocabulary";
	import { socialLabel } from "@hmziq/brand-core/social";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Wordmark from "$brand/components/wordmark.svelte";
	import DiagonalHatch from "$brand/components/diagonal-hatch.svelte";
	import FooterColumns from "$brand/components/footer-columns.svelte";
	import FooterFamily from "$brand/components/footer-family.svelte";
	import FooterSocials from "$brand/components/footer-socials.svelte";
	import { footerCredit, footerLink } from "$brand/components/footer-ui.js";

	const config = brandSite();

	let {
		site: siteAlias,
		wordmark: wordmarkProp,
		maker: makerProp,
		href = config.link("/"),
		tagline: taglineProp,
		lede: ledeProp,
		columns: columnsProp,
		newsletter: newsletterProp,
		note: noteProp,
		rss: rssProp,
		socials: socialsProp,
		family: familyProp,
		more,
		edit,
		legal = config.legal,
		credit = true,
		signature = config.signature,
		github,
		x,
		size: _size,
		class: className,
	}: CalmFooterProps & { class?: string } = $props();

	const t = config.strings;
	const wordmark = $derived(wordmarkProp ?? siteAlias ?? config.wordmark);
	const maker = $derived(makerProp === false ? undefined : (makerProp ?? config.maker));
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
	const resolved = $derived(
		newsletterProp === false ? undefined : newsletterProp === undefined || newsletterProp === true ? (fromConfig ?? ({ action: config.link("/newsletter"), method: "get", mode: "form" } satisfies Newsletter as Newsletter)) : newsletterProp,
	);
	const form = $derived(resolved && (resolved.page ? ({ action: resolved.page, method: "get", mode: "form" } satisfies Newsletter as Newsletter) : resolved));
	const note = $derived(noteProp ?? resolved?.note);
	const rss = $derived(rssProp === false ? undefined : (rssProp ?? resolved?.rss ?? (config.feeds.rss ? config.link(config.feeds.rss) : undefined)));
	const legacy = $derived([...(github ? [{ label: "GitHub", href: github }] : []), ...(x ? [{ label: "X", href: x }] : [])]);
	const socials = $derived(
		socialsProp
			? socialsProp.map((s) => ("platform" in s ? { label: s.label ?? socialLabel(s.platform), href: s.href } : s))
			: legacy.length
				? legacy
				: config.socials.map((s) => ({ label: s.label ?? socialLabel(s.platform), href: config.link(s.href) })),
	);

	const field = $derived(`${wordmark}-footer-email`);
	const kitCredit = $derived(credit === false ? false : config.credit);
</script>

<footer data-slot="calm-footer" data-pointer-host class={cn("relative isolate overflow-hidden border-t border-border bg-background text-foreground", className)}>
	<DiagonalHatch class="-z-10 opacity-35" />
	<Container size="wide" class="pt-14 pb-10 sm:pt-16">
		<div class="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
			<div class="flex max-w-md flex-col gap-5">
				<a {href} class="inline-flex items-baseline gap-2 self-start rounded-sm text-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
					<Wordmark name={wordmark} />
					{#if maker}<span class="text-[0.8em] text-foreground/80">{maker}</span>{/if}
				</a>
				{#if lede}<p class="text-sm leading-relaxed">{lede}</p>{/if}
				<form
					class="flex gap-2"
					action={form?.action}
					method={form?.method ?? "get"}
					onsubmit={(e) => {
						if (!form) e.preventDefault();
					}}
				>
					<label for={field} class="sr-only">{t.newsletter.label}</label>
					<Input id={field} name={form?.rename?.email ?? "email"} type="email" required={!!form} placeholder={t.newsletter.placeholder} autocomplete="email" />
					<Button type="submit" variant="outline">{t.newsletter.submit}</Button>
				</form>
				{#if note || rss}<p class="text-sm text-muted-foreground">{note}{#if rss}{` ${t.footer.follow} `}<a href={rss} class={cn(footerLink, "text-foreground decoration-foreground/40")}>{t.footer.rss}</a>.{/if}</p>{/if}
			</div>
			<FooterColumns {columns} />
		</div>

		{#if family}<FooterFamily site={siteAlias} class="mt-14 border-t border-border pt-8" />{/if}

		{#if signature}
			<div class="@container mt-12 overflow-hidden border-t border-border pt-10">
				<Wordmark name={signature} class="block pb-[0.2em] leading-[0.74] tracking-[-0.05em]" style={{ fontSize: "33cqw" }} />
			</div>
		{/if}

		<div class="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-6 text-sm">
			<span class="text-muted-foreground">{legal}{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}</span>
			<div class="flex flex-wrap items-center gap-x-5 gap-y-2">
				{#if socials.length}<FooterSocials links={socials} />{/if}
				{#if edit}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}
			</div>
		</div>
	</Container>
</footer>
