<!-- The coins as a grid of outline tiles: logo, name, ticker and how many chains. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import BrandIcon from "../brand-icon.svelte";
	import type { DonateState } from "../crypto-donate.svelte.js";

	let { state, class: className }: { state: DonateState; class?: string } = $props();
</script>

<div data-slot="donate-coins" class={className}>
	{#if state.results.length}
		<div role="group" aria-label="Coin" class="grid grid-cols-2 gap-2 sm:grid-cols-3">
			{#each state.results as c (c.id)}
				<button
					type="button"
					aria-pressed={c.id === state.coin.id}
					onclick={() => state.pick(c.id)}
					class="flex min-w-0 items-center gap-2.5 rounded-xl p-2 pr-3 text-left ring-1 ring-foreground/10 transition-[box-shadow,background-color] outline-none hover:ring-primary/50 focus-visible:ring-3 focus-visible:ring-ring/60 aria-pressed:bg-primary/10 aria-pressed:ring-primary/60 motion-reduce:transition-none dark:aria-pressed:bg-primary/15"
				>
					<span class="grid size-8 shrink-0 place-items-center rounded-lg border"><BrandIcon icon={c.icon} /></span>
					<span class="flex min-w-0 flex-col">
						<span class="truncate text-sm font-medium">{c.name}</span>
						<span class="truncate font-mono text-[0.6875rem] text-muted-foreground">{c.ticker}{c.routes.length > 1 ? ` · ${c.routes.length} chains` : ""}</span>
					</span>
				</button>
			{/each}
		</div>
	{:else}
		<p class={cn("rounded-xl px-4 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10")}>No coin or chain called “{state.query}”.</p>
	{/if}
</div>
