<script module lang="ts">
	import { SIGNATURE_BLOCK_CLASS, logoColors, logoDefaults, wearsMaterial, type LogoLook, type MaterialPart, type SquareMove, type SquareShape, type SurfaceMove, type TextMove } from "@hmziqrs/brand-core/logo";
	import { shaderLooks } from "@hmziqrs/brand-core/shaders/catalog";
	import { brandMaterials } from "@hmziqrs/brand-core/shaders/materials";

	type NumberKey = { [K in keyof LogoLook]: LogoLook[K] extends number ? K : never }[keyof LogoLook];

	const ranges: Record<NumberKey, { min: number; max: number; step: number }> = {
		weight: { min: 300, max: 600, step: 25 },
		tracking: { min: -0.08, max: 0.08, step: 0.005 },
		size: { min: 0.12, max: 0.7, step: 0.01 },
		gap: { min: -0.05, max: 0.4, step: 0.01 },
		lift: { min: -0.2, max: 0.6, step: 0.01 },
		markSize: { min: 0.12, max: 0.6, step: 0.01 },
		corner: { min: 0, max: 50, step: 1 },
		symbolSize: { min: 0.25, max: 0.65, step: 0.01 },
		platePad: { min: 0, max: 1, step: 0.05 },
		plateCorner: { min: 0, max: 1, step: 0.05 },
		squareSeconds: { min: 0.2, max: 6, step: 0.1 },
		squareRest: { min: 0, max: 10, step: 0.1 },
		squareAmount: { min: 0.05, max: 1, step: 0.05 },
		textSeconds: { min: 0.3, max: 6, step: 0.1 },
		textRest: { min: 0, max: 10, step: 0.1 },
		textAmount: { min: 0.05, max: 1, step: 0.05 },
		shineWidth: { min: 0.05, max: 0.6, step: 0.01 },
		materialFill: { min: 0, max: 1, step: 0.05 },
		materialEdge: { min: 0, max: 0.2, step: 0.005 },
		materialZoom: { min: 1, max: 4, step: 0.05 },
		materialX: { min: 0, max: 100, step: 1 },
		materialY: { min: 0, max: 100, step: 1 },
		surfaceSeconds: { min: 0.3, max: 6, step: 0.1 },
		surfaceRest: { min: 0, max: 10, step: 0.1 },
		surfaceAmount: { min: 0.05, max: 1, step: 0.05 },
		delay: { min: 0, max: 5, step: 0.1 },
	}

	const shapes: { value: SquareShape; label: string }[] = [
		{ value: "square", label: "Square" },
		{ value: "rounded", label: "Rounded" },
		{ value: "dot", label: "Dot" },
		{ value: "diamond", label: "Diamond" },
		{ value: "bar", label: "Bar" },
		{ value: "none", label: "None" },
	]
	const squareMoves: { value: SquareMove; label: string }[] = [
		{ value: "still", label: "Still" },
		{ value: "pulse", label: "Pulse" },
		{ value: "fade", label: "Fade" },
		{ value: "ripple", label: "Ripple" },
		{ value: "blink", label: "Blink" },
		{ value: "spin", label: "Spin" },
		{ value: "bounce", label: "Bounce" },
	]
	const textMoves: { value: TextMove; label: string }[] = [
		{ value: "still", label: "Still" },
		{ value: "shimmer", label: "Shimmer" },
		{ value: "wave", label: "Wave" },
		{ value: "type", label: "Type" },
	]
	const surfaceMoves: { value: SurfaceMove; label: string }[] = [
		{ value: "still", label: "Still" },
		{ value: "shimmer", label: "Shimmer" },
		{ value: "breathe", label: "Breathe" },
		{ value: "drift", label: "Drift" },
	]
	const materialParts: { value: MaterialPart; label: string }[] = [
		{ value: "both", label: "Both" },
		{ value: "mark", label: "Mark's tile" },
		{ value: "plate", label: "Wordmark's plate" },
	]
	const materialName = (id: string) => shaderLooks.find((m) => m.id === id)?.name ?? id
	const brandFirst = [...brandMaterials, ...shaderLooks.map((m) => m.id).filter((id) => !(brandMaterials as readonly string[]).includes(id))]

	const choices: Partial<Record<keyof LogoLook, readonly string[]>> = {
		shape: shapes.map((s) => s.value),
		squareMove: squareMoves.map((s) => s.value),
		textMove: textMoves.map((s) => s.value),
		surfaceMove: surfaceMoves.map((s) => s.value),
		material: ["none", ...shaderLooks.map((m) => m.id)],
		materialOn: materialParts.map((s) => s.value),
	}

	const colors = logoColors
	const orNone = ["none", ...logoColors] as const
	const noneable: (keyof LogoLook)[] = ["tile", "plate"]

	function logoValue(key: keyof LogoLook, value: unknown): unknown {
		const start = logoDefaults[key]
		if (typeof start === "number") return within(value, ranges[key as NumberKey].min, ranges[key as NumberKey].max)
		if (typeof start === "boolean") return typeof value === "boolean" ? value : undefined
		const choice = choices[key]
		if (choice) return choice.includes(value as string) ? value : undefined
		if (typeof value !== "string") return undefined
		const named = (colors as readonly string[]).includes(value) || (value === "none" && noneable.includes(key))
		return named || CSS.supports("color", value) ? value : undefined
	}

	type Preset = { name: string; note: string; look: Partial<LogoLook> }
	const presets: Preset[] = [
		{ name: "Pulse", note: "The square grows a little and back.", look: { squareMove: "pulse" } },
		{ name: "Ripple", note: "Outlines of the square spread out and fade.", look: { squareMove: "ripple", squareSeconds: 1.8, squareRest: 1.4, squareAmount: 0.55 } },
		{ name: "Cursor", note: "The square is a bar that blinks.", look: { shape: "bar", squareMove: "blink", squareSeconds: 1.1, squareRest: 0 } },
		{ name: "Typewriter", note: "The name types itself, the cursor blinks.", look: { shape: "bar", squareMove: "blink", squareSeconds: 1, squareRest: 0, textMove: "type", textSeconds: 1.4, textRest: 4 } },
		{ name: "Shimmer", note: "Light crosses the letters and the tile.", look: { textMove: "shimmer", surfaceMove: "shimmer" } },
		{ name: "Wave", note: "The letters rise one after another; the square hops.", look: { textMove: "wave", squareMove: "bounce", squareRest: 3 } },
		{ name: "Dot", note: "A round dot instead of the square.", look: { shape: "dot", size: 0.3, markSize: 0.26 } },
		{ name: "On a plate", note: "The wordmark on a tile of its own.", look: { plate: "foreground", color: "background", surfaceMove: "shimmer" } },
		{ name: "Brand tile", note: "The mark on the brand color.", look: { tile: "mark-square", symbol: "on-brand", markSquare: "on-brand" } },
	]
	const materialPresets: Preset[] = [
		{ name: "Copper", note: "Copper tile and plate, dark letters.", look: { material: "copper-sweep", materialOn: "both", color: "on-brand", symbol: "on-brand", markSquare: "on-brand", square: "on-brand", materialZoom: 1.6 } },
		{ name: "Metal rim", note: "The plain tile in a ring of brushed alloy.", look: { material: "brushed-alloy", materialOn: "mark", materialFill: 0, materialEdge: 0.06, corner: 26 } },
		{ name: "Copper frame", note: "A hammered copper border around the tile and the wordmark.", look: { material: "hammered-copper", materialOn: "both", tile: "background", symbol: "foreground", plate: "background", materialFill: 0, materialEdge: 0.05, platePad: 0.4, plateCorner: 0.3 } },
		{ name: "Carbon", note: "Carbon twill under a veil of the page color.", look: { material: "carbon-twill", materialOn: "both", tile: "background", plate: "background", symbol: "foreground", materialFill: 0.6, materialZoom: 2.2, platePad: 0.4 } },
		{ name: "Black ice", note: "The mark in black ice under a veil of the page color, a rim of bare ice.", look: { material: "black-ice", materialOn: "mark", tile: "background", symbol: "foreground", materialFill: 0.45, materialEdge: 0.04, materialZoom: 2 } },
		{ name: "Foil drift", note: "Folded foil sliding slowly under the letters.", look: { material: "folded-foil", materialOn: "both", tile: "background", plate: "background", symbol: "foreground", materialFill: 0.55, materialZoom: 2.4, surfaceMove: "drift", surfaceSeconds: 6, surfaceRest: 0, surfaceAmount: 1 } },
		{ name: "Alloy sheen", note: "A brushed alloy tile, a band of light crossing it.", look: { material: "brushed-alloy", materialOn: "mark", tile: "background", symbol: "foreground", materialFill: 0.7, materialZoom: 1.8, surfaceMove: "shimmer", surfaceAmount: 0.7 } },
	]

	function fromPasted(pasted: unknown): LogoLook | string {
		const source = ((pasted as { logo?: unknown })?.logo ?? pasted) as Record<string, unknown> | null
		if (!source || typeof source !== "object") return "Those aren't logo settings. Paste what the logo tweaker's Settings tab gives you."
		const next: Record<string, unknown> = { ...logoDefaults }
		let found = 0
		for (const key of Object.keys(logoDefaults) as (keyof LogoLook)[]) {
			const taken = logoValue(key, source[key])
			if (taken === undefined) continue
			next[key] = taken
			found++
		}
		return found ? (next as LogoLook) : "None of those settings belong to the logo. Paste what the logo tweaker's Settings tab gives you."
	}

	const STORE = "brand-logo-tweaks"
	const OWN = "own"

	const em = (v: number) => `${Number(v.toFixed(3))} em`
	const seconds = (v: number) => (v === 0 ? "None" : `${Number(v.toFixed(1))} s`)
	const percent = (v: number) => `${Math.round(v * 100)}%`

	type Show = "all" | "wordmark" | "mark" | "header" | "signature"
	type Backdrop = "page" | "gray" | "brand"
