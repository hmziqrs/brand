<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AccordionDemo from "./accordion.svelte";
	import CollapsibleDemo from "./collapsible.svelte";
	import IndexDemo from "./index.svelte";
	import QuestionDemo from "./question.svelte";
	import QuestionsDemo from "./questions.svelte";

	const demos: Partial<Record<string, Component>> = {
		"accordion": AccordionDemo,
		"collapsible": CollapsibleDemo,
		"index": IndexDemo,
		"question": QuestionDemo,
		"questions": QuestionsDemo,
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
