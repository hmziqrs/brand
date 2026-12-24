<script module lang="ts">
	import Ban from "@lucide/svelte/icons/ban";
	import Pipette from "@lucide/svelte/icons/pipette";
	import type { Snippet } from "svelte";
	import { paint } from "@hmziqrs/brand-core/logo";
	import * as Accordion from "$brand/ui/accordion/index.js";
	import * as Select from "$brand/ui/select/index.js";
	import { Slider } from "$brand/ui/slider/index.js";
	import { Switch } from "$brand/ui/switch/index.js";
	import { cn } from "$brand/brand-utils.js";

	// why: Bits UI snaps off-step slider values at mount and reports the snap as a change, so the slider takes the aligned value while the setting keeps the raw one.
	type SettingProps = {
		label: string;
		value: number;
		min: number;
		max: number;
		step: number;
		format: (v: number) => string;
		onChange: (v: number) => void;
	};
	type Option = { value: string; label: string };
	type ChoiceProps = { label: string; value: string; options: readonly Option[]; onChange: (value: string) => void };
	type ColorSettingProps = {
		label: string;
		value: string;
		options: readonly string[];
		onChange: (value: string) => void;
	};
	type ToggleProps = { label: string; checked: boolean; onChange: (checked: boolean) => void };
	type GroupProps = { title: string; note?: string; children: Snippet };
	export type Look = { name: string; note?: string; active: boolean; pick: () => void };
	type LooksProps = { items: readonly Look[]; picture?: Snippet<[string]>; onHover?: (name: string) => void };

	const row = "grid min-h-8 grid-cols-[8rem_minmax(0,1fr)] items-center gap-3 text-sm";

	let n = 0;
	const nextId = () => `tweaker-${(n += 1)}`;

	let probe: { el: HTMLElement; ctx: CanvasRenderingContext2D | null } | undefined;

	function toHex(color: string) {
		if (typeof document === "undefined") return undefined;
		if (!probe) {
			const el = document.createElement("span");
			el.hidden = true;
			document.body.append(el);
			probe = { el, ctx: document.createElement("canvas").getContext("2d", { willReadFrequently: true }) };
		}
		probe.el.style.color = color;
		const { ctx } = probe;
		if (!ctx) return undefined;
		ctx.clearRect(0, 0, 1, 1);
		ctx.fillStyle = getComputedStyle(probe.el).color;
		ctx.fillRect(0, 0, 1, 1);
		const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
		return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
	}

	function snapStep(value: number, min: number, step: number) {
		const decimals = (String(step).split(".")[1] ?? "").length;
		return Number((min + Math.ceil((value - min) / step - 0.5) * step).toFixed(decimals));
	}

	function colorName(value: string) {
		if (value === "current") return "Same as the text";
		if (value === "none") return "No color";
		const words = value.replaceAll("-", " ");
		return value.startsWith("#") ? value : words.charAt(0).toUpperCase() + words.slice(1);
	}

	const pickerStart = (value: string) => (/^#[0-9a-f]{6}$/i.test(value) ? value : toHex(paint(value)));

	export { Choice, ColorSetting, Group, Looks, Setting, Toggle, row };
</script>

<script lang="ts">
	import Download from "@lucide/svelte/icons/download";
	import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
	import CodeBlock from "$brand/components/code-block.svelte";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Label } from "$brand/ui/label/index.js";
	import { Textarea } from "$brand/ui/textarea/index.js";
	import Workbench from "./workbench.svelte";

	let {
		name,
		settings,
		code,
		onLoad,
		onReset,
		open: opened = [],
		locked,
		toolbar,
		stage,
		stageClass,
		foot,
		looks,
		children,
		exports,
	}: {
		name: string;
		settings: unknown;
		code?: string;
		onLoad: (pasted: unknown) => string | undefined;
		onReset: () => void;
		open?: string[];
		locked?: string;
		toolbar?: Snippet;
		stage: Snippet;
		stageClass?: string;
		foot?: Snippet;
		looks: Snippet;
		children: Snippet;
		exports?: Snippet;
	} = $props();

	const tabs = [
		{ value: "looks", label: "Looks" },
		{ value: "adjust", label: "Adjust" },
		{ value: "export", label: "Export" },
	];
	const pane = "min-w-0 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain";

	const json = $derived(JSON.stringify(settings, null, 2));
	let tab = $state("looks");
	let pasted = $state("");
	let message = $state<{ ok: boolean; text: string } | null>(null);
	const pasteId = nextId();
	const messageId = nextId();

	function download() {
		const url = URL.createObjectURL(new Blob([json + "\n"], { type: "application/json" }));
		const a = Object.assign(document.createElement("a"), { href: url, download: `${name}.json` });
		a.click();
		URL.revokeObjectURL(url);
	}

	function load() {
		let value: unknown;
		try {
			value = JSON.parse(pasted);
		} catch {
			message = { ok: false, text: "That isn't JSON. Paste the settings exactly as they were copied, braces included." };
			return;
		}
		const problem = onLoad(value);
		message = problem ? { ok: false, text: problem } : { ok: true, text: "Loaded." };
		if (!problem) pasted = "";
	}
