<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ContextMenuDemo from "./context-menu.svelte";
	import DropdownMenuDemo from "./dropdown-menu.svelte";
	import IndexDemo from "./index.svelte";
	import MenubarDemo from "./menubar.svelte";
	import NavigationMenuDemo from "./navigation-menu.svelte";
	import RowActionsDemo from "./row-actions.svelte";

	const demos: Partial<Record<string, Component>> = {
		"context-menu": ContextMenuDemo,
		"dropdown-menu": DropdownMenuDemo,
		"index": IndexDemo,
		"menubar": MenubarDemo,
		"navigation-menu": NavigationMenuDemo,
		"row-actions": RowActionsDemo,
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
