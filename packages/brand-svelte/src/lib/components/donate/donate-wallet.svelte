<!-- Send from a browser wallet extension (MetaMask, Rabby, Coinbase). Shows only on EVM chains when one is installed; lists every wallet that announces itself. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import Wallet from "@lucide/svelte/icons/wallet";
	import Marker from "../marker.svelte";
	import DonateText from "./donate-text.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import type { DonateOption, DonateRoute } from "../crypto-chains.js";
	import { discoverWallets, sendFromWallet, toUnits, waitForReceipt, walletError, type FoundWallet, type SendStep } from "../crypto-donate.svelte.js";

	let { coin, route, class: className }: { coin: DonateOption; route: DonateRoute; class?: string } = $props();

	type Status =
		| { kind: "idle" }
		| { kind: "busy"; step: SendStep }
		| { kind: "sent"; hash: string; amount: string; confirmed?: boolean }
		| { kind: "error"; text: string };

	let wallets = $state<FoundWallet[]>([]);
	let walletId = $state<string>();
	let amount = $state("");
	let status = $state<Status>({ kind: "idle" });

	const wallet = $derived(wallets.find((w) => w.id === walletId) ?? wallets[0]);
	const steps = $derived<{ id: SendStep; label: string }[]>([
		{ id: "connect", label: `Connect ${wallet?.name ?? "your wallet"}` },
		{ id: "network", label: `Switch to ${route.chain.name}` },
		{ id: "confirm", label: "Approve the payment in the wallet" },
		{ id: "chain", label: `Wait for ${route.chain.name} to include it` },
	]);
	const explorer = $derived(route.chain.explorer ? new URL(route.chain.explorer).host : undefined);

	$effect(() => discoverWallets((list) => (wallets = list)));

	$effect(() => {
		void route;
		status = { kind: "idle" };
	});

	async function send(e: SubmitEvent) {
		e.preventDefault();
		if (!wallet) return;
		const units = toUnits(amount, route.decimals);
		if (!units) {
			status = { kind: "error", text: `Enter an amount in ${coin.ticker}.` };
			return;
		}
		const sending = route;
		const provider = wallet.provider;
		try {
			const hash = await sendFromWallet(provider, sending, units, (step) => (status = { kind: "busy", step }));
			if (sending !== route) return;
			status = { kind: "busy", step: "chain" };
			const confirmed = await waitForReceipt(provider, hash);
			if (sending !== route) return;
			status = confirmed === false ? { kind: "error", text: `${route.chain.name} rejected the payment. Nothing left your wallet but the network fee.` } : { kind: "sent", hash, amount, confirmed };
		} catch (err) {
			if (sending === route) status = { kind: "error", text: walletError(err, sending.chain.name) };
		}
	}
</script>

{#if wallet && route.chain.chainId}
	<form data-slot="donate-wallet" class={cn("flex flex-col gap-3", className)} onsubmit={send}>
		<p class="text-sm text-foreground/85">Or send {coin.ticker} on {route.chain.name} from your browser wallet</p>
		{#if wallets.length > 1}
			<div role="radiogroup" aria-label="Wallet" class="flex flex-wrap gap-1.5">
				{#each wallets as w (w.id)}
					<button
						type="button"
						role="radio"
						aria-checked={w.id === wallet.id}
						disabled={status.kind === "busy"}
						onclick={() => (walletId = w.id)}
						class={cn(
							"inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-[0.8125rem] font-medium ring-1 ring-foreground/10 transition-colors outline-none hover:ring-primary/50 focus-visible:ring-3 focus-visible:ring-ring/60 disabled:opacity-50 motion-reduce:transition-none",
							w.id === wallet.id && "text-primary ring-primary/70",
						)}
					>
						{#if w.icon}<img src={w.icon} alt="" class="size-4 rounded-[4px]" />{:else}<Wallet class="lucide size-4" />{/if}
						{w.name}
					</button>
				{/each}
			</div>
		{/if}
		{#if status.kind === "busy"}
			{@const step = status.step}
			{@const at = steps.findIndex((s) => s.id === step)}
			<ol class="flex flex-col gap-2 rounded-xl p-4 ring-1 ring-foreground/10" aria-live="polite">
				{#each steps as s, i (s.id)}
					<li class={cn("flex items-center gap-2.5 text-sm", i > at && "text-muted-foreground", i === at && "font-medium")}>
						<Marker filled={i < at} class={cn(i < at ? "text-success" : i === at ? "text-primary" : "text-foreground/30")} />
						{s.label}
						{#if i === at}<span class="ml-auto font-mono text-xs text-primary">{s.id === "chain" ? "pending" : "waiting"}</span>{/if}
					</li>
				{/each}
			</ol>
		{:else if status.kind === "sent"}
			<div class="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-success/40" aria-live="polite">
				<p class="flex items-center gap-2.5 text-sm font-medium"><Marker filled class="text-success" />Sent {status.amount} {coin.ticker} on {route.chain.name}. Thank you!</p>
				<p class="truncate font-mono text-xs text-muted-foreground">{status.hash}</p>
				<div class="flex flex-wrap items-center gap-2">
					{#if route.chain.explorer}
						<Button href={`${route.chain.explorer}${status.hash}`} target="_blank" rel="noreferrer" variant="outline" size="sm">View on {explorer}<ArrowUpRight class="lucide" /></Button>
					{/if}
					<Button type="button" variant="ghost" size="sm" onclick={() => ((status = { kind: "idle" }), (amount = ""))}>Send another</Button>
				</div>
			</div>
		{:else}
			<div class="flex gap-2">
				<div class="relative min-w-0 flex-1">
					<Input bind:value={amount} inputmode="decimal" placeholder="10" aria-label="Amount in {coin.ticker}" class="pr-16 font-mono shadow-none dark:bg-transparent" />
					<span class="pointer-events-none absolute inset-y-0 right-3 grid place-items-center font-mono text-xs text-muted-foreground"><DonateText text={coin.ticker} /></span>
				</div>
				<Button type="submit">
					<Wallet class="lucide" />
					Send
				</Button>
			</div>
			{#if status.kind === "error"}
				<p class="text-[0.8125rem] text-destructive">{status.text}</p>
			{/if}
		{/if}
	</form>
{/if}
