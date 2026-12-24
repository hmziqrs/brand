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
		railAt = "md",
		measure = true,
		open = $bindable(false),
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
		open?: boolean;
		class?: string;
	} & Omit<HTMLAttributes<HTMLDivElement>, "class"> = $props();

	const menuLabel = $derived(labels?.menu ?? brandkit_kit_docs_menu());
	const contentsLabel = $derived(labels?.contents ?? brandkit_kit_post_contents());
	const columns = $derived(
		railAt === "md"
			? start && end
				? "md:grid-cols-[14rem_minmax(0,1fr)] @min-[60rem]:lg:grid-cols-[14rem_minmax(0,1fr)_12rem]"
				: start
					? "md:grid-cols-[14rem_minmax(0,1fr)]"
					: end
						? "@min-[60rem]:lg:grid-cols-[minmax(0,1fr)_12rem]"
						: "grid-cols-[minmax(0,1fr)]"
			: start && end
				? "lg:grid-cols-[12rem_minmax(0,1fr)] @min-[60rem]:lg:grid-cols-[12rem_minmax(0,1fr)_12rem]"
				: start
					? "lg:grid-cols-[12rem_minmax(0,1fr)]"
					: end
						? "@min-[60rem]:lg:grid-cols-[minmax(0,1fr)_12rem]"
						: "grid-cols-[minmax(0,1fr)]",
	);
	const startClass = $derived(railAt === "lg" ? "hidden min-w-0 lg:block" : "min-w-0");
	const sideClass = $derived(
		railAt === "md"
			? cn(
					"flex flex-col gap-6 max-md:pb-2 md:sticky md:top-(--reading-top) md:max-h-[calc(100vh-var(--reading-top)-1rem)] md:overflow-y-auto md:-ms-1 md:ps-1 md:pe-2 md:[scrollbar-width:thin]",
					!open && "max-md:hidden",
				)
			: "flex flex-col gap-6 lg:sticky lg:top-(--reading-top) lg:max-h-[calc(100vh-var(--reading-top)-1rem)] lg:overflow-y-auto lg:pe-2 lg:[scrollbar-width:thin]",
	);
	const mainClass = $derived(measure ? "min-w-0 max-w-[46rem] pb-24" : "min-w-0 pb-24");
</script>

<div data-slot="reading-shell-frame" class="@container">
	<div {...rest} data-slot="reading-shell" data-docs-grid class={cn("grid gap-12 pt-12", columns, className)}>
		{#if start}
			<aside data-slot="reading-shell-start" aria-label={railAt === "md" ? menuLabel : labels?.menu} data-pagefind-ignore class={startClass}>
				{#if railAt === "md"}
					<button
						type="button"
						data-docs-menu-button
						aria-expanded={open}
						onclick={() => (open = !open)}
						class="mb-4 inline-flex h-9 items-center gap-2 rounded-button border pe-3 ps-3 text-sm text-muted-foreground outline-none transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none md:hidden"
					>
						<PanelLeft class="lucide size-4" aria-hidden="true" />
						{menuLabel}
					</button>
				{/if}
				<div data-docs-side class={sideClass}>
					{@render start()}
				</div>
			</aside>
		{/if}
		<article data-pagefind-body data-slot="reading-shell-main" class={mainClass}>
			{@render leading?.()}
			{#if mobileEnd}
				<details class={cn("group mt-8", end ? "@min-[60rem]:lg:hidden" : "lg:hidden")} data-pagefind-ignore>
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
			<aside data-slot="reading-shell-end" aria-label={railAt === "md" ? contentsLabel : labels?.contents} data-pagefind-ignore class="hidden min-w-0 @min-[60rem]:lg:block">
				<div class="sticky top-(--reading-top) max-h-[calc(100vh-var(--reading-top)-1rem)] overflow-y-auto [scrollbar-width:thin]">
					{@render end()}
				</div>
			</aside>
		{/if}
	</div>
</div>

<style>
	:global([data-slot="reading-shell"]) {
		--reading-top: var(--docs-top, calc(var(--nav-h, 3.5rem) + 1rem));
	}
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
