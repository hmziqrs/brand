<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AccentTitleDemo from "./accent-title.svelte";
	import AppPageHeaderDemo from "./app-page-header.svelte";
	import DocsTitleDemo from "./docs-title.svelte";
	import HeroTitleDemo from "./hero-title.svelte";
	import IndexDemo from "./index.svelte";
	import NumberedHeadingDemo from "./numbered-heading.svelte";
	import PageIntroDemo from "./page-intro.svelte";
	import PostHeaderDemo from "./post-header.svelte";
	import ResolveTitleDemo from "./resolve-title.svelte";
	import SectionHeadDemo from "./section-head.svelte";

	const demos: Partial<Record<string, Component>> = {
		"accent-title": AccentTitleDemo,
		"app-page-header": AppPageHeaderDemo,
		"docs-title": DocsTitleDemo,
		"hero-title": HeroTitleDemo,
		"index": IndexDemo,
		"numbered-heading": NumberedHeadingDemo,
		"page-intro": PageIntroDemo,
		"post-header": PostHeaderDemo,
		"resolve-title": ResolveTitleDemo,
		"section-head": SectionHeadDemo,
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
