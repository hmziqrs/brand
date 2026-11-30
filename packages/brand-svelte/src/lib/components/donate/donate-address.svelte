<!-- The receiving address for one coin on one chain, the token contract to check it against, a copy button and the wrong-chain warning. The address and contract decode in place when they change. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
	import CopyButton from "../copy-button.svelte";
	import type { DonateOption, DonateRoute } from "../crypto-chains.js";
	import { groupAddress, shortAddress } from "../crypto-donate.svelte.js";
	import DonateText from "./donate-text.svelte";

	let { coin, route, class: className }: { coin: DonateOption; route: DonateRoute; class?: string } = $props();
</script>

<div data-slot="donate-address" class={cn("flex min-w-0 flex-col gap-4", className)}>
	<div class="flex flex-col gap-1.5">
		<p class="text-[0.8125rem] text-muted-foreground">Your {coin.ticker} address on {route.chain.name}</p>
		<DonateText text={groupAddress(route.address)} class="font-mono text-[0.9375rem] leading-relaxed break-all" />
		<p class={cn("text-[0.8125rem] text-muted-foreground", !route.token && "invisible")}>
			Token contract <DonateText text={route.token ? shortAddress(route.token) : "—"} class="font-mono text-foreground" />
		</p>
	</div>
	<CopyButton text={route.address} label="Copy address" class="w-full" />
	<p class="flex gap-2 text-[0.8125rem] leading-snug text-muted-foreground">
		<TriangleAlert class="lucide mt-px size-3.5 shrink-0 text-warning in-[.band-orange]:text-current" />
		<span>Send {coin.ticker} on {route.chain.name} only. Sent on another chain, it may be lost.</span>
	</p>
</div>
