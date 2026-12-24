<script lang="ts">
	import { brandSite } from "$brand/site.js";
	import Pause from "@lucide/svelte/icons/pause";
	import Play from "@lucide/svelte/icons/play";
	import { siGithub } from "@hmziqrs/brand-core/brand-icons";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import Rings from "$brand/components/rings.svelte";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import Hero from "$brand/blocks/site/hero.svelte";
	import HeroNote from "$brand/blocks/site/hero-note.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import * as Select from "$brand/ui/select/index.js";
	import {
		motionDefaults,
		ringPresets,
		type GrayMotion,
		type BrandMotion,
		type RingMotion,
		type RingPreset,
	} from "@hmziqrs/brand-core/motion/rings";
	import { loadSaved, onSaved, save, within } from "./saved.js";
	import Tweaker, { Choice, Group, Looks, Setting } from "./tweaker-parts.svelte";

	type BrandKind = BrandMotion["kind"];
	type GrayKind = GrayMotion["kind"];

	type Tweaks = {
		brand: BrandKind;
		gray: GrayKind;
		turn: { seconds: number; reverse: boolean };
		breathe: { seconds: number; grow: number };
		orbit: { seconds: number; reverse: boolean };
		ripple: { every: number; cross: number; glow: number; strength: number; inward: boolean };
		dial: { rings: number; step: number; seconds: number };
		grayTurn: { seconds: number; reverse: boolean };
	};

	const start: Tweaks = {
		brand: "turn",
		gray: "ripple",
		turn: { ...motionDefaults.brand.turn },
		breathe: { ...motionDefaults.brand.breathe },
		orbit: { ...motionDefaults.brand.orbit },
		ripple: { ...motionDefaults.gray.ripple },
		dial: { ...motionDefaults.gray.dial },
		grayTurn: { ...motionDefaults.gray.turn },
	};

	const presets: { id: RingPreset; name: string; note: string }[] = [
		{ id: "ripple-turn", name: "Turn and ripple", note: "The brand ring turns while light crosses the gray rings." },
		{ id: "turn", name: "Turn", note: "The brand ring turns. The gray rings stay still." },
		{ id: "breathe", name: "Breathe", note: "The brand ring grows a little and back." },
		{ id: "orbit", name: "Orbit", note: "The dot goes round the brand ring." },
		{ id: "pair", name: "Two turn", note: "The brand ring and one gray ring turn." },
		{ id: "dial", name: "One at a time", note: "Gray rings turn a step, one after another." },
		{ id: "ripple", name: "Ripple", note: "Light crosses the gray rings, wave after wave." },
		{ id: "still", name: "Still", note: "Nothing moves." },
	];

	function toMotion(t: Tweaks): RingMotion {
		const brand: BrandMotion | undefined = t.brand === "still" ? undefined : { kind: t.brand, ...t[t.brand] };
		const gray: GrayMotion | undefined = t.gray === "still" ? undefined : { kind: t.gray, ...(t.gray === "turn" ? t.grayTurn : t[t.gray]) };
		return { brand, gray };
	}

	const ranges = {
		turn: { seconds: { min: 20, max: 300, step: 5 } },
		breathe: { seconds: { min: 2, max: 20, step: 0.5 }, grow: { min: 0.02, max: 0.25, step: 0.01 } },
		orbit: { seconds: { min: 8, max: 120, step: 1 } },
		ripple: { every: { min: 3, max: 30, step: 0.5 }, cross: { min: 0.2, max: 6, step: 0.1 }, glow: { min: 0.2, max: 4, step: 0.1 }, strength: { min: 0.3, max: 1, step: 0.05 } },
		dial: { rings: { min: 1, max: 8, step: 1 }, step: { min: 5, max: 60, step: 1 }, seconds: { min: 2, max: 12, step: 0.5 } },
		grayTurn: { seconds: { min: 40, max: 400, step: 5 } },
	};

	const brandKinds = ["still", "turn", "breathe", "orbit"] as const;
	const grayKinds = ["still", "ripple", "dial", "turn"] as const;

	const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
	const record = (value: unknown) => (isRecord(value) ? value : {});

	function motionOf(pasted: unknown): Record<string, unknown> | undefined {
		const named = record(record(pasted).rings).motion ?? record(pasted).motion;
		if (isRecord(named) && !Object.keys(named).length) return named;
		const motion = named ?? pasted;
		return isRecord(motion) && ("brand" in motion || "orange" in motion || "gray" in motion) ? motion : undefined;
	}

	function brandKindOf(value: Record<string, unknown> | undefined): BrandKind | undefined {
		if (!value) return undefined;
		return brandKinds.includes(value.kind as BrandKind) ? (value.kind as BrandKind) : undefined;
	}

	function grayKindOf(value: Record<string, unknown> | undefined): GrayKind | undefined {
		if (!value) return undefined;
		return grayKinds.includes(value.kind as GrayKind) ? (value.kind as GrayKind) : undefined;
	}

	function take<K extends keyof typeof ranges>(current: Tweaks, key: K, from: Record<string, unknown>): Tweaks[K] {
		const into = { ...current[key] } as Record<string, unknown>;
		for (const [field, range] of Object.entries(ranges[key])) {
			const value = within(from[field], range.min, range.max);
			if (value !== undefined) into[field] = value;
		}
		if (typeof from.reverse === "boolean" && "reverse" in into) into.reverse = from.reverse;
		if (typeof from.inward === "boolean" && "inward" in into) into.inward = from.inward;
		return into as Tweaks[K];
	}

	function fromPasted(pasted: unknown, current: Tweaks): Tweaks | string {
		const motion = motionOf(pasted);
		if (!motion) return "Those aren't ring settings. Paste what the ring tweaker's Settings tab gives you.";
		const next: Tweaks = { ...current, brand: "still", gray: "still" };
		const brand = (motion.brand ?? motion.orange) as Record<string, unknown> | undefined;
		const brandInput = brand ?? {};
		const brandKind = brandKindOf(brand);
		if (brandKind) {
			next.brand = brandKind;
			if (brandKind !== "still") (next as Record<string, unknown>)[brandKind] = take(current, brandKind, brandInput);
		}
		const gray = motion.gray as Record<string, unknown> | undefined;
		const grayInput = gray ?? {};
		const grayKind = grayKindOf(gray);
		if (grayKind) {
			next.gray = grayKind;
			if (grayKind === "turn") next.grayTurn = take(current, "grayTurn", grayInput);
			else if (grayKind !== "still") (next as Record<string, unknown>)[grayKind] = take(current, grayKind, grayInput);
		}
		return next;
	}

	function fromSaved(saved: unknown): Tweaks {
		const from = record(saved);
		const next: Record<string, unknown> = { ...start };
		for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) next[key] = take(start, key, record(from[key]));
		next.brand = brandKinds.find((kind) => kind === from.brand) ?? start.brand;
		next.gray = grayKinds.find((kind) => kind === from.gray) ?? start.gray;
		return next as Tweaks;
	}

	const STORE = "brand-ring-tweaks";

	const seconds = (v: number) => (v >= 60 ? `${Number((v / 60).toFixed(1))} min` : `${Number(v.toFixed(1))} s`);
	const percent = (v: number) => `${Math.round(v * 100)}%`;

	const directions = [
		{ value: "cw", label: "Clockwise" },
		{ value: "ccw", label: "Anticlockwise" },
	] as const;

	const direction = (reverse: boolean, onChange: (reverse: boolean) => void) => ({
		label: "Direction",
		value: reverse ? "ccw" : "cw",
		options: directions,
		onChange: (v: string) => onChange(v === "ccw"),
	});

	const familyNames = brandSite().family.sites.map((f) => f.name);
	const sites: readonly string[] = familyNames.length ? familyNames.slice(0, 4) : ["acme", "northwind", "globex", "initech"];

	let t = $state(loadSaved(STORE, start, fromSaved));
	let seed = $state<string>(sites[0]);
	let paused = $state(false);
	let mode = $state<"dark" | "light">("dark");
	let view = $state<"rings" | "hero">("rings");

	$effect(() => save(STORE, t));
	$effect(() => onSaved(STORE, (value) => (t = fromSaved(value))));

	function set<K extends keyof Tweaks>(key: K, value: Partial<Tweaks[K]> | Tweaks[K]) {
		t = { ...t, [key]: typeof value === "object" ? { ...(t[key] as object), ...value } : value } as Tweaks;
	}

	function presetOf(id: RingPreset): Tweaks {
		const p: RingMotion = ringPresets[id];
		return { ...start, brand: p.brand?.kind ?? "still", gray: p.gray?.kind ?? "still" };
	}

	function preset(id: RingPreset) {
		t = presetOf(id);
		paused = false;
	}

	const current = $derived(JSON.stringify(t));
	const items = $derived(presets.map(({ id, name, note }) => ({ name, note, active: current === JSON.stringify(presetOf(id)), pick: () => preset(id) })));

	const motion = $derived(toMotion(t));
	const moving = $derived(t.brand !== "still" || t.gray !== "still");
	const code = $derived(`import settings from "./ring-motion.json"\n\n<Rings\n  seed="${seed}"\n  motion={settings.rings.motion}\n/>`);

	function load(pasted: unknown): string | undefined {
		const next = fromPasted(pasted, t);
		if (typeof next === "string") return next;
		t = next;
		paused = false;
		return undefined;
	}
