<script lang="ts">
	import Marquee from "@hmziqrs/brand-svelte/components/marquee.svelte";
	import type { MarqueeItem } from "@hmziqrs/brand-core/data";

	const items: MarqueeItem[] = [
		{ label: "Design", letter: "D" },
		{ label: "Build", letter: "B" },
		{ label: "Test", letter: "T" },
		{ label: "Ship", letter: "S" },
	];
</script>

<Marquee label="Workflow steps" {items} />
