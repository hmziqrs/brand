<script lang="ts">
	import LiveBentoCard from "@hmziqrs/brand-svelte/components/live-bento-card.svelte";
	import type { LiveBentoScene } from "@hmziqrs/brand-core/live-carousel";

	const items: LiveBentoScene[] = [
		{ id: "design", type: "text", title: "Design", body: "Pick colours, type and spacing once, then reuse them on every page." },
		{ id: "build", type: "text", title: "Build", body: "Compose pieces from the roster instead of writing new markup." },
		{ id: "ship", type: "text", title: "Ship", body: "Check the props table and the examples before each release." },
	];
</script>

<LiveBentoCard label="Workflow" {items} />
