<script lang="ts">
	import ReleaseHead from "./release-head.svelte";
	import ReleaseNotes from "./release-notes.svelte";
	import type { PastReleasesProps } from "@hmziq/brand-core/props";

	let {
		release,
		fold = true,
		open = $bindable(false),
		level = 3,
		longDate = false,
		spots,
		full,
		spot = $bindable(null),
	}: PastReleasesProps & {
		open?: boolean;
		spot?: string | null;
	} = $props();
</script>

<ReleaseHead {release} {level} {longDate} />
{#if release.title}<p class="mt-3 text-xl leading-snug font-medium tracking-[-0.02em] text-balance text-foreground md:text-2xl">{release.title}</p>{/if}
<ReleaseNotes {release} variant={fold ? "summary" : "grouped"} {spots} {full} bind:spot bind:open />
