<script lang="ts">
	import ReleaseHead from "./release-head.svelte";
	import ReleaseNotes from "./release-notes.svelte";
	import type { PastReleasesProps } from "@hmziqrs/brand-core/props";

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
{#if release.title}<p class="mt-3 text-xl font-medium text-balance text-foreground">{release.title}</p>{/if}
<ReleaseNotes {release} variant={fold ? "summary" : "grouped"} {spots} {full} bind:spot bind:open />