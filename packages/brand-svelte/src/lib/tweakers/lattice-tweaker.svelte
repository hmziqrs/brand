<script lang="ts">
	import { untrack } from "svelte";
	import { siGithub } from "@hmziqrs/brand-core/brand-icons";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import Rings from "$brand/components/rings.svelte";
	import Scene from "$brand/components/scene.svelte";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import Hero from "$brand/blocks/site/hero.svelte";
	import HeroNote from "$brand/blocks/site/hero-note.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { latticeDefaults, latticeModel, type LatticeSettings } from "@hmziqrs/brand-core/motion/scenes/lattice";
	import { loadSaved, onSaved, save, within } from "./saved";
	import { latticeSketch } from "./lattice-sketch";
	import Tweaker, { Choice, Group, Looks, Setting } from "./tweaker-parts.svelte";

	type Key = keyof LatticeSettings;

	const ranges: Record<Key, { min: number; max: number; step: number }> = {
		atoms: { min: 1.2, max: 4, step: 0.1 },
		spacing: { min: 0.6, max: 2, step: 0.05 },
		iron: { min: 0.02, max: 0.25, step: 0.005 },
		oxygen: { min: 0, max: 0.2, step: 0.005 },
		oxygenTone: { min: 0.1, max: 1, step: 0.05 },
		bonds: { min: 0, max: 3, step: 0.25 },
		bondTone: { min: 0.05, max: 0.8, step: 0.01 },
		cell: { min: 0, max: 3, step: 0.25 },
		cellTone: { min: 0.1, max: 1, step: 0.01 },
		cellBack: { min: 0, max: 0.6, step: 0.01 },
		fade: { min: 0, max: 1.5, step: 0.05 },
		turn: { min: 0, max: 300, step: 5 },
		tilt: { min: 0, max: 60, step: 1 },
	};

	const presets: { name: string; note: string; settings: Partial<LatticeSettings> }[] = [
		{ name: "Brand default", note: "The lattice as the kit ships it.", settings: {} },
		{ name: "Fewer atoms", note: "A smaller ball.", settings: { atoms: 2, iron: 0.085, oxygen: 0.045 } },
		{ name: "Smaller atoms", note: "Same ball, smaller dots.", settings: { iron: 0.07, oxygen: 0.035 } },
		{ name: "More room", note: "Atoms further apart.", settings: { atoms: 2.2, spacing: 1.4, iron: 0.08, oxygen: 0.04 } },
		{ name: "Iron only", note: "No oxygen and no bonds: orange dots in the cell.", settings: { oxygen: 0, bonds: 0 } },
	];

	const STORE = "brand-lattice-tweaks";

	const size = (v: number) => (v === 0 ? "Hidden" : v.toFixed(3));
	const px = (v: number) => (v === 0 ? "Hidden" : `${v} px`);
	const percent = (v: number) => `${Math.round(v * 100)}%`;
	const times = (v: number) => `${Number(v.toFixed(2))}×`;
	const seconds = (v: number) => (v >= 60 ? `${Number((v / 60).toFixed(1))} min` : `${v} s`);

	const code = `<script>
  import Rings from "@hmziqrs/brand-svelte/components/rings.svelte";
  import Scene from "@hmziqrs/brand-svelte/components/scene.svelte";
  import settings from "./lattice.json";
<\/script>

<Scene kind="lattice" seed="acme" settings={settings.lattice} class="aspect-[520/440] w-full">
  {#snippet fallback()}
    <Rings seed="acme" />
  {/snippet}
</Scene>`;

	let s = $state(loadSaved(STORE, latticeDefaults, fromPasted));
	let lastTurn = $state(untrack(() => s.turn || latticeDefaults.turn));
	let mode = $state<"dark" | "light">("dark");
	let view = $state<"lattice" | "hero">("lattice");

	$effect(() => save(STORE, s));
	$effect(() => onSaved(STORE, (value) => {
		const next = fromPasted(value);
		if (typeof next !== "string") s = next;
	}));

	function set(patch: Partial<LatticeSettings>) {
		s = { ...s, ...patch };
	}

	const counts = $derived.by(() => latticeModel(s));
	const current = $derived(JSON.stringify(s));
	const items = $derived(
		presets.map((p) => ({
			name: p.name,
			note: p.note,
			active: current === JSON.stringify({ ...latticeDefaults, ...p.settings }),
			pick: () => (s = { ...latticeDefaults, ...p.settings }),
		})),
	);
	const settingsOf = (name: string) => ({ ...latticeDefaults, ...presets.find((p) => p.name === name)?.settings });

	function fromPasted(pasted: unknown): LatticeSettings | string {
		const source = (pasted as { lattice?: unknown })?.lattice ?? pasted;
		if (!source || typeof source !== "object") return "Those aren't lattice settings. Paste what the lattice tweaker's Settings tab gives you.";
		const next: Partial<LatticeSettings> = {};
		for (const key of Object.keys(ranges) as Key[]) {
			const value = within((source as Record<string, unknown>)[key], ranges[key].min, ranges[key].max);
			if (value !== undefined) next[key] = value;
		}
		if (!Object.keys(next).length) return "None of those settings belong to the lattice. Paste what the lattice tweaker's Settings tab gives you.";
		return { ...latticeDefaults, ...next };
	}

	function load(pasted: unknown): string | undefined {
		const next = fromPasted(pasted);
		if (typeof next === "string") return next;
		s = next;
		if (next.turn) lastTurn = next.turn;
		return undefined;
	}

	function slider(key: Key, label: string, format: (v: number) => string) {
		const { min, max, step } = ranges[key];
		return { label, value: s[key], min, max, step, format, onChange: (v: number) => set({ [key]: v }) };
	}