</script>

{#snippet Setting({ label, value, min, max, step, format, onChange }: SettingProps)}
	{#each [nextId()] as id (id)}
		<div class={row}>
			<span {id} class="text-muted-foreground">{label}</span>
			<div class="flex min-w-0 items-center gap-3">
				<Slider type="single" aria-labelledby={id} {min} {max} {step} value={snapStep(value, min, step)} onValueChange={onChange} />
				<span class="w-16 shrink-0 text-end tabular-nums">{format(value)}</span>
			</div>
		</div>
	{/each}
{/snippet}

{#snippet Choice({ label, value, options, onChange }: ChoiceProps)}
	{#each [nextId()] as id (id)}
		<div class={row}>
			<label for={id} class="text-muted-foreground">{label}</label>
			<Select.Root type="single" {value} onValueChange={(next) => { if (next) onChange(next); }}>
				<Select.Trigger {id} size="sm" class="w-full min-w-0"><span class="truncate">{options.find((option) => option.value === value)?.label ?? value}</span></Select.Trigger>
				<Select.Content>
					{#each options as option (option.value)}<Select.Item value={option.value} label={option.label} />{/each}
				</Select.Content>
			</Select.Root>
		</div>
	{/each}
{/snippet}

{#snippet swatch(color: string)}
	<span class="grid size-4 shrink-0 place-items-center overflow-hidden rounded-control-inner border" style:background={color === "none" ? undefined : paint(color)}>
		{#if color === "none"}<Ban class="lucide size-3 text-muted-foreground" />{/if}
	</span>
{/snippet}

{#snippet ColorSetting({ label, value, options, onChange }: ColorSettingProps)}
	<div class={row}>
		<span class="text-muted-foreground">{label}</span>
		<div class="flex min-w-0 items-center gap-2">
			<Select.Root type="single" {value} onValueChange={(next) => { if (next) onChange(next); }}>
				<Select.Trigger size="sm" aria-label={`${label}: ${colorName(value)}`} class="min-w-0 flex-1">
					<span class="flex min-w-0 items-center gap-2">{@render swatch(value)}<span class="truncate">{colorName(value)}</span></span>
				</Select.Trigger>
				<Select.Content>
					{#each options as option (option)}
						<Select.Item value={option} label={colorName(option)}><span class="flex items-center gap-2">{@render swatch(option)}{colorName(option)}</span></Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
			<label title="Any color" class="relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-control border text-muted-foreground transition-colors hover:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
				<Pipette class="lucide size-4" />
				<input type="color" aria-label={`${label}: any color`} value={pickerStart(value)} onchange={(e) => onChange(e.currentTarget.value)} class="sr-only" />
			</label>
		</div>
	</div>
{/snippet}

{#snippet Toggle({ label, checked, onChange }: ToggleProps)}
	{#each [nextId()] as id (id)}
		<div class="flex min-h-8 items-center justify-between gap-3 text-sm">
			<label for={id} class="text-muted-foreground">{label}</label>
			<Switch {id} {checked} onCheckedChange={onChange} />
		</div>
	{/each}
{/snippet}

{#snippet Group({ title, note, children: body }: GroupProps)}
	<Accordion.Item value={title}>
		<Accordion.Trigger level={2} class="px-4">{title}</Accordion.Trigger>
		<Accordion.Content class="flex flex-col gap-3 px-4 pb-6">
			{#if note}<p class="mb-0! text-muted-foreground">{note}</p>{/if}
			{@render body()}
		</Accordion.Content>
	</Accordion.Item>
{/snippet}

{#snippet Looks({ items, picture, onHover }: LooksProps)}
	<ul class="grid grid-cols-2 gap-3">
		{#each items as item (item.name)}
			<li class="flex min-w-0">
				<button
					type="button"
					aria-pressed={item.active}
					onclick={item.pick}
					onpointerenter={() => onHover?.(item.name)}
					onpointerleave={() => onHover?.("")}
					onfocus={() => onHover?.(item.name)}
					onblur={() => onHover?.("")}
					class="flex w-full min-w-0 flex-col overflow-hidden rounded-control border text-start text-sm outline-none transition-colors hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
				>
					{#if picture}<span aria-hidden="true" class="relative grid h-24 w-full shrink-0 place-items-center overflow-hidden border-b">{@render picture(item.name)}</span>{/if}
					<span class="flex w-full min-w-0 flex-col gap-1 px-3 py-2">
						<span class="truncate font-medium">{item.name}</span>
						{#if item.note}<span class="text-muted-foreground">{item.note}</span>{/if}
					</span>
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet bar()}
	<TabStrip variant="segmented" driver="pressed" label="Panel" items={tabs} value={tab} onvaluechange={(value) => (tab = value)} />
	<Button variant="ghost" size="sm" class="text-muted-foreground" onclick={onReset}>
		<RotateCcw class="lucide" data-icon="inline-start" />
		<span class="sr-only sm:not-sr-only">Start again</span>
	</Button>
{/snippet}

{#snippet panel()}
	<div hidden={tab !== "looks"} class={cn(pane, "p-4")}>{@render looks()}</div>
	<div hidden={tab !== "adjust"} class={pane}>
		{#if locked}<p class="border-b p-4 text-sm text-muted-foreground">{locked}</p>{/if}
		<fieldset disabled={Boolean(locked)} inert={Boolean(locked)} class="min-w-0 disabled:opacity-50">
			<Accordion.Root type="multiple" value={opened}>{@render children()}</Accordion.Root>
		</fieldset>
	</div>
	<div hidden={tab !== "export"} class={cn(pane, "p-4")}>
		<div class="flex flex-col gap-6">
			{@render exports?.()}
			<section class="flex flex-col gap-3">
				<h2 class="text-sm font-medium">Your settings</h2>
				<CodeBlock code={json} lang="json" files={code ? [{ label: "Settings", code: json, lang: "json" }, { label: "Code", code, lang: "typescript" }] : undefined} class="[&_pre]:max-h-80 [&_pre]:overflow-auto" />
				<Button variant="outline" size="sm" class="self-start" onclick={download}>
					<Download class="lucide" data-icon="inline-start" />
					Download settings
				</Button>
			</section>
			<section class="flex flex-col gap-3">
				<Label for={pasteId}>Load settings</Label>
				<Textarea
					id={pasteId}
					bind:value={pasted}
					placeholder="Paste settings here"
					rows={3}
					aria-describedby={message ? messageId : undefined}
					aria-invalid={message ? !message.ok : undefined}
					class="font-mono text-sm"
				/>
				<div class="flex items-center gap-3">
					<Button variant="outline" size="sm" onclick={load} disabled={!pasted.trim()}>Load</Button>
					{#if message}
						<p id={messageId} role="status" class={message.ok ? "text-sm text-success" : "text-sm text-destructive"}>{message.text}</p>
					{/if}
				</div>
			</section>
		</div>
	</div>
{/snippet}

<Workbench {toolbar} {stage} {stageClass} {foot} {bar} {panel} {tab} />
