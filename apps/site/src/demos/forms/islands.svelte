<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ContactFormDemo from "./contact-form.svelte";
	import FeedbackWidgetDemo from "./feedback-widget.svelte";
	import IndexDemo from "./index.svelte";
	import NewsletterFormDemo from "./newsletter-form.svelte";
	import TurnstileDemo from "./turnstile.svelte";

	const demos: Partial<Record<string, Component>> = {
		"contact-form": ContactFormDemo,
		"feedback-widget": FeedbackWidgetDemo,
		"index": IndexDemo,
		"newsletter-form": NewsletterFormDemo,
		"turnstile": TurnstileDemo,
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
