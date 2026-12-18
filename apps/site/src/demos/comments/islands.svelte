<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CommentComposerDemo from "./comment-composer.svelte";
	import CommentListDemo from "./comment-list.svelte";
	import CommentThreadDemo from "./comment-thread.svelte";
	import IndexDemo from "./index.svelte";

	const demos: Partial<Record<string, Component>> = {
		"comment-composer": CommentComposerDemo,
		"comment-list": CommentListDemo,
		"comment-thread": CommentThreadDemo,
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