</script>

{#snippet toolbar()}
	<TabStrip variant="segmented" driver="pressed"
		label="Show"
		items={[
			{ value: "rings", label: "Just the rings" },
			{ value: "hero", label: "In the hero" },
		]}
		value={view}
		onvaluechange={(v) => (view = v as "rings" | "hero")}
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
	<Select.Root type="single" value={seed} onValueChange={(v) => { if (v) seed = v; }}>
		<Select.Trigger aria-label="Site">{seed}</Select.Trigger>
		<Select.Content>
			{#each sites as name (name)}<Select.Item value={name} label={name} />{/each}
		</Select.Content>
	</Select.Root>
	{#if moving}
		<Button variant="ghost" size="icon" class="ms-auto" aria-label={paused ? "Play" : "Pause"} title={paused ? "Play" : "Pause"} onclick={() => (paused = !paused)}>
			{#if paused}<Play class="lucide" />{:else}<Pause class="lucide" />{/if}
		</Button>
	{/if}
{/snippet}

{#snippet stage()}
	{#if view === "rings"}
		<Rings {seed} {motion} {paused} class="absolute inset-y-0 end-0 h-full w-auto max-w-none" />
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
					{#snippet aside()}<Rings {seed} {motion} {paused} />{/snippet}
				</Hero>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet foot()}
	<p>Each site gets its own rings, drawn from its name. Visitors who ask for reduced motion see them still.</p>
{/snippet}

{#snippet brandSettings()}
	{@render Choice({
		label: "Movement",
		value: t.brand,
		options: [
			{ value: "still", label: "Still" },
			{ value: "turn", label: "Turns" },
			{ value: "breathe", label: "Breathes" },
			{ value: "orbit", label: "Dot goes round" },
		],
		onChange: (v) => set("brand", v as BrandKind),
	})}
	{#if t.brand === "turn"}
		{@render Setting({ label: "One turn takes", value: t.turn.seconds, ...ranges.turn.seconds, format: seconds, onChange: (v) => set("turn", { seconds: v }) })}
		{@render Choice(direction(t.turn.reverse, (reverse) => set("turn", { reverse })))}
	{/if}
	{#if t.brand === "breathe"}
		{@render Setting({ label: "Growing takes", value: t.breathe.seconds, ...ranges.breathe.seconds, format: seconds, onChange: (v) => set("breathe", { seconds: v }) })}
		{@render Setting({ label: "Grows by", value: t.breathe.grow, ...ranges.breathe.grow, format: percent, onChange: (v) => set("breathe", { grow: v }) })}
	{/if}
	{#if t.brand === "orbit"}
		{@render Setting({ label: "One lap takes", value: t.orbit.seconds, ...ranges.orbit.seconds, format: seconds, onChange: (v) => set("orbit", { seconds: v }) })}
		{@render Choice(direction(t.orbit.reverse, (reverse) => set("orbit", { reverse })))}
	{/if}
{/snippet}

{#snippet graySettings()}
	{@render Choice({
		label: "Movement",
		value: t.gray,
		options: [
			{ value: "still", label: "Still" },
			{ value: "ripple", label: "Ripple" },
			{ value: "dial", label: "One at a time" },
			{ value: "turn", label: "One turns" },
		],
		onChange: (v) => set("gray", v as GrayKind),
	})}
	{#if t.gray === "ripple"}
		{@render Setting({ label: "A wave every", value: t.ripple.every, ...ranges.ripple.every, format: seconds, onChange: (v) => set("ripple", { every: v }) })}
		{@render Setting({ label: "Crosses in", value: t.ripple.cross, ...ranges.ripple.cross, format: seconds, onChange: (v) => set("ripple", { cross: v }) })}
		{@render Setting({ label: "Stays lit for", value: t.ripple.glow, ...ranges.ripple.glow, format: seconds, onChange: (v) => set("ripple", { glow: v }) })}
		{@render Setting({ label: "Brightness", value: t.ripple.strength, ...ranges.ripple.strength, format: percent, onChange: (v) => set("ripple", { strength: v }) })}
		{@render Choice({
			label: "Direction",
			value: t.ripple.inward ? "in" : "out",
			options: [
				{ value: "out", label: "Inside out" },
				{ value: "in", label: "Outside in" },
			],
			onChange: (v) => set("ripple", { inward: v === "in" }),
		})}
	{/if}
	{#if t.gray === "dial"}
		{@render Setting({ label: "Rings moving", value: t.dial.rings, ...ranges.dial.rings, format: (v) => `${v}`, onChange: (v) => set("dial", { rings: v }) })}
		{@render Setting({ label: "Turns by", value: t.dial.step, ...ranges.dial.step, format: (v) => `${v}°`, onChange: (v) => set("dial", { step: v }) })}
		{@render Setting({ label: "Every", value: t.dial.seconds, ...ranges.dial.seconds, format: seconds, onChange: (v) => set("dial", { seconds: v }) })}
	{/if}
	{#if t.gray === "turn"}
		{@render Setting({ label: "One turn takes", value: t.grayTurn.seconds, ...ranges.grayTurn.seconds, format: seconds, onChange: (v) => set("grayTurn", { seconds: v }) })}
		{@render Choice(direction(t.grayTurn.reverse, (reverse) => set("grayTurn", { reverse })))}
	{/if}
{/snippet}

{#snippet looks()}
	{@render Looks({ items })}
{/snippet}

<Tweaker
	name="ring-motion"
	settings={{ rings: { motion } }}
	{code}
	onLoad={load}
	onReset={() => preset("ripple-turn")}
	open={["Brand ring", "Gray rings"]}
	stageClass={mode}
	{toolbar}
	{stage}
	{foot}
	{looks}
>
	{@render Group({ title: "Brand ring", note: "It has a dot at its end, so any movement shows clearly.", children: brandSettings })}
	{@render Group({ title: "Gray rings", note: "They have no dot, so light shows better than movement.", children: graySettings })}
</Tweaker>
