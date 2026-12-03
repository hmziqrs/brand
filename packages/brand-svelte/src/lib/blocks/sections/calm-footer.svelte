<script lang="ts">
	import type { Newsletter } from "@hmziq/brand-core/vocabulary";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Wordmark from "$brand/components/wordmark.svelte";
	import DiagonalHatch from "$brand/components/diagonal-hatch.svelte";
	import FooterColumns, { type FooterColumn } from "$brand/components/footer-columns.svelte";
	import FooterFamily from "$brand/components/footer-family.svelte";
	import FooterSocials from "$brand/components/footer-socials.svelte";
	import { footerCredit, footerLink } from "$brand/components/footer-ui.js";

	let {
		site,
		/** After the wordmark in small type: "by Acme". */
		maker,
		/** Where the wordmark links to. */
		href = "/",
		tagline,
		columns,
		/** Where the email box submits: a plain form to `action` (GET unless `method` says post), the address as `email` (or `rename.email`). Left out, the box stays a mock that doesn't submit. */
		newsletter,
		/** The line under the email box. */
		note = "One email when a post goes up, nothing else.",
		/** The feed's address: adds "Or follow the RSS feed." to the note. */
		rss,
		/** Icon links: GitHub, X, LinkedIn, … */
		socials = [],
		/** A text link after the icons: "Edit this page on GitHub". */
		edit,
		/** Default: "© <year> <holder>", the holder from the site config. */
		legal = `© ${new Date().getFullYear()} ${brandSite().copyright.holder}`,
		/** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
		credit = true,
		class: className,
	}: {
		site: string;
		maker?: string;
		href?: string;
		tagline: string;
		columns: FooterColumn[];
		newsletter?: Newsletter;
		note?: string;
		rss?: string;
		socials?: { label: string; href: string }[];
		edit?: { label: string; href: string };
		legal?: string;
		credit?: boolean;
		class?: string;
	} = $props();

	const field = $derived(`${site}-footer-email`);
	const t = brandSite().strings;
	const kitCredit = $derived(credit === false ? false : brandSite().credit);
</script>

<footer data-slot="calm-footer" data-pointer-host class={cn("relative isolate overflow-hidden border-t border-border bg-background text-foreground", className)}>
	<DiagonalHatch class="-z-10 opacity-35" />
	<Container size="wide" class="pt-14 pb-10 sm:pt-16">
		<div class="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
			<div class="flex max-w-md flex-col gap-5">
				<a {href} class="inline-flex items-baseline gap-2 self-start rounded-sm text-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
					<Wordmark name={site} />
					{#if maker}<span class="text-[0.8em] text-foreground/80">{maker}</span>{/if}
				</a>
				<p class="text-[15px] leading-relaxed">{tagline}</p>
				<form
					class="flex gap-2"
					action={newsletter?.action}
					method={newsletter?.method ?? "get"}
					onsubmit={(e) => {
						if (!newsletter) e.preventDefault();
					}}
				>
					<label for={field} class="sr-only">{t.newsletter.label}</label>
					<Input id={field} name={newsletter?.rename?.email ?? "email"} type="email" required={!!newsletter} placeholder={t.newsletter.placeholder} autocomplete="email" />
					<Button type="submit" variant="outline">{t.newsletter.submit}</Button>
				</form>
				<p class="text-[13px] text-muted-foreground">{note}{#if rss}{` ${t.footer.follow} `}<a href={rss} class={cn(footerLink, "text-foreground decoration-foreground/40")}>{t.footer.rss}</a>.{/if}</p>
			</div>
			<FooterColumns {columns} />
		</div>

		<FooterFamily {site} class="mt-14 border-t border-border pt-8" />

		<div class="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-6 text-[13px]">
			<span class="text-muted-foreground">{legal}{#if kitCredit}{" · "}<a data-slot="site-credit" href={kitCredit.href} class={footerCredit}>{kitCredit.label}</a>{/if}</span>
			<div class="flex flex-wrap items-center gap-x-5 gap-y-2">
				{#if socials.length}<FooterSocials links={socials} />{/if}
				{#if edit}<a href={edit.href} class={footerLink}>{edit.label}</a>{/if}
			</div>
		</div>
	</Container>
</footer>
