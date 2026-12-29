<script lang="ts">
	import type { Component } from "svelte";

	const templateLoaders: Record<string, () => Promise<{ default: unknown }>> = {
		"groundwork-board": () => import("#templates/groundwork-board.svelte"),
		"groundwork-explorer": () => import("#templates/groundwork-explorer.svelte"),
		"hookline-delivery": () => import("#templates/hookline-delivery.svelte"),
		"openslot-booking": () => import("#templates/openslot-booking.svelte"),
		"openslot-timezones": () => import("#templates/openslot-timezones.svelte"),
		"oxiwake-switch": () => import("#templates/oxiwake-switch.svelte"),
		"parley-channels": () => import("#templates/parley-channels.svelte"),
		"parley-chat": () => import("#templates/parley-chat.svelte"),
		"sightline-dashboard": () => import("#templates/sightline-dashboard.svelte"),
		"system-overview": () => import("#templates/system-overview.svelte"),
		"tunnel-share": () => import("#templates/tunnel-share.svelte"),
	};

	let { name }: { name: string } = $props();
	const loader = $derived(templateLoaders[name]);
</script>

{#if loader}
	{#await loader() then mod}
		{@const Template = mod.default as Component}
		<Template />
	{/await}
{/if}
