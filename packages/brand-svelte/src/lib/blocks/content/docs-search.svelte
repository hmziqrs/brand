<script lang="ts">
	import { claimHotkey, isComposing, isEditableTarget, isModifiedClick } from "@hmziqrs/brand-core/interactive";
	import type { HTMLAttributes } from "svelte/elements";
	import { Dialog } from "bits-ui";
	import CornerDownLeft from "@lucide/svelte/icons/corner-down-left";
	import Search from "@lucide/svelte/icons/search";
	import X from "@lucide/svelte/icons/x";
	import { BRAND_EVENTS } from "@hmziqrs/brand-core/events";
	import { foldForSearch } from "@hmziqrs/brand-core/i18n/format";
	import type { DocsSearchItem, DocsSearchProps } from "@hmziqrs/brand-core/props";
	import { brandkit_command_palette_nothing_matches } from "$paraglide/messages/brandkit_command_palette_nothing_matches.js";
	import { brandkit_common_open } from "$paraglide/messages/brandkit_common_open.js";
	import { brandkit_kit_docs_search } from "$paraglide/messages/brandkit_kit_docs_search.js";
	import { brandkit_kit_docs_search_empty } from "$paraglide/messages/brandkit_kit_docs_search_empty.js";
	import { brandkit_kit_docs_search_loading } from "$paraglide/messages/brandkit_kit_docs_search_loading.js";
	import { brandkit_kit_docs_search_placeholder } from "$paraglide/messages/brandkit_kit_docs_search_placeholder.js";
	import { brandkit_kit_sheet_close } from "$paraglide/messages/brandkit_kit_sheet_close.js";
	import { brandLocale } from "$brand/i18n.js";
	import { cn } from "$brand/brand-utils.js";
	import { Kbd } from "$brand/ui/kbd/index.js";
	import Glass from "$brand/components/glass.svelte";

	interface SearchResult {
		titleHtml: string;
		excerptHtml: string;
		url: string;
		group: string;
	}

	interface PagefindApi {
		init?(): Promise<void> | void;
		search(query: string): Promise<{ results: { data(): Promise<{ url: string; excerpt: string; meta?: Record<string, string> }> }[] }>;
	}

	let {
		items,
		label,
		placeholder,
		hotkey = true,
		slash = true,
		indexUrl,
		locale,
		value = $bindable(""),
		onsearch,
		onChange,
		labels,
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & DocsSearchProps & { value?: string; onChange?: (value: string) => void; class?: string } = $props();

	const contextLocale = brandLocale();
	const resolvedLocale = $derived(locale ?? contextLocale);
	const searchLabel = $derived(label ?? labels?.search ?? brandkit_kit_docs_search());
	const placeholderText = $derived(placeholder ?? labels?.placeholder ?? brandkit_kit_docs_search_placeholder());
	const loadingText = $derived(labels?.loading ?? brandkit_kit_docs_search_loading());
	const closeText = $derived(labels?.close ?? brandkit_kit_sheet_close());
	const emptyText = $derived(labels?.empty ?? brandkit_kit_docs_search_empty());
	const openText = $derived(brandkit_common_open());
	const nothingText = (query: string) =>
		labels?.nothingMatches?.(query) ?? brandkit_command_palette_nothing_matches({ search: query });
	const index = $derived(indexUrl ?? (import.meta.env.BASE_URL || "/") + "pagefind/pagefind.js");

	const uid = $props.id();
	const listId = uid + "-list";

	let open = $state(false);
	let results = $state<SearchResult[]>([]);
	let activeIndex = $state(0);
	let loading = $state(false);
	let input = $state<HTMLInputElement>();
	let trigger = $state<HTMLButtonElement>();
	let pagefindPromise: Promise<PagefindApi> | undefined;
	let indexFailed = false;
	let latestRun = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;

	const escapeHtml = (text: string) =>
		text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
	const highlight = (text: string, query: string) => {
		const escaped = escapeHtml(text);
		const needle = query.trim();
		if (!needle) return escaped;
		const pattern = escapeHtml(needle).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		return escaped.replace(new RegExp("(" + pattern + ")", "gi"), "<mark>$1</mark>");
	};

	function dispatch(query: string, count: number) {
		const detail = { query, locale: resolvedLocale, results: count };
		onsearch?.(detail);
		window.dispatchEvent(new CustomEvent(BRAND_EVENTS.DocsSearch.event, { detail }));
	}

	const preparedItems = $derived(
		items
			.filter((item) => item.locale === resolvedLocale)
			.map((item: DocsSearchItem) => ({
				item,
				folded: foldForSearch(`${item.title} ${item.lede ?? ""}`, resolvedLocale),
			})),
	);

	function fallbackResults(query: string): SearchResult[] {
		const needle = foldForSearch(query, resolvedLocale);
		return preparedItems
			.filter((entry) => !needle || entry.folded.includes(needle))
			.map(({ item }) => ({
				titleHtml: highlight(item.title, query),
				excerptHtml: highlight(item.lede ?? "", query),
				url: item.href,
				group: item.group ?? "",
			}));
	}

	function loadPagefind(): Promise<PagefindApi> {
		pagefindPromise ??= (async () => {
			const mod = (await import(/* @vite-ignore */ index)) as { default?: PagefindApi } & PagefindApi;
			const api = mod.default ?? mod;
			if (typeof api.search !== "function") throw new Error("pagefind search unavailable");
			await api.init?.();
			return api;
		})();
		return pagefindPromise;
	}

	function warmPagefind() {
		if (indexFailed || pagefindPromise) return;
		void loadPagefind().catch(() => {
			indexFailed = true;
		});
	}

	async function runSearch(query: string) {
		const run = ++latestRun;
		if (query.trim().length < 2) {
			results = fallbackResults("");
			activeIndex = 0;
			loading = false;
			return;
		}
		loading = true;
		try {
			if (indexFailed) throw new Error("pagefind index unavailable");
			const pagefind = await loadPagefind();
			const response = await pagefind.search(query.trim());
			const loaded = await Promise.all(response.results.slice(0, 24).map((hit) => hit.data()));
			if (run !== latestRun) return;
			const found: SearchResult[] = [];
			for (const data of loaded) {
				if (data.meta?.locale && data.meta.locale !== resolvedLocale) continue;
				found.push({
					titleHtml: highlight(data.meta?.title ?? data.url, query),
					excerptHtml: data.excerpt,
					url: data.url,
					group: data.meta?.group ?? "",
				});
				if (found.length >= 12) break;
			}
			results = found;
		} catch {
			if (run !== latestRun) return;
			indexFailed = true;
			results = fallbackResults(query);
		}
		loading = false;
		activeIndex = 0;
	}

	$effect(() => {
		if (!open) return;
		const query = value;
		clearTimeout(timer);
		timer = setTimeout(() => void runSearch(query), 150);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		if (!open) return;
		queueMicrotask(() => input?.focus());
	});

	$effect(() => {
		if (!open || !results.length) return;
		document.getElementById(uid + "-option-" + activeIndex)?.scrollIntoView({ block: "nearest" });
	});

	function openSearch() {
		if (value.trim().length < 2) results = fallbackResults("");
		open = true;
		warmPagefind();
		dispatch(value, results.length);
	}

	function choose(result: SearchResult) {
		dispatch(value, results.length);
		open = false;
		location.assign(result.url);
	}

	function onWindowKey(event: KeyboardEvent) {
		const isHotkey = hotkey && event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
		const isSlash = slash && event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !isEditableTarget(event.target);
		if (!(isHotkey || isSlash) || !claimHotkey(event, trigger)) return;
		if (isHotkey && open) open = false;
		else openSearch();
	}

	function onInputKey(event: KeyboardEvent) {
		if (isComposing(event)) return;
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			if (!results.length) return;
			event.preventDefault();
			const dir = event.key === "ArrowDown" ? 1 : -1;
			activeIndex = (activeIndex + dir + results.length) % results.length;
		} else if (event.key === "Enter") {
			const result = results[activeIndex];
			if (result) {
				event.preventDefault();
				choose(result);
			}
		}
	}

	const activeId = $derived(results[activeIndex] ? uid + "-option-" + activeIndex : undefined);
	const current = $derived(results[activeIndex]);
