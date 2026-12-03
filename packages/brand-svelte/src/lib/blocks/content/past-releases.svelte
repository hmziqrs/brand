<script lang="ts">
	import ReleaseHead from "./release-head.svelte";
	import ReleaseNotes from "./release-notes.svelte";
	import type { ChangeSpots, Release } from "./types.js";

	let {
		release,
		fold = true,
		open = $bindable(),
		level = 3,
		longDate = false,
		spots,
		full,
		spot = $bindable(null),
	}: {
		release: Release;
		/** Folded to its first change; off shows every change, grouped by kind. */
		fold?: boolean;
		open?: boolean;
		level?: 2 | 3;
		/** Date text like "Nov 3, 2026". */
		longDate?: boolean;
		spots?: ChangeSpots;
		full?: Release;
		spot?: string | null;
	} = $props();
</script>

<ReleaseHead {release} {level} {longDate} />
{#if release.title}<p class="mt-3 text-[1.375rem] leading-snug font-medium tracking-[-0.02em] text-balance text-foreground md:text-[1.625rem]">{release.title}</p>{/if}
<ReleaseNotes {release} variant={fold ? "summary" : "grouped"} {spots} {full} bind:spot bind:open />
