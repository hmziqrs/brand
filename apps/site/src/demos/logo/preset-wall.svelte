<script lang="ts">
	import Mark from "@hmziqrs/brand-svelte/components/mark.svelte";
	import Wordmark from "@hmziqrs/brand-svelte/components/wordmark.svelte";
	import type { LogoLook } from "@hmziqrs/brand-core/logo";

	const wave: Partial<LogoLook> = { textMove: "wave", squareMove: "bounce", squareRest: 3 };
	const presets: { name: string; note: string; look: Partial<LogoLook> }[] = [
		{ name: "Pulse", note: "The square grows a little and back.", look: { squareMove: "pulse" } },
		{ name: "Ripple", note: "Outlines of the square spread out and fade.", look: { squareMove: "ripple", squareSeconds: 1.8, squareRest: 1.4, squareAmount: 0.55 } },
		{ name: "Cursor", note: "The square is a bar that blinks.", look: { shape: "bar", squareMove: "blink", squareSeconds: 1.1, squareRest: 0 } },
		{ name: "Typewriter", note: "The name types itself, the cursor blinks.", look: { shape: "bar", squareMove: "blink", squareSeconds: 1, squareRest: 0, textMove: "type", textSeconds: 1.4, textRest: 4 } },
		{ name: "Shimmer", note: "Light crosses the letters and the tile.", look: { textMove: "shimmer", surfaceMove: "shimmer" } },
		{ name: "Wave", note: "The letters rise one after another; the square hops.", look: wave },
		{ name: "Dot", note: "A round dot instead of the square.", look: { shape: "dot", size: 0.3, markSize: 0.26 } },
		{ name: "On a plate", note: "The wordmark on a tile of its own.", look: { plate: "foreground", color: "background", surfaceMove: "shimmer" } },
		{ name: "Orange tile", note: "The mark on orange.", look: { tile: "mark-square", symbol: "on-brand", markSquare: "on-brand" } },
	];
</script>

<div class="flex flex-col gap-12">
	{#each presets as p, i (i)}
		<div class="flex flex-col gap-3">
			<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
				<Wordmark name="freeoxide" look={p.look} class="text-title" />
				<Mark symbol="Fx" size={44} look={p.look} />
			</div>
			<p class="text-sm text-muted-foreground">{p.name}: {p.note}</p>
		</div>
	{/each}
	<div class="flex flex-col gap-3">
		<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
			<Wordmark name="freeoxide" look={wave} paused class="text-title" />
			<Mark symbol="Fx" size={44} look={wave} paused />
		</div>
		<p class="text-sm text-muted-foreground">Wave, paused: a moving look held still where it is.</p>
	</div>
</div>