</script>

<svelte:window onkeydown={onWindowKey} />

<button
	bind:this={trigger}
	type="button"
	aria-label={searchLabel}
	{...rest}
	data-slot="docs-search"
	aria-haspopup="dialog"
	aria-expanded={open}
	onclick={openSearch}
	onpointerenter={warmPagefind}
	onfocus={warmPagefind}
	class={cn("flex size-9 items-center justify-center gap-2 rounded-control border border-input text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-auto sm:justify-start sm:pe-2 sm:ps-3", className)}
>
	<Search class="lucide size-3.75 shrink-0" aria-hidden="true" />
	<span class="hidden min-w-0 flex-1 truncate text-start sm:inline">{searchLabel}</span>
	{#if hotkey || slash}
		<span class="ms-auto hidden shrink-0 items-center gap-1 sm:flex" aria-hidden="true">
			{#if hotkey}<Kbd>⌘K</Kbd>{/if}
			{#if slash}<Kbd>/</Kbd>{/if}
		</span>
	{/if}
</button>

<Dialog.Root
	bind:open
	onOpenChange={(next) => {
		if (!next) trigger?.focus();
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-background/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
		<Dialog.Content class="fixed inset-x-0 top-[14vh] z-50 mx-auto w-[calc(100%-2rem)] max-w-2xl bg-transparent p-0 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none">
			<Dialog.Title class="sr-only">{searchLabel}</Dialog.Title>
			<Glass data-slot="docs-search-dialog" class="relative flex flex-col overflow-hidden rounded-overlay shadow-overlay">
				<div class="flex h-12 items-center gap-3 px-6">
					<input
						bind:this={input}
						bind:value
						type="text"
						role="combobox"
						aria-expanded="true"
						aria-autocomplete="list"
						aria-controls={listId}
						aria-activedescendant={activeId}
						aria-label={searchLabel}
						placeholder={placeholderText}
						autocomplete="off"
						autocorrect="off"
						spellcheck="false"
						oninput={() => onChange?.(value)}
						onkeydown={onInputKey}
						class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-base ring-0 outline-none placeholder:text-muted-foreground focus:border-transparent focus:ring-0 focus:outline-none"
					/>
					<span class="flex shrink-0 items-center gap-2">
						<span class="flex shrink-0 gap-1" aria-hidden="true"><Kbd class="bg-foreground/8">esc</Kbd></span>
						<button type="button" aria-label={closeText} onclick={() => (open = false)} class="-me-2 inline-flex size-8 shrink-0 items-center justify-center rounded-control outline-none transition-colors hover:bg-foreground/8 focus-visible:ring-3 focus-visible:ring-ring/50">
							<X class="lucide size-4" aria-hidden="true" />
						</button>
					</span>
				</div>
				<div id={listId} role="listbox" aria-label={searchLabel} class="max-h-96 overflow-y-auto border-t p-2 [scrollbar-width:thin]">
					{#if loading}
						<p class="px-4 py-12 text-center text-sm text-muted-foreground" aria-live="polite">{loadingText}</p>
					{:else if value.trim().length >= 2 && !results.length}
						<p class="px-4 py-12 text-center text-sm text-muted-foreground" aria-live="polite">{nothingText(value)}</p>
					{:else if !results.length}
						<p class="px-4 py-12 text-center text-sm text-muted-foreground">{emptyText}</p>
					{:else}
						{#each results as result, i (result.url + i)}
							<a
								id={`${uid}-option-${i}`}
								href={result.url}
								role="option"
								aria-selected={i === activeIndex}
								data-selected={i === activeIndex ? "" : undefined}
								onpointermove={() => (activeIndex = i)}
								onclick={(event) => {
									if (isModifiedClick(event)) return;
									event.preventDefault();
									choose(result);
								}}
								class="flex min-h-11 flex-col justify-center gap-1 rounded-card-inner px-4 py-2 text-sm outline-none data-selected:bg-foreground/8 [&_mark]:bg-primary/20 [&_mark]:text-inherit"
							>
								<span class="flex min-w-0 items-baseline gap-2">
									<span class="truncate font-medium">{@html result.titleHtml}</span>
									{#if result.group}<span class="shrink-0 truncate text-xs text-muted-foreground">{result.group}</span>{/if}
								</span>
								{#if result.excerptHtml}<span class="line-clamp-2 text-muted-foreground">{@html result.excerptHtml}</span>{/if}
							</a>
						{/each}
					{/if}
				</div>
				<div class="flex h-12 items-center gap-3 border-t px-6 text-xs">
					<span class="min-w-0 flex-1 truncate text-muted-foreground" aria-live="polite">
						{#if loading}{loadingText}{:else if value.trim().length >= 2 && !results.length}{nothingText(value)}{/if}
					</span>
					{#if current}
						<button type="button" onclick={() => choose(current)} class="ms-auto -me-2 flex h-8 shrink-0 items-center gap-2 rounded-control px-2 font-medium transition-colors outline-none hover:bg-foreground/8 focus-visible:ring-3 focus-visible:ring-ring/50">
							{openText}<Kbd class="bg-foreground/8"><CornerDownLeft class="lucide" aria-hidden="true" /></Kbd>
						</button>
					{/if}
				</div>
			</Glass>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>