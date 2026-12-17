<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import PanelLeft from "@lucide/svelte/icons/panel-left";
	import type { ReadingShellProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_docs_menu } from "$paraglide/messages/brandkit_kit_docs_menu.js";
	import { brandkit_kit_post_contents } from "$paraglide/messages/brandkit_kit_post_contents.js";
	import { cn } from "$brand/brand-utils.js";

	let {
		labels,
		start,
		leading,
		mobileEnd,
		children,
		end,
		class: className,
		...rest
	}: ReadingShellProps & {
		start?: Snippet;
		leading?: Snippet;
		mobileEnd?: Snippet;
		children?: Snippet;
		end?: Snippet;
		class?: string;
	} & Omit<HTMLAttributes<HTMLDivElement>, "class"> = $props();

	let menuOpen = $state(false);
	const menuLabel = $derived(labels?.menu ?? brandkit_kit_docs_menu());
	const contentsLabel = $derived(labels?.contents ?? brandkit_kit_post_contents());
	const columns = $derived(
		start && end
			? "md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)_12rem]"
			: start
				? "md:grid-cols-[14rem_minmax(0,1fr)]"
				: end
					? "lg:grid-cols-[minmax(0,1fr)_12rem]"
					: "grid-cols-[minmax(0,1fr)]",
	);
</script>

<div {...rest} data-slot="reading-shell" data-docs-grid class={cn("grid gap-12 pt-12 pb-24", columns, className)}>
	{#if start}
		<aside data-slot="reading-shell-start" data-pagefind-ignore class="min-w-0">
			<button
				type="button"
				data-docs-menu-button
				aria-expanded={menuOpen}
				onclick={() => (menuOpen = !menuOpen)}
				class="mb-4 inline-flex h-9 items-center gap-2 rounded-button border pe-3 ps-3 text-sm text-muted-foreground outline-none transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none md:hidden"
			>
				<PanelLeft class="lucide size-4" aria-hidden="true" />
				{menuLabel}
			</button>
			<div
				data-docs-side
				class={cn(
					"flex flex-col gap-6 max-md:pb-2 md:sticky md:top-(--docs-top) md:max-h-[calc(100vh-var(--docs-top)-1rem)] md:overflow-y-auto md:pe-2 md:[scrollbar-width:thin]",
					!menuOpen && "max-md:hidden",
				)}
			>
				{@render start()}
			</div>
		</aside>
	{/if}
	<article data-pagefind-body data-slot="reading-shell-main" class="min-w-0 max-w-[46rem]">
		{@render leading?.()}
		{#if mobileEnd}
			<details class="group mt-8 lg:hidden" data-pagefind-ignore>
				<summary class="flex cursor-pointer list-none items-center gap-2 rounded-control text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
					{contentsLabel}
					<ChevronDown class="lucide size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
				</summary>
				<div class="mt-4">
					{@render mobileEnd()}
				</div>
			</details>
		{/if}
		{@render children?.()}
	</article>
	{#if end}
		<aside data-slot="reading-shell-end" data-pagefind-ignore class="hidden min-w-0 lg:block">
			<div class="sticky top-(--docs-top) max-h-[calc(100vh-var(--docs-top)-1rem)] overflow-y-auto [scrollbar-width:thin]">
				{@render end()}
			</div>
		</aside>
	{/if}
</div>

<style>
	@media print {
		:global([data-slot="reading-shell-start"]),
		:global([data-slot="reading-shell-end"]) {
			display: none !important;
		}
		:global([data-docs-grid]) {
			display: block !important;
		}
		:global([data-slot="reading-shell-main"] :is(h2, h3)) {
			break-after: avoid;
		}
		:global([data-slot="reading-shell-main"] :is(pre, table, [data-slot="code-block"])) {
			break-inside: avoid;
		}
		:global([data-slot="reading-shell-main"] :is(pre, code)) {
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
		}
	}
</style>
