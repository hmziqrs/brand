<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AskAiBarDemo from "./ask-ai-bar.svelte";
	import BylineDemo from "./byline.svelte";
	import IndexDemo from "./index.svelte";
	import PostMetaDemo from "./post-meta.svelte";
	import ShareBarDemo from "./share-bar.svelte";

	const demos: Partial<Record<string, Component>> = {
		"ask-ai-bar": AskAiBarDemo,
		"byline": BylineDemo,
		"index": IndexDemo,
		"post-meta": PostMetaDemo,
		"share-bar": ShareBarDemo,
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
