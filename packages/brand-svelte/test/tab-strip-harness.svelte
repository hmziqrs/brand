<script lang="ts">
	import TabStrip from "$brand/components/tab-strip.svelte";
	import Inbox from "@lucide/svelte/icons/inbox";
	import Send from "@lucide/svelte/icons/send";

	let {
		variant = "line",
		driver = "panel",
	}: { variant?: "line" | "segmented"; driver?: "panel" | "route" | "pressed" } = $props();

	const items = [
		{ value: "inbox", label: "Inbox", href: "#inbox", icon: Inbox },
		{ value: "sent", label: "Sent", href: "#sent", icon: Send },
	];
</script>

<TabStrip {variant} {driver} label="Mail folders" {items} value="inbox" />
