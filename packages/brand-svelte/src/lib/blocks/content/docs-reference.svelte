<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { tick } from "svelte";
	import PanelLeft from "@lucide/svelte/icons/panel-left";
	import Pencil from "@lucide/svelte/icons/pencil";
	import { fill } from "@hmziq/brand-core/strings";
	import { brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Prose from "$brand/blocks/site/prose.svelte";
	import Tag from "$brand/components/tag.svelte";
	import DocsSearch from "./docs-search.svelte";
	import DocsTitle from "./docs-title.svelte";
	import PostContents from "./post-contents.svelte";
	import DocsNav from "./docs-nav.svelte";
	import DocsBlocks from "./docs-blocks.svelte";
	import DocsPager from "./docs-pager.svelte";
	import { docsFollow, docsHeadings, docsJump, docsLinker, docsNeighbours } from "@hmziq/brand-core/docs-reference";
	import type { DocsReferenceProps } from "@hmziq/brand-core/props";

	let {
		site,
		here = "",
		prefix = "docs",
		offset = 0,
		class: className,
		...rest
	}: DocsReferenceProps & Omit<HTMLAttributes<HTMLDivElement>, keyof DocsReferenceProps | "class"> & { class?: string } = $props();

	const t = brandStrings();

	// svelte-ignore state_referenced_locally
	let key = $state(site.start);
	let query = $state("");
	let open = $state(false);
	let root = $state<HTMLElement>();

	const link = $derived(docsLinker(site, here, prefix));
	const pages = $derived(site.order.map((k) => site.pages[k]));

	async function show(next: string, anchor?: string) {
		if (!site.pages[next]) return;
		key = next;
		open = false;
		await tick();
		if (anchor) docsJump(anchor);
		else if (root && root.getBoundingClientRect().top < offset) window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - offset });
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div bind:this={root} data-slot="docs-reference" data-here={here} data-offset={offset} data-start={site.start} onclick={(e) => docsFollow(e, here, show)} style:--docs-top="{offset + 24}px" class={className} {...rest}>
	<Container size="wide">
		<div class="grid gap-12 pt-10 pb-20 md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)_12rem]">
			<nav aria-label={t.docs.pages}>
				<button
					type="button"
					aria-expanded={open}
					onclick={() => (open = !open)}
					class="mb-4 inline-flex h-9 items-center gap-2 rounded-md border pr-3 pl-3 text-sm text-muted-foreground outline-none transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
				>
					<PanelLeft class="lucide size-3.75" />
					Pages
				</button>
				<div class={cn("flex-col gap-6 max-md:pb-2 md:sticky md:top-(--docs-top) md:flex md:max-h-[calc(100vh-var(--docs-top)-1rem)] md:overflow-y-auto md:pr-2 md:[scrollbar-width:thin]", !open && "max-md:hidden")}>
					<DocsSearch bind:value={query} class="ml-0 flex w-full min-w-0 shrink-0" />
					<DocsNav menu={site.menu} current={key} go={link.go} {query} />
				</div>
			</nav>

			{#each pages as page (page.key)}
				{@const near = docsNeighbours(site, page.key)}
				{@const stamp = [page.reviewed, page.updated && `Last updated ${page.updated}`].filter(Boolean).join(" · ")}
				<article data-docs-page-body={page.key} class={cn("max-w-[46rem] min-w-0", page.key !== key && "hidden")}>
					<DocsTitle title={page.title} lede={page.desc} seed={site.product} thin />
					{#if page.applies}<Tag marker tone="orange" class="relative mt-5">{page.applies}</Tag>{/if}
					<Prose class="docs-prose mt-9 text-sm [&_h2]:mt-9 [&>h2:first-child]:mt-0">
						<DocsBlocks blocks={page.blocks} {prefix} html={link.html} />
					</Prose>
					<div class="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t pt-5 text-sm text-muted-foreground">
						<a href={page.edit ?? site.github} target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 transition-colors hover:text-foreground">
							<Pencil class="lucide size-4" />
							{page.edit ? t.docs.edit : fill(t.docs.github, { product: site.product })}
						</a>
						{#if stamp}<span>{stamp}</span>{/if}
					</div>
					<DocsPager class="mt-8" prev={near.prev && { title: near.prev.title, href: link.go(near.prev.key) }} next={near.next && { title: near.next.title, href: link.go(near.next.key) }} />
				</article>
			{/each}

			{#each pages as page (page.key)}
				{@const toc = docsHeadings(page, prefix).filter((h) => h.level === 2)}
				{#if toc.length > 0}
					<aside data-docs-page-rail={page.key} aria-label={t.post.contents} class={cn("hidden", page.key === key && "lg:block")}>
						<div class="sticky top-(--docs-top) max-h-[calc(100vh-var(--docs-top)-1rem)] overflow-y-auto [scrollbar-width:thin]">
							<PostContents items={toc} variant="rail" />
						</div>
					</aside>
				{/if}
			{/each}
		</div>
	</Container>
</div>

<style>
	:global(.docs-prose :is(p, li, td, th, span, blockquote) > code),
	:global(.docs-prose :is(p, li, td, th, span, blockquote) > :is(a, strong, em) > code) {
		border-radius: calc(var(--radius) - 6px);
		background: var(--muted);
		padding: 0.125rem 0.375rem;
		font-family: var(--font-mono);
		font-size: 0.9em;
		color: var(--foreground);
	}
</style>
