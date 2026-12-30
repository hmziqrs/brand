<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { brandkit_common_all } from "$paraglide/messages/brandkit_common_all.js";
	import { brandkit_kit_changelog_breaking } from "$paraglide/messages/brandkit_kit_changelog_breaking.js";
	import { brandkit_kit_changelog_search } from "$paraglide/messages/brandkit_kit_changelog_search.js";
	import { brandkit_kit_changelog_open_older } from "$paraglide/messages/brandkit_kit_changelog_open_older.js";
	import { brandkit_kit_changelog_fold } from "$paraglide/messages/brandkit_kit_changelog_fold.js";
	import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
	import { ALL_KINDS, BREAKING_KIND, KIND_TONE, kindsOf, totalBreakingCount } from "@hmziqrs/brand-core/changelog";
	import { cn } from "$brand/brand-utils.js";
	import SearchBox from "$brand/blocks/site/search-box.svelte";
	import TopicChips from "$brand/blocks/site/topic-chips.svelte";
	import Chip from "$brand/components/chip.svelte";
	import { changeKindLabel } from "@hmziqrs/brand-core/i18n/words";
	import { brandLocale } from "$brand/i18n.js";
	import type { ReleaseFiltersProps } from "@hmziqrs/brand-core/props";

	let {
		releases,
		kind = $bindable(ALL_KINDS),
		query = $bindable(""),
		folds = 0,
		open = false,
		onOpen,
		search,
		labels,
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & ReleaseFiltersProps & { onOpen?: (open: boolean) => void; class?: string } = $props();
	const locale = brandLocale();

	const all = brandkit_common_all();
	const breakingLabel = $derived(labels?.breaking ?? brandkit_kit_changelog_breaking());
	const searchLabel = $derived(search ?? labels?.search ?? brandkit_kit_changelog_search());
	const openOlder = (count: number) => (labels?.openOlder ? labels.openOlder(count) : brandkit_kit_changelog_open_older({ count }));
	const fold = $derived(labels?.fold ?? brandkit_kit_changelog_fold());
	const hasBreaking = $derived(totalBreakingCount(releases) > 0);
	const kinds = $derived([ALL_KINDS, ...(hasBreaking ? [BREAKING_KIND] : []), ...kindsOf(releases)]);
	const itemText = (k: string) => (k === ALL_KINDS ? all : k === BREAKING_KIND ? breakingLabel : changeKindLabel(k, locale));
	const toneOf = (k: string) => (k === ALL_KINDS ? undefined : k === BREAKING_KIND ? "red" : KIND_TONE[k]);
</script>

<div {...rest} data-slot="release-filters" data-all={ALL_KINDS} data-breaking={BREAKING_KIND} class={cn("flex flex-wrap items-center gap-3", className)}>
	<div data-release-search class="contents">
		<SearchBox label={searchLabel} value={query} onChange={(v) => (query = v)} class="w-full sm:w-auto sm:min-w-72" />
	</div>
	<TopicChips items={kinds} value={kind} itemText={itemText} onChange={(v) => (kind = v)} tone={toneOf} />
	<Chip
		pressed={open}
		data-release-open-all
		data-open={openOlder(folds)}
		data-fold={fold}
		hidden={folds === 0}
		onclick={() => onOpen?.(!open)}
		class="motion-reduce:transition-none sm:ms-auto"
	>
		<ChevronsUpDown class="lucide size-4" />
		<span data-label>{open ? fold : openOlder(folds)}</span>
	</Chip>
</div>
