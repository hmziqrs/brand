<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import InputDemo from "./input.svelte";
	import InputGroupDemo from "./input-group.svelte";
	import InputOtpDemo from "./input-otp.svelte";
	import PasswordInputDemo from "./password-input.svelte";
	import TextareaDemo from "./textarea.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"input": InputDemo,
		"input-group": InputGroupDemo,
		"input-otp": InputOtpDemo,
		"password-input": PasswordInputDemo,
		"textarea": TextareaDemo,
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
