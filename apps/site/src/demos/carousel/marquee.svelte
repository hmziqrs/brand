<script lang="ts">
	import Marquee from "@hmziqrs/brand-svelte/components/marquee.svelte";
	import type { MarqueeItem } from "@hmziqrs/brand-core/data";

	const items: MarqueeItem[] = [
		{ label: "Carousel", letter: "C", href: "#carousel" },
		{ label: "Marquee", letter: "M", href: "#marquee" },
		{ label: "LiveBentoCard", letter: "L", href: "#live-bento-card" },
	];
</script>

<Marquee label="Sections of this page" {items} speed={30} />
