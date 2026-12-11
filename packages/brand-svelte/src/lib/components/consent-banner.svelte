<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Switch } from "$brand/ui/switch/index.js";
	import { brandStrings } from "$brand/site.js";
	import { CONSENT_EVENT, CONSENT_KEY, readConsent, writeConsent } from "@hmziqrs/brand-core/consent";
	import { focusRing } from "@hmziqrs/brand-core/recipes";
	import type { ConsentBannerProps } from "@hmziqrs/brand-core/props";
	import Cookie from "@lucide/svelte/icons/cookie";
	import IconTile from "./icon-tile.svelte";

	const t = brandStrings().consent;

	let {
		kinds = [{ id: "analytics", label: t.analytics, body: t.analyticsNote }],
		policy,
		title = t.title,
		lede = t.lede,
		labels = {},
		variant = "card",
		floating = true,
		storageKey = CONSENT_KEY,
		onsave,
		class: className,
	}: ConsentBannerProps & { onsave?: (allowed: string[]) => void; class?: string } = $props();

	const words = $derived({
		decline: labels.decline ?? t.decline,
		accept: labels.accept ?? t.accept,
		choose: labels.choose ?? t.choose,
		save: labels.save ?? t.save,
		back: labels.back ?? t.back,
	});
	const uid = $props.id();
	const choose = $derived(kinds.length > 1);
	const card = $derived(variant === "card");

	let shown = $state(false);
	let choosing = $state(false);
	let allowed = $state<Record<string, boolean>>({});

	$effect(() => {
		const key = storageKey;
		if (readConsent(key) !== null) {
			shown = false;
			return;
		}
		shown = true;
		const hide = () => {
			if (readConsent(key) !== null) shown = false;
		};
		const onStorage = (event: StorageEvent) => {
			if (event.key === key) hide();
		};
		window.addEventListener(CONSENT_EVENT, hide);
		window.addEventListener("storage", onStorage);
		return () => {
			window.removeEventListener(CONSENT_EVENT, hide);
			window.removeEventListener("storage", onStorage);
		};
	});

	function save(list: string[]) {
		writeConsent(Object.fromEntries(kinds.map((k) => [k.id, list.includes(k.id)])), storageKey);
		shown = false;
		onsave?.(list);
	}
</script>

<section
	aria-labelledby={title === false ? `${uid}-lede` : `${uid}-title`}
	data-slot="consent-banner"
	data-variant={variant}
	data-key={storageKey}
	data-kinds={JSON.stringify(kinds.map((k) => k.id))}
	hidden={!shown}
	class={cn(
		"z-50 bg-background text-foreground shadow-overlay ring-1 ring-foreground/10 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300",
		card ? "w-full max-w-sm rounded-overlay p-6" : "w-full border-t px-6 py-4",
		floating && (card ? "fixed inset-x-4 bottom-4 w-auto sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full" : "fixed inset-x-0 bottom-0"),
		className,
	)}
>
	<div class={cn("flex flex-col gap-4", !card && "mx-auto max-w-[82rem] md:flex-row md:items-center md:justify-between")}>
		<div class="flex items-start gap-3">
			<IconTile><Cookie class="lucide size-5" aria-hidden="true" /></IconTile>
			<div class="flex min-w-0 flex-col gap-1">
				{#if title !== false}<h2 id={`${uid}-title`} class="text-sm font-medium">{title}</h2>{/if}
				<p id={`${uid}-lede`} class="text-sm text-muted-foreground">
					{lede}
					{#if policy}
						<a href={policy} class={cn("rounded-control text-foreground underline underline-offset-4", focusRing)}>{t.policy}</a>
					{/if}
				</p>
			</div>
		</div>

		{#if choose}
			<ul data-consent-panel hidden={!choosing} class="flex flex-col divide-y rounded-control border">
				<li class="flex items-center justify-between gap-4 px-3 py-3">
					<span class="flex flex-col">
						<span class="text-sm font-medium">{t.essential}</span>
						<span class="text-xs text-muted-foreground">{t.essentialNote}</span>
					</span>
					<Switch checked disabled size="sm" aria-label={t.essentialLabel} />
				</li>
				{#each kinds as k (k.id)}
					<li class="flex items-center justify-between gap-4 px-3 py-3">
						<span class="flex flex-col">
							<span class="text-sm font-medium">{k.label}</span>
							<span class="text-xs text-muted-foreground">{k.body}</span>
						</span>
						<Switch bind:checked={() => allowed[k.id] ?? false, (value) => (allowed[k.id] = value)} size="sm" aria-label={k.label} />
					</li>
				{/each}
			</ul>
		{/if}

		<div data-consent-actions hidden={choosing} class="flex shrink-0 flex-wrap gap-2">
			<Button size="sm" variant="outline" onclick={() => save([])}>{words.decline}</Button>
			<Button size="sm" variant="outline" onclick={() => save(kinds.map((k) => k.id))}>{words.accept}</Button>
			{#if choose}<Button size="sm" variant="ghost" onclick={() => (choosing = true)}>{words.choose}</Button>{/if}
		</div>
		{#if choose}
			<div data-consent-save hidden={!choosing} class="flex flex-wrap gap-2">
				<Button size="sm" onclick={() => save(kinds.filter((k) => allowed[k.id]).map((k) => k.id))}>{words.save}</Button>
				<Button size="sm" variant="ghost" onclick={() => (choosing = false)}>{words.back}</Button>
			</div>
		{/if}
	</div>
</section>
