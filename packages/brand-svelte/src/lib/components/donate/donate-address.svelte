<!-- The receiving address for one coin on one chain, the token contract to check it against, a copy button and the wrong-chain warning. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
	import CopyButton from "../copy-button.svelte";
	import type { DonateOption, DonateRoute } from "../crypto-chains.js";
	import { groupAddress, shortAddress } from "../crypto-donate.svelte.js";

	let { coin, route, class: className }: { coin: DonateOption; route: DonateRoute; class?: string } = $props();
</script>

<div data-slot="donate-address" class={cn("flex min-w-0 flex-col gap-4", className)}>
	<div class="flex flex-col gap-1.5">
		<p class="text-[0.8125rem] text-muted-foreground">Your {coin.ticker} address on {route.chain.name}</p>
		<p class="font-mono text-[0.9375rem] leading-relaxed break-all">{groupAddress(route.address)}</p>
		{#if route.token}
			<p class="text-[0.8125rem] text-muted-foreground">Token contract <span class="font-mono text-foreground" title={route.token}>{shortAddress(route.token)}</span></p>
		{/if}
	</div>
	<CopyButton text={route.address} label="Copy address" class="w-full" />
	<p class="flex gap-2 text-[0.8125rem] leading-snug text-muted-foreground">
		<TriangleAlert class="lucide mt-px size-3.5 shrink-0 text-warning in-[.band-orange]:text-current" />
		Send {coin.ticker} on {route.chain.name} only. Sent on another chain, it may be lost.
	</p>
</div>
