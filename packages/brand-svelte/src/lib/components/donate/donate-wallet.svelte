<!-- Send from a browser wallet extension (MetaMask, Rabby, Coinbase). Shows only on EVM chains when one is installed. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Wallet from "@lucide/svelte/icons/wallet";
	import Marker from "../marker.svelte";
	import DonateText from "./donate-text.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import type { DonateOption, DonateRoute } from "../crypto-chains.js";
	import { sendFromWallet, toUnits, walletError, type Eip1193 } from "../crypto-donate.svelte.js";

	let { coin, route, class: className }: { coin: DonateOption; route: DonateRoute; class?: string } = $props();

	let provider = $state<Eip1193 | undefined>();
	let amount = $state("");
	let status = $state<{ kind: "idle" | "busy" | "sent" | "error"; text?: string }>({ kind: "idle" });

	$effect(() => {
		provider = (window as unknown as { ethereum?: Eip1193 }).ethereum;
	});

	$effect(() => {
		void route;
		status = { kind: "idle" };
	});

	async function send(e: SubmitEvent) {
		e.preventDefault();
		const units = toUnits(amount, route.decimals);
		if (!provider) return;
		if (!units) {
			status = { kind: "error", text: `Enter an amount in ${coin.ticker}.` };
			return;
		}
		status = { kind: "busy" };
		try {
			status = { kind: "sent", text: await sendFromWallet(provider, route, units) };
		} catch (err) {
			status = { kind: "error", text: walletError(err, route.chain.name) };
		}
	}
</script>

{#if provider && route.chain.chainId}
	<form data-slot="donate-wallet" class={cn("flex flex-col gap-2.5", className)} onsubmit={send}>
		<p class="text-sm text-foreground/85">Or send {coin.ticker} on {route.chain.name} from your browser wallet</p>
		<div class="flex gap-2">
			<div class="relative min-w-0 flex-1">
				<Input bind:value={amount} inputmode="decimal" placeholder="10" aria-label="Amount in {coin.ticker}" class="pr-16 font-mono shadow-none dark:bg-transparent" />
				<span class="pointer-events-none absolute inset-y-0 right-3 grid place-items-center font-mono text-xs text-muted-foreground"><DonateText text={coin.ticker} /></span>
			</div>
			<Button type="submit" disabled={status.kind === "busy"}>
				<Wallet class="lucide" />
				{status.kind === "busy" ? "Check your wallet" : "Send"}
			</Button>
		</div>
		{#if status.kind === "sent"}
			<p class="flex min-w-0 items-center gap-2 text-[0.8125rem] text-foreground/80"><Marker filled class="text-success" />Sent. Thank you! <span class="truncate font-mono text-muted-foreground">{status.text}</span></p>
		{:else if status.kind === "error"}
			<p class="text-[0.8125rem] text-destructive">{status.text}</p>
		{/if}
	</form>
{/if}
