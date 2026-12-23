<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { tick, untrack } from "svelte";
	import Pencil from "@lucide/svelte/icons/pencil";
	import { cn, delegateClicks } from "$brand/brand-utils.js";
	import { brandLocale } from "$brand/i18n.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Prose from "$brand/blocks/site/prose.svelte";
	import Tag from "$brand/components/tag.svelte";
	import DocsSearch from "./docs-search.svelte";
	import DocsTitle from "./docs-title.svelte";
	import PostContents from "./post-contents.svelte";
	import Rail from "$brand/components/rail.svelte";
	import ReadingShell from "./reading-shell.svelte";
	import DocsBlocks from "./docs-blocks.svelte";
	import DocsPager from "./docs-pager.svelte";
	import { docsFollow, docsFollowHash, docsForLocale, docsHeadings, docsJump, docsLinker, docsNeighbours, docsSearchItems } from "@hmziqrs/brand-core/docs-reference";
	import type { DocsPageData } from "@hmziqrs/brand-core/docs-reference";
	import type { DocsReferenceProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_docs_pages } from "$paraglide/messages/brandkit_kit_docs_pages.js";
	import { brandkit_kit_docs_menu } from "$paraglide/messages/brandkit_kit_docs_menu.js";
	import { brandkit_kit_docs_nav } from "$paraglide/messages/brandkit_kit_docs_nav.js";
	import { brandkit_kit_docs_no_match } from "$paraglide/messages/brandkit_kit_docs_no_match.js";
	import { brandkit_kit_docs_edit } from "$paraglide/messages/brandkit_kit_docs_edit.js";
	import { brandkit_kit_docs_github } from "$paraglide/messages/brandkit_kit_docs_github.js";
	import { brandkit_kit_docs_updated } from "$paraglide/messages/brandkit_kit_docs_updated.js";
	import { brandkit_kit_post_contents } from "$paraglide/messages/brandkit_kit_post_contents.js";

	let {
		site,
		here = "",
		prefix = "docs",
		offset = 0,
		labels,
		class: className,
		...rest
	}: DocsReferenceProps & Omit<HTMLAttributes<HTMLDivElement>, keyof DocsReferenceProps | "class"> & { class?: string } = $props();

	const pagesLabel = $derived(labels?.pages ?? brandkit_kit_docs_pages());
	const menuLabel = $derived(labels?.menu ?? brandkit_kit_docs_menu());
	const editLabel = $derived(labels?.edit ?? brandkit_kit_docs_edit());
	const contentsLabel = $derived(labels?.contents ?? brandkit_kit_post_contents());
	const githubLabel = (product: string) => (labels?.github ? labels.github(product) : brandkit_kit_docs_github({ product }));
	const updatedLabel = (date: string) => (labels?.updated ? labels.updated(date) : brandkit_kit_docs_updated({ date }));

	let key = $state(untrack(() => site.start));
	let query = $state("");
	let open = $state(false);
	let root = $state<HTMLElement>();

	const searchLocale = $derived(site.locale || brandLocale());
	const view = $derived(docsForLocale(site, searchLocale));
	const pageId = (page: DocsPageData) => page.slug ?? page.key ?? page.translationKey;
	const link = $derived(docsLinker(view, here, prefix));
	const pages = $derived(
		view.order.flatMap((entry) => {
			const page = view.pages[entry] ?? Object.values(view.pages).find((p) => pageId(p) === entry || p.translationKey === entry || p.key === entry);
			return page ? [page] : [];
		}),
	);
	const searchItems = $derived(docsSearchItems(pages, searchLocale, (page) => link.go(pageId(page))));
	const menu = $derived(view.menu.map((group) => ({ ...group, pages: group.pages.map((item) => ({ ...item, key: item.key ?? item.slug })) })));
	const navLabel = $derived(labels?.nav?.label ?? brandkit_kit_docs_nav());
	const navNoMatch = (value: string) => (labels?.nav?.noMatch ? labels.nav.noMatch(value) : brandkit_kit_docs_no_match({ query: value }));
	const navGroups = $derived(
		menu.map((group) => ({
			title: group.group ?? undefined,
			items: group.pages.map((p) => ({
				id: p.key ?? p.href ?? "",
				label: p.title,
				href: p.key === undefined ? p.href : link.go(p.key),
				external: p.key === undefined,
				itemAttrs: { "data-docs-page": "" },
				linkAttrs: p.key === undefined ? undefined : { "data-docs-key": p.key },
			})),
		})),
	);

	const railed = $derived(pages.filter((page) => docsHeadings(page, prefix).some((h) => h.level === 2)));
	const currentPage = $derived(railed.find((page) => pageId(page) === key));
	const currentToc = $derived(currentPage ? docsHeadings(currentPage, prefix).filter((h) => h.level === 2) : []);

	$effect(() => docsFollowHash((next, anchor) => void show(next, anchor)));

	async function show(next: string, anchor?: string) {
		if (!pages.some((page) => pageId(page) === next)) return;
		key = next;
		open = false;
		await tick();
		if (anchor) docsJump(anchor);
		else if (root && root.getBoundingClientRect().top < offset) window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - offset });
	}
