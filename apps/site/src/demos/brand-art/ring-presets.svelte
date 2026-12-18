<script lang="ts">
	import Rings from "@hmziqrs/brand-svelte/components/rings.svelte";
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";
	import type { RingPreset } from "@hmziqrs/brand-core/motion/rings";

	const presets: { preset: RingPreset; name: string; note: string }[] = [
  { preset: "still", name: "Still", note: "The rings as they are today, to compare against." },
  { preset: "ripple-turn", name: "Ripple + orange turn", note: "The gray rings light up one after another while the orange ring turns." },
  { preset: "turn", name: "Orange turns", note: "Only the orange ring turns, once every two minutes. Its dot goes with it." },
  { preset: "breathe", name: "Orange breathes", note: "The orange arc grows a little longer and back, every eight seconds." },
  { preset: "orbit", name: "Dot goes round", note: "The orange arc stays put. Its dot travels round the ring every 40 seconds." },
  { preset: "pair", name: "Two turn", note: "The orange ring and one gray ring turn slowly, opposite ways." },
  { preset: "dial", name: "One at a time", note: "Four gray rings take turns: one turns a short step, rests, and later turns back." },
  { preset: "ripple", name: "Ripple", note: "Nothing moves. Every ten seconds the gray rings light up one after another, inside to out." },
];
	const sites = ["freeoxide", "hmziq", "gpui-query", "claude-multi"] as const;
	let seed = $state<string>("freeoxide");
</script>

<div class="flex max-w-5xl flex-col gap-8">
	<TabStrip variant="segmented" driver="pressed" label="Site" items={sites.map((s) => ({ value: s, label: s }))} value={seed} onvaluechange={(v) => (seed = v)} />
	<div class="grid gap-x-12 gap-y-12 sm:grid-cols-2">
		{#each presets as p (p.preset)}
			<figure class="flex flex-col gap-4">
				<Rings {seed} motion={p.preset} label={`Rings drawn from “${seed}”: ${p.name}`} />
				<figcaption class="text-sm">
					<span class="font-medium">{p.name}</span> <span class="text-muted-foreground">{p.note}</span>
				</figcaption>
			</figure>
		{/each}
	</div>
</div>
