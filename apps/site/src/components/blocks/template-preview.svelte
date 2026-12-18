<script lang="ts">
	import Groundworkboard from "$brand/templates/groundwork-board.svelte";
	import Groundworkexplorer from "$brand/templates/groundwork-explorer.svelte";
	import Hooklinedelivery from "$brand/templates/hookline-delivery.svelte";
	import Openslotbooking from "$brand/templates/openslot-booking.svelte";
	import Openslottimezones from "$brand/templates/openslot-timezones.svelte";
	import Oxiwakeswitch from "$brand/templates/oxiwake-switch.svelte";
	import Parleychannels from "$brand/templates/parley-channels.svelte";
	import Parleychat from "$brand/templates/parley-chat.svelte";
	import Sightlinedashboard from "$brand/templates/sightline-dashboard.svelte";
	import SystemOverview from "$brand/templates/system-overview.svelte";
	import Tunnelshare from "$brand/templates/tunnel-share.svelte";
	import type { Component } from "svelte";

	let { name }: { name: string } = $props();

	const templates: Partial<Record<string, Component>> = {
		"groundwork-board": Groundworkboard,
		"groundwork-explorer": Groundworkexplorer,
		"hookline-delivery": Hooklinedelivery,
		"openslot-booking": Openslotbooking,
		"openslot-timezones": Openslottimezones,
		"oxiwake-switch": Oxiwakeswitch,
		"parley-channels": Parleychannels,
		"parley-chat": Parleychat,
		"sightline-dashboard": Sightlinedashboard,
		"system-overview": SystemOverview,
		"tunnel-share": Tunnelshare,
	};

	const Template = $derived(templates[name]);
</script>

{#if Template}
	<Template />
{/if}