</script>

<script lang="ts">
	import Pause from "@lucide/svelte/icons/pause";
	import Play from "@lucide/svelte/icons/play";
	import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
	import { untrack } from "svelte";
	import { brandSite } from "$brand/site.js";
	import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
	import Mark from "$brand/components/mark.svelte";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import Wordmark from "$brand/components/wordmark.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import * as Select from "$brand/ui/select/index.js";
	import { signatureSize } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/brand-utils.js";
	import { loadSaved, onSaved, save, within } from "./saved.js";
	import Tweaker, { Choice, ColorSetting, Group, Looks, Setting, Toggle, row } from "./tweaker-parts.svelte";

	let look = $state(loadSaved(STORE, logoDefaults, fromPasted));
	const config = brandSite();
	const family = config.family.sites.length ? config.family.sites : [{ id: config.id, name: config.wordmark, symbol: config.author?.symbol ?? config.wordmark.slice(0, 2).replace(/^./, (c) => c.toUpperCase()), href: "/", note: "", material: null }];
	let site = $state(family[0].name);
	let name = $state(family[0].name);
	let symbol = $state(family[0].symbol);
	let show = $state<Show>("all");
	let mode = $state<"dark" | "light">("dark");
	let backdrop = $state<Backdrop>("page");
	let paused = $state(false);
	let allMaterials = $state(untrack(() => look.material !== "none" && !(brandMaterials as readonly string[]).includes(look.material)));
	let hovered = $state("");
	const swatch = "min-w-0 overflow-hidden rounded-control border text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary";
	let round = $state(0);

	$effect(() => save(STORE, look));
	$effect(() => onSaved(STORE, (value) => {
		const next = fromPasted(value);
		if (typeof next !== "string") look = next;
	}));

	const set = (patch: Partial<LogoLook>) => (look = { ...look, ...patch });
	const moving = $derived(look.squareMove !== "still" || look.textMove !== "still" || look.surfaceMove !== "still");

	const siteOptions = [...family.map((f) => ({ value: f.name, label: f.name })), { value: OWN, label: "Your own" }];

	function pickSite(value: string) {
		const f = family.find((s) => s.name === value);
		site = value;
		if (f) {
			name = f.name;
			symbol = f.symbol;
		}
	}

	const allLooks: Preset[] = [{ name: "Brand default", note: "The logo as the kit ships it.", look: {} }, ...presets, ...materialPresets];
	const worn = $derived(JSON.stringify(look));
	const toLooks = (list: readonly Preset[]) =>
		list.map((p) => ({
			name: p.name,
			note: p.note,
			active: worn === JSON.stringify({ ...logoDefaults, ...p.look }),
			pick: () => (look = { ...logoDefaults, ...p.look }),
		}));
	const backdrops: { value: Backdrop; label: string }[] = [
		{ value: "page", label: "On the page" },
		{ value: "gray", label: "On a grey band" },
		{ value: "brand", label: "On the brand band" },
	];
	const still: Partial<LogoLook> = { squareMove: "still", textMove: "still", surfaceMove: "still" };
	const thumb = (title: string) => {
		const own = { ...logoDefaults, ...allLooks.find((p) => p.name === title)?.look };
		return hovered === title ? own : { ...own, ...still };
	};

	const slider = (key: NumberKey, label: string, format: (v: number) => string) => ({
		label,
		value: look[key],
		...ranges[key],
		format,
		onChange: (v: number) => set({ [key]: v } as Partial<LogoLook>),
	});
	const color = (key: keyof LogoLook, label: string) => ({
		label,
		value: look[key] as string,
		options: noneable.includes(key) ? orNone : colors,
		onChange: (v: string) => set({ [key]: v } as Partial<LogoLook>),
	});

	const code = $derived(`import settings from "./logo.json"\n\n<Wordmark name="${name}" look={settings.logo} />\n<Mark symbol="${symbol}" size={32} look={settings.logo} />`);

	function load(pasted: unknown) {
		const next = fromPasted(pasted);
		if (typeof next === "string") return next;
		look = next;
		paused = false;
		return undefined;
	}
