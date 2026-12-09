<script lang="ts">
	import { fill } from "@hmziqrs/brand-core/strings";
	import { brandStrings } from "$brand/site.js";
	import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
	import { kindsOf } from "@hmziqrs/brand-core/changelog";
	import { cn } from "$brand/utils.js";
	import SearchBox from "$brand/blocks/site/search-box.svelte";
	import TopicChips from "$brand/blocks/site/topic-chips.svelte";
	import { kindTone } from "./types.js";
	import type { ReleaseFiltersProps } from "@hmziqrs/brand-core/props";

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
	}: ReleaseFiltersProps & { onOpen?: (open: boolean) => void; class?: string } = $props();

	const kinds = $derived([t.topics.all, ...kindsOf(releases)]);
</script>

<div data-slot="release-filters" data-all={t.topics.all} class={cn("flex flex-wrap items-center gap-3", className)}>
	<div data-release-search class="contents">
		<SearchBox label={search} value={query} onChange={(v) => (query = v)} class="w-full sm:w-auto sm:min-w-72" />
	</div>
	<TopicChips items={kinds} value={kind} onChange={(v) => (kind = v)} tone={(k) => (k === t.topics.all ? undefined : kindTone[k])} />
	<button
		type="button"
		data-release-open-all
		data-open={t.changelog.openOlder}
		data-fold={t.changelog.fold}
		hidden={folds === 0}
		aria-pressed={open ? "true" : "false"}
		onclick={() => onOpen?.(!open)}
		class="inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:text-foreground motion-reduce:transition-none sm:ml-auto"
	>
		<ChevronsUpDown class="lucide size-4" />
		<span data-label>{open ? t.changelog.fold : fill(t.changelog.openOlder, { count: folds })}</span>
	</button>
</div>