</script>

{#snippet scene(className: string)}
	{#key mode}
		<Scene kind="lattice" seed="acme" settings={s} class={className}>
			{#snippet fallback()}
				<Rings seed="acme" />
			{/snippet}
		</Scene>
	{/key}
{/snippet}

{#snippet toolbar()}
	<TabStrip variant="segmented" driver="pressed"
		label="Show"
		items={[
			{ value: "lattice", label: "Just the lattice" },
			{ value: "hero", label: "In the hero" },
		]}
		value={view}
		onvaluechange={(v) => (view = v as "lattice" | "hero")}
	/>
	<TabStrip variant="segmented" driver="pressed"
		label="Mode"
		items={[
			{ value: "dark", label: "Dark" },
			{ value: "light", label: "Light" },
		]}
		value={mode}
		onvaluechange={(v) => (mode = v as "dark" | "light")}
	/>
{/snippet}

{#snippet stage()}
	{#if view === "lattice"}
		<div class="absolute inset-0 p-3 sm:p-6">{@render scene("size-full")}</div>
	{:else}
		<div class="flex min-h-full items-center py-8">
			<div class="w-full">
				<Hero>
					{#snippet title()}Free Rust tools, finished before they ship.{/snippet}
					{#snippet lede()}Open-source software made by one person. I build the tools I wish existed, test them properly, and give them away.{/snippet}
					{#snippet actions()}
						<Button href="#" size="lg" class="px-6">Browse the projects</Button>
						<Button href="#" size="lg" variant="outline" class="px-6">
							<BrandIcon icon={siGithub} data-icon="inline-start" />
							View on GitHub
						</Button>
					{/snippet}
					{#snippet note()}<HeroNote>Free and open source. MIT or Apache-2.0.</HeroNote>{/snippet}
					{#snippet aside()}{@render scene("aspect-[520/440] w-full")}{/snippet}
				</Hero>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet foot()}
	<p class="tabular-nums">{counts.iron.length} iron atoms, {s.oxygen > 0 ? counts.oxygen.length : 0} oxygen atoms and {s.bonds > 0 ? counts.bonds.length / 6 : 0} bonds.</p>
{/snippet}

{#snippet atomsGroup()}
	{@render Setting(slider("atoms", "Atoms", () => `${counts.iron.length + counts.oxygen.length}`))}
	{@render Setting(slider("spacing", "Spacing", times))}
	{@render Setting(slider("iron", "Iron size", size))}
	{@render Setting(slider("oxygen", "Oxygen size", size))}
	{@render Setting(slider("oxygenTone", "Oxygen strength", percent))}
{/snippet}

{#snippet linesGroup()}
	{@render Setting(slider("bonds", "Bond thickness", px))}
	{@render Setting(slider("bondTone", "Bond strength", percent))}
	{@render Setting(slider("cell", "Cell outline", px))}
	{@render Setting(slider("cellTone", "Near edges", percent))}
	{@render Setting(slider("cellBack", "Far edges", (v) => (v === 0 ? "Hidden" : percent(v))))}
	{@render Setting(slider("fade", "Far side fades", percent))}
{/snippet}

{#snippet movementGroup()}
	{@render Choice({
		label: "Movement",
		value: s.turn > 0 ? "turns" : "still",
		options: [
			{ value: "turns", label: "Turns" },
			{ value: "still", label: "Still" },
		],
		onChange: (v) => {
			if (v === "still") lastTurn = s.turn || lastTurn;
			set({ turn: v === "still" ? 0 : lastTurn });
		},
	})}
	{#if s.turn > 0}
		{@render Setting({ label: "One turn takes", value: s.turn, min: 20, max: ranges.turn.max, step: ranges.turn.step, format: seconds, onChange: (v) => set({ turn: v }) })}
	{/if}
	{@render Setting(slider("tilt", "Tilt", (v) => `${v}°`))}
{/snippet}

{#snippet picture(name: string)}
	{const settings = $derived(settingsOf(name))}
	{const sketch = $derived(latticeSketch(settings))}
	<svg viewBox={sketch.viewBox} class="h-full w-auto py-2" fill="none" stroke-linecap="round">
		{#if settings.bonds > 0}<path d={sketch.bonds} stroke="var(--foreground)" stroke-width="0.03" opacity={settings.bondTone} />{/if}
		{#each [{ side: "far", opacity: 0.4 }, { side: "near", opacity: 1 }] as const as layer (layer.side)}
			<g opacity={layer.opacity}>
				{#if settings.oxygen > 0}<path d={sketch.oxygen[layer.side]} stroke="var(--muted-foreground)" stroke-width={(settings.oxygen * 2) / settings.spacing} />{/if}
				<path d={sketch.iron[layer.side]} stroke="var(--primary)" stroke-width={(settings.iron * 2) / settings.spacing} />
			</g>
		{/each}
	</svg>
{/snippet}

{#snippet looks()}
	{@render Looks({ items, picture })}
{/snippet}

<Tweaker
	name="lattice"
	settings={{ lattice: s }}
	{code}
	onLoad={load}
	onReset={() => (s = latticeDefaults)}
	open={["Atoms", "Lines"]}
	stageClass={mode}
	{toolbar}
	{stage}
	{foot}
	{looks}
>
	{@render Group({ title: "Atoms", note: "Iron is orange, oxygen is grey.", children: atomsGroup })}
	{@render Group({ title: "Lines", note: "Bonds join each oxygen to its nearest iron. The cell is the football shape around the atoms.", children: linesGroup })}
	{@render Group({ title: "Movement", children: movementGroup })}
</Tweaker>