</script>

{#snippet wordmarkPart(className: string, style?: Record<string, string>, text = name)}
	{#key round}
		<Wordmark name={text || " "} {look} {paused} class={className} {style} />
	{/key}
{/snippet}

{#snippet markPart(size = 20, sym = symbol)}
	{#key round}
		<Mark symbol={sym || " "} {size} {look} {paused} />
	{/key}
{/snippet}

{#snippet wordmarkView()}
	<div class="text-center">{@render wordmarkPart("inline-block text-display")}</div>
{/snippet}

{#snippet markView()}
	<div class="flex flex-wrap items-end justify-center gap-6">
		{#each [16, 24, 32, 48, 72, 120] as size (size)}
			<span class={cn(size > 72 && "max-sm:hidden")}>{@render markPart(size)}</span>
		{/each}
	</div>
{/snippet}

{#snippet headerView()}
	<div class="flex items-center justify-between gap-6 border-b pb-4">
		<span class="flex items-baseline gap-[0.35em] text-lg">
			{@render wordmarkPart("")}
			{#if config.maker}<span class="text-[0.78em] text-muted-foreground">{config.maker}</span>{/if}
		</span>
		<span class="hidden gap-6 text-sm text-muted-foreground sm:flex">
			<span>Projects</span>
			<span>Writing</span>
			<span>About</span>
		</span>
	</div>
{/snippet}

{#snippet signatureView()}
	<div class="@container overflow-hidden border-t pt-6">
		{@render wordmarkPart(SIGNATURE_BLOCK_CLASS, { fontSize: signatureSize(config.signature || name), letterSpacing: `${look.tracking - 0.03}em` }, config.signature || name)}
	</div>
{/snippet}

{#snippet toolbar()}
	<TabStrip variant="segmented" driver="pressed"
		label="Show"
		items={[
			{ value: "all", label: "All" },
			{ value: "wordmark", label: "Wordmark" },
			{ value: "mark", label: "Mark" },
			{ value: "header", label: "Header" },
			{ value: "signature", label: "Footer" },
		]}
		value={show}
		onvaluechange={(v) => (show = v as Show)}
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
	<Select.Root type="single" value={backdrop} onValueChange={(v) => { if (v) backdrop = v as Backdrop; }}>
		<Select.Trigger aria-label="Background">{backdrops.find((b) => b.value === backdrop)?.label}</Select.Trigger>
		<Select.Content>
			{#each backdrops as b (b.value)}<Select.Item value={b.value} label={b.label} />{/each}
		</Select.Content>
	</Select.Root>
	{#if moving}
		<div class="ms-auto flex gap-1">
			<Button variant="ghost" size="icon" aria-label={paused ? "Play" : "Pause"} title={paused ? "Play" : "Pause"} onclick={() => (paused = !paused)}>
				{#if paused}<Play class="lucide" />{:else}<Pause class="lucide" />{/if}
			</Button>
			<Button variant="ghost" size="icon" aria-label="Play again" title="Play again" onclick={() => (round += 1)}><RotateCcw class="lucide" /></Button>
		</div>
	{/if}
{/snippet}

{#snippet stage()}
	<div class={cn("flex min-h-full flex-col gap-8 p-6 sm:px-12 sm:py-8", show === "all" ? "justify-between" : "justify-center")}>
		{#if show === "all"}
			{@render headerView()}
			{@render wordmarkView()}
			{@render markView()}
			{#if family.length > 1}
				<div class="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm">
					{#each family as f, i (i)}
						<span class="inline-flex items-center gap-2 text-muted-foreground">
							{@render markPart(20, f.symbol)}
							{f.name}
						</span>
					{/each}
				</div>
			{/if}
			{@render signatureView()}
		{:else if show === "wordmark"}
			{@render wordmarkView()}
		{:else if show === "mark"}
			{@render markView()}
		{:else if show === "header"}
			{@render headerView()}
		{:else}
			{@render signatureView()}
		{/if}
	</div>
{/snippet}

{#snippet foot()}
	<p>Visitors who ask their device for reduced motion always see the logo still.</p>
{/snippet}

{#snippet nameGroup()}
	{@render Choice({ label: "Site", value: site, options: siteOptions, onChange: pickSite })}
	<div class={row}>
		<label for="logo-name" class="text-muted-foreground">Name</label>
		<Input
			id="logo-name"
			value={name}
			oninput={(e) => {
				name = e.currentTarget.value;
				site = OWN;
			}}
		/>
	</div>
	<div class={row}>
		<label for="logo-symbol" class="text-muted-foreground">Symbol</label>
		<Input
			id="logo-symbol"
			value={symbol}
			maxlength={3}
			oninput={(e) => {
				symbol = e.currentTarget.value;
				site = OWN;
			}}
		/>
	</div>
{/snippet}

{#snippet lettersGroup()}
	{@render Setting(slider("weight", "Weight", (v) => `${v}`))}
	{@render Setting(slider("tracking", "Letter spacing", em))}
	{@render Toggle({ label: "All lowercase", checked: look.lowercase, onChange: (lowercase) => set({ lowercase }) })}
	{@render ColorSetting(color("color", "Color"))}
{/snippet}

{#snippet squareGroup()}
	{@render Choice({ label: "Shape", value: look.shape, options: shapes, onChange: (shape) => set({ shape: shape as SquareShape }) })}
	{#if look.shape !== "none"}
		{@render Setting(slider("size", "Size", em))}
		{@render Setting(slider("gap", "Room before it", em))}
		{@render Setting(slider("lift", "Lifted", em))}
		{@render ColorSetting(color("square", "Color"))}
	{/if}
{/snippet}

{#snippet markGroup()}
	{@render ColorSetting(color("tile", "Tile"))}
	{@render ColorSetting(color("symbol", "Letters"))}
	{@render ColorSetting(color("markSquare", "Square"))}
	{@render Setting(slider("corner", "Round corners", (v) => (v === 50 ? "Circle" : `${v}%`)))}
	{@render Setting(slider("symbolSize", "Letter size", em))}
	{@render Setting(slider("markSize", "Square size", em))}
{/snippet}

{#snippet plateGroup()}
	{@render ColorSetting(color("plate", "Color"))}
	{#if look.plate !== "none" || wearsMaterial(look, "plate")}
		{@render Setting(slider("platePad", "Room inside", em))}
		{@render Setting(slider("plateCorner", "Round corners", em))}
	{/if}
{/snippet}

{#snippet materialGroup()}
	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-4 gap-2">
			<button type="button" aria-pressed={look.material === "none"} onclick={() => set({ material: "none" })} class={swatch}>
				<span class="grid aspect-square w-full place-items-center bg-muted text-xs text-muted-foreground">None</span>
				<span class="block truncate px-2 py-1 text-xs">Plain</span>
			</button>
			{#each allMaterials ? brandFirst : brandMaterials as id (id)}
				<button type="button" aria-pressed={look.material === id} title={materialName(id)} onclick={() => set({ material: id })} class={swatch}>
					<img src={shaderPosters[id]?.src} srcset={shaderPosters[id]?.srcset} sizes="9rem" alt="" width="960" height="600" loading="lazy" decoding="async" class="aspect-square w-full object-cover" />
					<span class="block truncate px-2 py-1 text-xs">{materialName(id)}</span>
				</button>
			{/each}
		</div>
		<Button variant="ghost" size="sm" class="self-start text-muted-foreground" onclick={() => (allMaterials = !allMaterials)}>
			{allMaterials ? "Only the brand's materials" : `All ${shaderLooks.length} materials`}
		</Button>
	</div>
	{#if look.material !== "none"}
		{@render Choice({ label: "Used on", value: look.materialOn, options: materialParts, onChange: (materialOn) => set({ materialOn: materialOn as MaterialPart }) })}
		{@render Setting(slider("materialFill", "On the face", (v) => (v === 0 ? "None" : percent(v))))}
		{@render Setting(slider("materialEdge", "Border", (v) => (v === 0 ? "None" : em(v))))}
		{@render Setting(slider("materialZoom", "Zoom", (v) => `${Number(v.toFixed(2))}×`))}
		{@render Setting(slider("materialX", "Across", (v) => `${v}%`))}
		{@render Setting(slider("materialY", "Down", (v) => `${v}%`))}
	{/if}
{/snippet}

{#snippet squareMovesGroup()}
	{@render Choice({ label: "Square", value: look.squareMove, options: squareMoves, onChange: (squareMove) => set({ squareMove: squareMove as SquareMove }) })}
	{#if look.squareMove !== "still"}
		{@render Setting(slider("squareSeconds", "Takes", seconds))}
		{@render Setting(slider("squareRest", "Rests for", seconds))}
		{#if look.squareMove !== "blink" && look.squareMove !== "spin"}
			{@render Setting(slider("squareAmount", "How much", percent))}
		{/if}
	{/if}
{/snippet}

{#snippet textMovesGroup()}
	{@render Choice({ label: "Letters", value: look.textMove, options: textMoves, onChange: (textMove) => set({ textMove: textMove as TextMove }) })}
	{#if look.textMove !== "still"}
		{@render Setting(slider("textSeconds", "Takes", seconds))}
		{@render Setting(slider("textRest", "Rests for", seconds))}
		{#if look.textMove === "wave"}
			{@render Setting(slider("textAmount", "How high", percent))}
		{:else if look.textMove === "shimmer"}
			{@render Setting(slider("shineWidth", "Band width", percent))}
			{@render ColorSetting(color("shine", "Band color"))}
		{/if}
	{/if}
{/snippet}

{#snippet surfaceMovesGroup()}
	{@render Choice({ label: "Tile and plate", value: look.surfaceMove, options: surfaceMoves, onChange: (surfaceMove) => set({ surfaceMove: surfaceMove as SurfaceMove }) })}
	{#if look.surfaceMove !== "still"}
		{@render Setting(slider("surfaceSeconds", "Takes", seconds))}
		{@render Setting(slider("surfaceRest", "Rests for", seconds))}
		{@render Setting(slider("surfaceAmount", look.surfaceMove === "shimmer" ? "Sheen width" : look.surfaceMove === "drift" ? "How far" : "How much", percent))}
		{#if look.surfaceMove === "drift" && look.material === "none"}
			<p class="text-sm text-muted-foreground">Drift moves the material. Pick one under Material first.</p>
		{/if}
		{#if look.surfaceMove === "shimmer"}
			{@render ColorSetting(color("sheen", "Sheen color"))}
		{/if}
	{/if}
{/snippet}

{#snippet motionGroup()}
	{@render squareMovesGroup()}
	{@render textMovesGroup()}
	{@render surfaceMovesGroup()}
	{@render Toggle({ label: "Play once, then stay still", checked: look.once, onChange: (once) => set({ once }) })}
	{@render Setting(slider("delay", "Starts after", seconds))}
{/snippet}

{#snippet wordmarkThumb(title: string)}
	<Wordmark name={name || " "} look={thumb(title)} class="text-xl" />
{/snippet}

{#snippet markThumb(title: string)}
	<Mark symbol={symbol || " "} size={56} look={thumb(title)} />
{/snippet}

{#snippet looks()}
	<div class="flex flex-col gap-6">
		{@render Looks({ items: toLooks(allLooks.slice(0, presets.length + 1)), picture: wordmarkThumb, onHover: (title) => (hovered = title) })}
		<section class="flex flex-col gap-3">
			<h2 class="text-sm font-medium">With a material</h2>
			{@render Looks({ items: toLooks(materialPresets), picture: markThumb, onHover: (title) => (hovered = title) })}
		</section>
	</div>
{/snippet}

<Tweaker
	name="logo"
	settings={{ logo: look }}
	{code}
	onLoad={load}
	onReset={() => (look = logoDefaults)}
	open={["Name", "Letters", "Square"]}
	stageClass={cn(mode, backdrop === "gray" && "band-gray", backdrop === "brand" && "band-brand")}
	{toolbar}
	{stage}
	{foot}
	{looks}
>
	{@render Group({ title: "Name", children: nameGroup })}
	{@render Group({ title: "Letters", children: lettersGroup })}
	{@render Group({ title: "Square", note: "The square at the end of the name.", children: squareGroup })}
	{@render Group({ title: "Mark", note: "The symbol and square on a tile, for favicons and app icons.", children: markGroup })}
	{@render Group({ title: "Plate", note: "A tile behind the wordmark, for a logo that needs its own background.", children: plateGroup })}
	{@render Group({ title: "Material", note: "Fills the tile and the plate, or only their border. The tile and plate colors sit over it as a veil.", children: materialGroup })}
	{@render Group({ title: "Motion", children: motionGroup })}
</Tweaker>
