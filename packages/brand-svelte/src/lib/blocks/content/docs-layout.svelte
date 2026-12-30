<script lang="ts">
	import type { ComponentProps, Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { mount, unmount } from "svelte";
	import Pencil from "@lucide/svelte/icons/pencil";
	import { formatDate, isoDate } from "@hmziqrs/brand-core/format";
	import { applyTrailingSlash } from "@hmziqrs/brand-core/paths";
	import { docsForLocale, docsHref, docsNeighboursV2, docsSearchItems, docsTrail } from "@hmziqrs/brand-core/docs-reference";
	import type { DocsLayoutProps } from "@hmziqrs/brand-core/props";
	import type { TocItem } from "@hmziqrs/brand-core/vocabulary";
	import { brandkit_kit_docs_copy_heading_link } from "$paraglide/messages/brandkit_kit_docs_copy_heading_link.js";
	import { brandkit_kit_docs_edit } from "$paraglide/messages/brandkit_kit_docs_edit.js";
	import { brandkit_kit_docs_github } from "$paraglide/messages/brandkit_kit_docs_github.js";
	import { brandkit_kit_docs_menu } from "$paraglide/messages/brandkit_kit_docs_menu.js";
	import { brandkit_kit_docs_reviewed } from "$paraglide/messages/brandkit_kit_docs_reviewed.js";
	import { brandkit_kit_docs_updated } from "$paraglide/messages/brandkit_kit_docs_updated.js";
	import { brandkit_kit_post_contents } from "$paraglide/messages/brandkit_kit_post_contents.js";
	import { brandLocale } from "$brand/i18n.js";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";
	import CopyButton from "$brand/components/copy-button.svelte";
	import LocalizedHead from "$brand/components/localized-head.svelte";
	import NavBar from "$brand/components/nav-bar.svelte";
	import SiteFooter from "$brand/components/site-footer.svelte";
	import Tag from "$brand/components/tag.svelte";
	import Container from "$brand/blocks/site/container.svelte";
	import PostContents from "./post-contents.svelte";
	import ReadingShell from "./reading-shell.svelte";
	import DocsHeader from "./docs-header.svelte";
	import DocsPager from "./docs-pager.svelte";
	import DocsSearch from "./docs-search.svelte";
	import DocsSidebar from "./docs-sidebar.svelte";
	import DocsTitle from "./docs-title.svelte";
	import SiteLayout from "../site/site-layout.svelte";
	import Prose from "../site/prose.svelte";

	const config = brandSite();

	let {
		site,
		page,
		locale,
		toc,
		trail,
		prev,
		next,
		homeHref,
		versions,
		searchIndexUrl,
		chrome = true,
		path,
		meta,
		nav = {},
		labels,
		header,
		related,
		afterBody,
		footer = {},
		legal,
		after,
		head,
		search,
		product,
		"nav-end": navEnd,
		children,
		class: className,
		...rest
	}: Omit<DocsLayoutProps, "trail" | "prev" | "next" | "nav" | "footer"> & {
		nav?: Partial<ComponentProps<typeof NavBar>> | false;
		trail?: DocsLayoutProps["trail"];
		prev?: DocsLayoutProps["prev"];
		next?: DocsLayoutProps["next"];
		header?: Snippet;
		related?: Snippet;
		afterBody?: Snippet;
		footer?: Snippet | DocsLayoutProps["footer"];
		legal?: Snippet;
		after?: Snippet;
		head?: Snippet;
		search?: Snippet;
		product?: Snippet;
		"nav-end"?: Snippet;
		children?: Snippet;
		class?: string;
	} & Omit<HTMLAttributes<HTMLElement>, "class"> = $props();

	const resolvedLocale = $derived(locale ?? page.locale ?? brandLocale());
	const localized = $derived(docsForLocale({ ...site, trailingSlash: site.trailingSlash ?? config.trailingSlash }, resolvedLocale));
	const slashed = <T extends { href?: string }>(link: T): T => (link.href ? { ...link, href: applyTrailingSlash(link.href, localized.trailingSlash) } : link);
	const hrefForSlug = (slug: string) => docsHref(localized, resolvedLocale, slug);
	const home = $derived(homeHref ?? site.homeHref ?? hrefForSlug(""));
	const versionsResolved = $derived(versions ?? site.versions);
	const trailResolved = $derived((trail ?? docsTrail(localized, page)).map(slashed));
	const neighbours = $derived.by(() => {
		if (prev || next) return { prev: prev && slashed(prev), next: next && slashed(next) };
		const found = docsNeighboursV2(localized, page);
		return { prev: found.prev, next: found.next };
	});
	const tocResolved = $derived([...(toc ?? [])] as TocItem[]);
	const groupText = $derived(page.group ?? (page.groupPath?.length ? page.groupPath.join(" / ") : ""));
	const ordered = $derived(localized.order.map((slug) => localized.pages[slug]).filter(Boolean));
	const searchItems = $derived(docsSearchItems(ordered, resolvedLocale, (entry) => hrefForSlug(entry.slug)));
	const siteNav = $derived(nav !== false && (nav.links ?? config.nav).length > 0 ? nav : undefined);
	const menuLabel = $derived(labels?.sidebar?.label ?? brandkit_kit_docs_menu());
	const metaDescription = $derived(page.desc ?? page.lede);
	const visibleLede = $derived(page.desc && page.lede && page.desc !== page.lede ? page.lede : undefined);

	const updatedText = $derived(
		page.updated
			? (labels?.updated?.(formatDate(page.updated, { locale: resolvedLocale })) ??
				brandkit_kit_docs_updated({ date: formatDate(page.updated, { locale: resolvedLocale }) }))
			: undefined,
	);
	const reviewedText = $derived(
		page.reviewed
			? (labels?.reviewed?.(formatDate(page.reviewed, { locale: resolvedLocale })) ??
				brandkit_kit_docs_reviewed({ date: formatDate(page.reviewed, { locale: resolvedLocale }) }))
			: undefined,
	);
	const editHref = $derived(page.edit ?? (site.github ? site.github : undefined));
	const editText = $derived(
		page.edit ? (labels?.edit ?? brandkit_kit_docs_edit()) : (labels?.github?.(site.product) ?? brandkit_kit_docs_github({ product: site.product })),
	);
	const contentsLabel = $derived(labels?.contents ?? brandkit_kit_post_contents());
	const copyHeadingLabel = $derived(labels?.copyHeadingLink ?? brandkit_kit_docs_copy_heading_link());
	const pathResolved = $derived(applyTrailingSlash(path ?? hrefForSlug(page.slug), config.trailingSlash));
	const alternateLocales = $derived(page.alternates?.map((alternate) => alternate.locale));

	let layoutRoot = $state<HTMLElement>();

	function nameApartFromButton(heading: HTMLElement): boolean {
		if (heading.matches("[aria-label], [aria-labelledby]")) return false;
		const words = heading.cloneNode(true) as HTMLElement;
		for (const extra of words.querySelectorAll(".heading-anchor, [aria-hidden='true']")) extra.remove();
		heading.setAttribute("aria-label", words.textContent?.trim() ?? "");
		return true;
	}

	$effect(() => {
		const title = page.title;
		const host = layoutRoot?.querySelector<HTMLElement>("[data-docs-prose]");
		if (!title || !host) return;
		const copies: ReturnType<typeof mount>[] = [];
		const wraps: HTMLElement[] = [];
		const headings: HTMLElement[] = [];
		const named: HTMLElement[] = [];
		for (const heading of host.querySelectorAll<HTMLElement>("h2[id], h3[id]")) {
			heading.classList.add("group", "relative");
			headings.push(heading);
			if (heading.querySelector("[data-docs-heading-copy]")) continue;
			const wrap = document.createElement("span");
			wrap.dataset.docsHeadingCopy = "";
			wrap.className =
				"absolute top-1 start-0 max-md:-ms-6 md:-ms-8 max-md:[&>*]:size-6 inline-flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 motion-reduce:transition-none print:hidden";
			if (nameApartFromButton(heading)) named.push(heading);
			heading.append(wrap);
			wraps.push(wrap);
			copies.push(
				mount(CopyButton, {
					target: wrap,
					props: { text: location.origin + location.pathname + "#" + heading.id, copy: copyHeadingLabel },
				}),
			);
		}
		return () => {
			for (const copy of copies) void unmount(copy);
			for (const wrap of wraps) wrap.remove();
			for (const heading of named) heading.removeAttribute("aria-label");
			for (const heading of headings) heading.classList.remove("group", "relative");
		};
	});
</script>

{#snippet navSearch()}
	{#if search}
		{@render search()}
	{:else}
		<DocsSearch items={searchItems} locale={resolvedLocale} indexUrl={searchIndexUrl} labels={labels?.search} />
	{/if}
	{@render navEnd?.()}
{/snippet}

{#snippet docsHeader()}
	{#if header}
		{@render header()}
	{:else if siteNav}
		<NavBar currentPath={pathResolved} data-pagefind-ignore {...siteNav} start={product} end={navSearch} />
	{:else if nav !== false}
		<DocsHeader
			product={site.product}
			homeHref={home}
			github={site.github}
			versions={versionsResolved}
			locale={resolvedLocale}
			{searchItems}
			{searchIndexUrl}
			labels={{ version: labels?.version, github: labels?.github, search: labels?.search }}
			productSlot={product}
			{search}
			nav-end={navEnd}
		/>
	{/if}
{/snippet}

{#snippet docsFooter()}
	{#if chrome}
		<div data-slot="docs-footer" data-pagefind-ignore>
			{#if typeof footer === "function"}
				{@render footer()}
			{:else if footer}
				<SiteFooter {...footer} {...legal ? { legal } : {}} />
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet stamps()}
	{#if updatedText}
		<span>{#if page.updated}<time datetime={isoDate(page.updated)}>{updatedText}</time>{:else}{updatedText}{/if}</span>
	{/if}
	{#if reviewedText}
		<span>{#if page.reviewed}<time datetime={isoDate(page.reviewed)}>{reviewedText}</time>{:else}{reviewedText}{/if}</span>
	{/if}
{/snippet}

{#snippet docsStart()}
	<DocsSidebar
		menu={localized.menu}
		currentSlug={page.slug}
		{hrefForSlug}
		homeHref={home}
		versions={versionsResolved}
		labels={labels?.sidebar}
	/>
{/snippet}

{#snippet docsEnd()}
	{#if tocResolved.length}
		<PostContents items={tocResolved} variant="rail" labels={{ contents: contentsLabel }} />
	{/if}
{/snippet}

{#snippet docsLeading()}
	{#if groupText}<span class="sr-only" data-pagefind-ignore data-pagefind-meta="group">{groupText}</span>{/if}
	<span class="sr-only" data-pagefind-ignore data-pagefind-meta="locale" data-pagefind-filter={"locale:" + resolvedLocale}>{resolvedLocale}</span>
	<DocsTitle title={page.title} lede={visibleLede} trail={trailResolved} seed={site.product} thin />
	{#if page.applies || updatedText || reviewedText}
		<div class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
			{#if page.applies}<Tag tone="brand" marker>{page.applies}</Tag>{/if}
			{@render stamps()}
		</div>
	{/if}
{/snippet}

{#snippet docsMobileEnd()}
	<PostContents items={tocResolved} variant="inline" />
{/snippet}

{#snippet docsBody()}
	<Prose copy class="mt-8" data-docs-prose>
		{@render children?.()}
	</Prose>
	{@render afterBody?.()}
	<div class="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t pt-6 text-sm text-muted-foreground">
		{#if editHref}
			<a href={editHref} target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-control outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
				<Pencil class="lucide size-4" aria-hidden="true" />
				{editText}
			</a>
		{:else}
			<span></span>
		{/if}
		<span class="flex flex-wrap items-center gap-x-4 gap-y-2">
			{@render stamps()}
		</span>
	</div>
	<DocsPager class="mt-8" prev={neighbours.prev} next={neighbours.next} labels={labels?.pager} />
	{@render related?.()}
{/snippet}

<LocalizedHead path={pathResolved} locale={resolvedLocale} locales={alternateLocales} />
<SiteLayout
	head={{ title: page.title, description: metaDescription, canonical: false, pathname: pathResolved, ...meta }}
	path={pathResolved}
	rhythm="flush"
	nav={false}
	footer={false}
	header={chrome ? docsHeader : undefined}
	footerContent={docsFooter}
	headContent={head}
	after={after}
>
	<div
		bind:this={layoutRoot}
		{...rest}
		data-slot="docs-layout"
		class={cn("relative", className)}
		style="--docs-top: calc(var(--nav-h, 3.5rem) + 1rem)"
	>
		<Container size="wide">
			<ReadingShell
				labels={{ menu: menuLabel, contents: contentsLabel }}
				start={chrome ? docsStart : undefined}
				leading={docsLeading}
				mobileEnd={tocResolved.length ? docsMobileEnd : undefined}
				end={chrome ? docsEnd : undefined}
			>
				{@render docsBody()}
			</ReadingShell>
		</Container>
	</div>
</SiteLayout>

<style>
	@media print {
		:global(body:has([data-slot="docs-layout"]) [data-slot="nav-bar"]),
		:global([data-slot="docs-header"]),
		:global([data-slot="docs-footer"]) {
			display: none !important;
		}
	}
</style>
