<!-- The chains the picked coin can be sent on. Hidden when there is only one. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import BrandIcon from "../brand-icon.svelte";
	import type { DonateState } from "../crypto-donate.svelte.js";

	let { state, class: className }: { state: DonateState; class?: string } = $props();
</script>

{#if state.coin.routes.length > 1}
	<div data-slot="donate-chains" class={cn("flex flex-col gap-2.5", className)}>
		<p class="text-[0.8125rem] text-muted-foreground">{state.coin.ticker} is on {state.coin.routes.length} chains. Pick the one your wallet uses.</p>
		<div role="group" aria-label="Chain" class="flex flex-wrap gap-1.5">
			{#each state.coin.routes as r (r.chain.id)}
				<button
					type="button"
					aria-pressed={r.chain.id === state.route.chain.id}
					onclick={() => (state.chainId = r.chain.id)}
					class="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[0.8125rem] font-medium text-muted-foreground ring-1 ring-foreground/10 transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary/10 aria-pressed:text-primary aria-pressed:ring-primary/60 motion-reduce:transition-none dark:aria-pressed:bg-primary/15"
				>
					<BrandIcon icon={r.chain.icon} class="size-3" />
					{r.chain.name}
				</button>
			{/each}
		</div>
	</div>
{/if}
