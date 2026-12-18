<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AttachmentDemo from "./attachment.svelte";
	import BubbleDemo from "./bubble.svelte";
	import IndexDemo from "./index.svelte";
	import MessageDemo from "./message.svelte";
	import MessageScrollerDemo from "./message-scroller.svelte";
	import QuestionnaireDemo from "./questionnaire.svelte";
	import UiMarkerDemo from "./ui-marker.svelte";

	const demos: Partial<Record<string, Component>> = {
		"attachment": AttachmentDemo,
		"bubble": BubbleDemo,
		"index": IndexDemo,
		"message": MessageDemo,
		"message-scroller": MessageScrollerDemo,
		"questionnaire": QuestionnaireDemo,
		"ui-marker": UiMarkerDemo,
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
