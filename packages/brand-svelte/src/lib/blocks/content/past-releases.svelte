<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import ReleaseHead from "./release-head.svelte";
	import ReleaseNotes from "./release-notes.svelte";
	import type { PastReleasesProps } from "@hmziqrs/brand-core/props";

	let {
		release,
		fold = true,
		collapsible = false,
		open = $bindable(false),
		level = 3,
		longDate = false,
		anchor = false,
		spots,
		full,
		spot = $bindable(null), class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & PastReleasesProps & {
		open?: boolean;
		spot?: string | null;
		class?: string;
	} = $props();
</script>

<div {...rest} data-slot="past-releases" class={className}>
	<ReleaseHead {release} {level} {longDate} {anchor} />
{#if release.title}<p class="mt-3 text-xl font-medium text-balance text-foreground">{release.title}</p>{/if}
<ReleaseNotes {release} variant={fold ? "summary" : "grouped"} {collapsible} {spots} {full} bind:spot bind:open />
</div>