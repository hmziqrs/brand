<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AlertDemo from "./alert.svelte";
	import AnnouncementDemo from "./announcement.svelte";
	import BannerDemo from "./banner.svelte";
	import ConsentBannerDemo from "./consent-banner.svelte";
	import IndexDemo from "./index.svelte";

	const demos: Partial<Record<string, Component>> = {
		"alert": AlertDemo,
		"announcement": AnnouncementDemo,
		"banner": BannerDemo,
		"consent-banner": ConsentBannerDemo,
		"index": IndexDemo,
	};

	let { demo }: { demo: string } = $props();
	let portalTo = $state<HTMLElement>();
	const Demo = $derived(demos[demo]);
</script>

<div bind:this={portalTo} data-portal-target class="contents"></div>
<BitsConfig defaultPortalTo={portalTo}>
	{#if Demo}
		<Demo />
	{/if}
</BitsConfig>
