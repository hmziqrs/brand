<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Switch } from "$brand/ui/switch/index.js";
	import { brandStrings } from "$brand/site.js";

	type Kind = { id: string; label: string; body: string };
	/** The button words. Defaults: "Only essential", "Accept all", "Choose", "Save my choices", "Back". */
	type Labels = { decline?: string; accept?: string; choose?: string; save?: string; back?: string };

	const t = brandStrings().consent;

	let {
		kinds = [
			{ id: "analytics", label: t.analytics, body: t.analyticsNote },
			{ id: "marketing", label: "Marketing", body: "Remembers you across sites to show related ads." },
		],
		policy = "#",
		title = t.title,
		lede = t.lede,
		labels = {},
		variant = "card",
		onsave,
		class: className,
	}: {
		kinds?: Kind[];
		policy?: string;
		/** The heading; default "Cookies". `false` leaves it out and the lede names the banner. */
		title?: string | false;
		lede?: string;
		/** The button words, each optional. */
		labels?: Labels;
		/** card sits in a corner; bar runs along the bottom. */
		variant?: "card" | "bar";
		onsave?: (allowed: string[]) => void;
		class?: string;
	} = $props();

	const words = $derived({
		decline: labels.decline ?? t.decline,
		accept: labels.accept ?? t.accept,
		choose: labels.choose ?? t.choose,
		save: labels.save ?? t.save,
		back: labels.back ?? t.back,
	});
	const uid = $props.id();

	let choosing = $state(false);
	let allowed = $state<Record<string, boolean>>({});

	function save(list: string[]) {
		onsave?.(list);
	}
</script>

<section aria-labelledby={title === false ? `${uid}-lede` : `${uid}-title`} data-slot="consent-banner" data-variant={variant} class={cn("flex flex-col gap-4 bg-background p-5 shadow-xl ring-1 ring-foreground/10", variant === "card" ? "max-w-sm rounded-xl" : "w-full rounded-none border-t sm:flex-row sm:items-center sm:justify-between", className)}>
	<div class="flex flex-col gap-1.5">
		{#if title !== false}<h2 id={`${uid}-title`} class="text-sm font-medium">{title}</h2>{/if}
		<p id={`${uid}-lede`} class="text-sm leading-relaxed text-muted-foreground">{lede} <a href={policy} class="text-foreground underline underline-offset-4">{t.policy}</a></p>
	</div>
	{#if choosing}
		<ul class="flex flex-col divide-y rounded-lg border">
			<li class="flex items-center justify-between gap-4 px-3 py-2.5"><span class="flex flex-col"><span class="text-sm font-medium">{t.essential}</span><span class="text-xs text-muted-foreground">{t.essentialNote}</span></span><Switch checked disabled aria-label={t.essentialLabel} /></li>
			{#each kinds as k (k.id)}
				<li class="flex items-center justify-between gap-4 px-3 py-2.5"><span class="flex flex-col"><span class="text-sm font-medium">{k.label}</span><span class="text-xs text-muted-foreground">{k.body}</span></span><Switch bind:checked={allowed[k.id]} aria-label={k.label} /></li>
			{/each}
		</ul>
		<div class="flex gap-2"><Button size="sm" onclick={() => save(kinds.filter((k) => allowed[k.id]).map((k) => k.id))}>{words.save}</Button><Button size="sm" variant="ghost" onclick={() => (choosing = false)}>{words.back}</Button></div>
	{:else}
		<div class="flex shrink-0 flex-wrap gap-2">
			<Button size="sm" variant="outline" onclick={() => save([])}>{words.decline}</Button>
			<Button size="sm" variant="outline" onclick={() => save(kinds.map((k) => k.id))}>{words.accept}</Button>
			<Button size="sm" variant="ghost" onclick={() => (choosing = true)}>{words.choose}</Button>
		</div>
	{/if}
</section>