</script>

<div bind:this={root} data-slot="docs-reference" data-here={here} data-offset={offset} data-start={site.start} data-no-match={navNoMatch("{query}")} {@attach delegateClicks((e) => docsFollow(e, here, show))} style:--docs-top="{offset + 24}px" class={className} {...rest}>
	{#snippet mobileToc()}
		<PostContents items={currentToc} variant="inline" />
	{/snippet}
	{#snippet endRails()}
		{#each railed as page (pageId(page))}
			{const toc = $derived(docsHeadings(page, prefix).filter((h) => h.level === 2))}
			<aside data-docs-page-rail={pageId(page)} aria-label={contentsLabel} class={cn("hidden", pageId(page) === key && "lg:block")}>
				<div class="sticky top-(--docs-top) max-h-[calc(100vh-var(--docs-top)-1rem)] overflow-y-auto [scrollbar-width:thin]">
					<PostContents items={toc} variant="rail" />
				</div>
			</aside>
		{/each}
	{/snippet}
	<Container size="wide">
				<ReadingShell bind:open labels={{ menu: menuLabel, contents: contentsLabel }} mobileEnd={currentToc.length > 0 ? mobileToc : undefined} end={railed.length > 0 ? endRails : undefined}>
			{#snippet start()}
				<nav aria-label={pagesLabel} class="flex flex-col gap-6">
					<DocsSearch items={searchItems} locale={searchLocale} bind:value={query} class="ms-0 flex w-full min-w-0 shrink-0" labels={labels?.search} />
					<Rail groups={navGroups} driver="route" filter={query} current={key} label={navLabel} data-slot="docs-menu" labels={{ noMatch: navNoMatch }} />
				</nav>
			{/snippet}
{#each pages as page (pageId(page))}
				{const near = $derived(docsNeighbours(view, pageId(page)))}
				{const stamp = $derived([page.reviewed, page.updated && updatedLabel(page.updated)].filter(Boolean).join(" · "))}
				<article data-docs-page-body={pageId(page)} class={cn("max-w-[46rem] min-w-0", pageId(page) !== key && "hidden")}>
					<DocsTitle title={page.title} seed={site.product} thin />
					{#if page.applies}<Tag marker tone="brand" class="relative mt-6">{page.applies}</Tag>{/if}
					<Prose class="docs-prose mt-8 text-sm [&_h2]:mt-8 [&>h2:first-child]:mt-0">
						<DocsBlocks blocks={page.blocks ?? []} {prefix} html={link.html} />
					</Prose>
					<div class="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t pt-6 text-sm text-muted-foreground">
						<a href={page.edit ?? site.github} target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 transition-colors hover:text-foreground">
							<Pencil class="lucide size-4" />
							{page.edit ? editLabel : githubLabel(site.product)}
						</a>
						{#if stamp}<span>{stamp}</span>{/if}
					</div>
					<DocsPager class="mt-8" labels={labels?.pager} prev={near.prev && { title: near.prev.title, href: link.go(pageId(near.prev)) }} next={near.next && { title: near.next.title, href: link.go(pageId(near.next)) }} />
				</article>
			{/each}

					</ReadingShell>
	</Container>
</div>

<style>
	:global(.docs-prose :is(p, li, td, th, span, blockquote) > code),
	:global(.docs-prose :is(p, li, td, th, span, blockquote) > :is(a, strong, em) > code) {
		border-radius: var(--radius-control);
		background: var(--muted);
		padding: 0.125rem 0.375rem;
		font-family: var(--font-mono);
		font-size: 0.9em;
		color: var(--foreground);
	}
</style>
