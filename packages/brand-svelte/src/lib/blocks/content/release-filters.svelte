<script lang="ts">
	import { fill } from "@hmziq/brand-core/strings";
	import { brandStrings } from "$brand/site.js";
	import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
	import { kindsOf } from "@hmziq/brand-core/changelog";
	import { cn } from "$brand/utils.js";
	import SearchBox from "$brand/blocks/site/search-box.svelte";
	import TopicChips from "$brand/blocks/site/topic-chips.svelte";
	import { kindTone, type Release } from "./types.js";

	const t = brandStrings();

	let {
		releases,
		kind = $bindable(t.topics.all),
		query = $bindable(""),
		folds = 0,
		open = false,
		onOpen,
		search = t.changelog.search,
		class: className,
	}: {
		/** Every release, for the kinds. */
		releases: Release[];
		/** The picked kind, the strings' "All" (topics.all) for every kind. */
		kind?: string;
		query?: string;
		/** How many releases are folded; the button shows when there are any. */
		folds?: number;
		/** Whether the folded releases are all open. */
		open?: boolean;
		onOpen?: (open: boolean) => void;
		/** The search box's label and placeholder. */
		search?: string;
		class?: string;
	} = $props();

	const kinds = $derived([t.topics.all, ...kindsOf(releases)]);
</script>

<div data-slot="release-filters" class={cn("flex flex-wrap items-center gap-3", className)}>
	<SearchBox label={search} value={query} onChange={(v) => (query = v)} class="w-full sm:w-auto sm:min-w-72" />
	<TopicChips items={kinds} value={kind} onChange={(v) => (kind = v)} tone={(k) => (k === t.topics.all ? undefined : kindTone[k])} />
	{#if folds > 0 && onOpen}
		<button
			type="button"
			aria-pressed={open}
			onclick={() => onOpen(!open)}
			class="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:text-foreground motion-reduce:transition-none sm:ml-auto"
		>
			<ChevronsUpDown class="lucide size-3.5" />
			{open ? t.changelog.fold : fill(t.changelog.openOlder, { count: folds })}
		</button>
	{/if}
</div>
