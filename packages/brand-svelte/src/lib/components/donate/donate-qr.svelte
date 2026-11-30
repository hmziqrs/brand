<!-- The address as a QR code in the text color, the coin's logo in a hole in the middle. `paper` fills the hole. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import BrandIcon from "../brand-icon.svelte";
	import { qrPath } from "../crypto-donate.svelte.js";

	let { value, icon, label, paper = "var(--background)", class: className }: { value: string; icon: { path: string }; label: string; paper?: string; class?: string } = $props();

	const qr = $derived(qrPath(value));
	const hole = $derived(Math.round(qr.size * 0.26));
</script>

<div data-slot="donate-qr" class={cn("relative aspect-square", className)}>
	<svg viewBox="-1 -1 {qr.size + 2} {qr.size + 2}" shape-rendering="crispEdges" role="img" aria-label={label} class="size-full">
		<path d={qr.d} fill="currentColor" />
		<rect x={(qr.size - hole) / 2} y={(qr.size - hole) / 2} width={hole} height={hole} rx="1.5" fill={paper} />
	</svg>
	<span class="absolute inset-0 grid place-items-center"><BrandIcon {icon} class="size-[16%]" /></span>
</div>
