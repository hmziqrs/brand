<!-- Send straight from a browser wallet: EVM extensions, Solana and Bitcoin wallets, TronLink. Lists every installed wallet that can send on the picked chain; without one it names famous ones and offers the payment link. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import Wallet from "@lucide/svelte/icons/wallet";
	import Marker from "../marker.svelte";
	import DonateText from "./donate-text.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import type { DonateOption, DonateRoute } from "../crypto-chains.js";
	import { shortAddress } from "../crypto-donate.svelte.js";
	import { discoverWallets, famousWallets, fromUnits, toUnits, txUrl, walletError, type DonateWallet, type SendStep } from "../crypto-wallets.js";

	let { coin, route, class: className }: { coin: DonateOption; route: DonateRoute; class?: string } = $props();

	type Status =
		| { kind: "idle" }
		| { kind: "busy"; step: SendStep; hash?: string }
		| { kind: "sent"; hash: string; amount: string; confirmed?: boolean }
		| { kind: "error"; text: string };

	const familyName = { evm: "EVM", solana: "Solana", tron: "Tron", bitcoin: "Bitcoin" } as const;

	let all = $state<DonateWallet[]>([]);
	let walletId = $state<string>();
	let amount = $state("");
	let status = $state<Status>({ kind: "idle" });
	let holder = $state<{ account: string; balance?: bigint }>();

	const family = $derived(route.chain.family);
	const wallets = $derived(all.filter((w) => w.family === family && w.supports(route)));
	const wallet = $derived(wallets.find((w) => w.id === walletId) ?? wallets[0]);
	const busy = $derived(status.kind === "busy");
	const link = $derived(/^[a-z][a-z0-9+.-]*:/i.test(route.uri) ? route.uri : undefined);
	const steps = $derived(
		[
			{ id: "connect" as const, label: `Connect ${wallet?.name ?? "your wallet"}` },
			family === "evm" && { id: "network" as const, label: `Switch to ${route.chain.name}` },
			{ id: "confirm" as const, label: "Approve the payment in the wallet" },
			wallet?.confirm && { id: "chain" as const, label: `Wait for ${route.chain.name} to include it` },
		].filter((s) => !!s),
	);

	$effect(() => discoverWallets((list) => (all = list)));

	$effect(() => {
		void route;
		status = { kind: "idle" };
	});

	async function readHolder(w: DonateWallet, r: DonateRoute) {
		const account = await w.account(r).catch(() => undefined);
		if (w !== wallet || r !== route) return;
		holder = account ? { account } : undefined;
		if (!account) return;
		const balance = await w.balance(r, account).catch(() => undefined);
		if (w === wallet && r === route && holder?.account === account) holder = { account, balance };
	}

	$effect(() => {
		holder = undefined;
		if (wallet) void readHolder(wallet, route);
	});

	async function send(e: SubmitEvent) {
		e.preventDefault();
		if (!wallet) return;
		const units = toUnits(amount, route.decimals);
		if (!units) {
			status = { kind: "error", text: `Enter an amount in ${coin.ticker}.` };
			return;
		}
		if (holder?.balance !== undefined && units > holder.balance) {
			status = { kind: "error", text: `This wallet holds ${fromUnits(holder.balance, route.decimals)} ${coin.ticker} on ${route.chain.name}.` };
			return;
		}
		const r = route;
		const w = wallet;
		try {
			const hash = await w.send(r, units, (step) => (status = { kind: "busy", step }));
			if (r !== route) return;
			if (!w.confirm) {
				status = { kind: "sent", hash, amount };
			} else {
				status = { kind: "busy", step: "chain", hash };
				const confirmed = await w.confirm(r, hash);
				if (r !== route) return;
				status = confirmed === false ? { kind: "error", text: `${r.chain.name} rejected the payment. Only the network fee was spent.` } : { kind: "sent", hash, amount, confirmed };
			}
			void readHolder(w, r);
		} catch (err) {
			if (r === route) status = { kind: "error", text: walletError(err, coin.ticker, r.chain) };
			void readHolder(w, r);
		}
	}
</script>

{#snippet explorerLink(hash: string)}
	{@const url = txUrl(route.chain, hash)}
	{#if url}
		<Button href={url} target="_blank" rel="noreferrer" variant="outline" size="sm">View on {new URL(url).host}<ArrowUpRight class="lucide" /></Button>
	{/if}
{/snippet}

{#if family && wallet}
	<form data-slot="donate-wallet" class={cn("flex flex-col gap-3", className)} onsubmit={send}>
		<p class="text-sm text-foreground/85">Or send {coin.ticker} on {route.chain.name} from your browser wallet</p>
		{#if route.chain.testnet}
			<p class="flex items-center gap-2 font-mono text-xs text-primary"><Marker class="text-primary" />Test network · these coins are worth nothing</p>
		{/if}
		{#if wallets.length > 1}
			<div role="radiogroup" aria-label="Wallet" class="flex flex-wrap gap-1.5">
				{#each wallets as w (w.id)}
					<button
						type="button"
						role="radio"
						aria-checked={w.id === wallet.id}
						disabled={busy}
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
			{@const hash = status.hash}
			{@const at = steps.findIndex((s) => s.id === step)}
			<div class="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10" aria-live="polite">
				<ol class="flex flex-col gap-2">
					{#each steps as s, i (s.id)}
						<li class={cn("flex items-center gap-2.5 text-sm", i > at && "text-muted-foreground", i === at && "font-medium")}>
							<Marker filled={i < at} class={cn(i < at ? "text-success" : i === at ? "text-primary" : "text-foreground/30")} />
							{s.label}
							{#if i === at}<span class="ml-auto font-mono text-xs text-primary">{s.id === "chain" ? "pending" : "waiting"}</span>{/if}
						</li>
					{/each}
				</ol>
				{#if hash}<div>{@render explorerLink(hash)}</div>{/if}
			</div>
		{:else if status.kind === "sent"}
			<div class="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-success/40" aria-live="polite">
				<p class="flex items-center gap-2.5 text-sm font-medium"><Marker filled class="text-success" />Sent {status.amount} {coin.ticker} on {route.chain.name}. Thank you!</p>
				{#if status.confirmed === undefined}
					<p class="text-[0.8125rem] text-foreground/75">{family === "bitcoin" ? "Bitcoin takes about 10 minutes to include it." : `${route.chain.name} hasn't included it yet; the explorer shows when it does.`}</p>
				{/if}
				<p class="truncate font-mono text-xs text-muted-foreground">{status.hash}</p>
				<div class="flex flex-wrap items-center gap-2">
					{@render explorerLink(status.hash)}
					<Button type="button" variant="ghost" size="sm" onclick={() => ((status = { kind: "idle" }), (amount = ""))}>Send another</Button>
				</div>
			</div>
		{:else}
			<div class="flex gap-2">
				<div class="relative min-w-0 flex-1">
					<Input bind:value={amount} inputmode="decimal" autocomplete="off" placeholder="10" aria-label="Amount in {coin.ticker}" aria-invalid={status.kind === "error" || undefined} class="pr-16 font-mono shadow-none dark:bg-transparent" />
					<span class="pointer-events-none absolute inset-y-0 right-3 grid place-items-center font-mono text-xs text-muted-foreground"><DonateText text={coin.ticker} /></span>
				</div>
				<Button type="submit">
					<Wallet class="lucide" />
					Send
				</Button>
			</div>
			{#if holder}
				<p class="flex min-w-0 items-center gap-1.5 font-mono text-xs text-muted-foreground">
					<span class="truncate">From {shortAddress(holder.account)}</span>
					{#if holder.balance !== undefined}
						{@const held = `${fromUnits(holder.balance, route.decimals)} ${coin.ticker} available`}
						<span aria-hidden="true">·</span>
						{#if route.token}
							<button type="button" class="shrink-0 underline-offset-3 transition-colors outline-none hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline motion-reduce:transition-none" onclick={() => (amount = fromUnits(holder!.balance!, route.decimals, route.decimals))} title="Send all of it">{held}</button>
						{:else}
							<span class="shrink-0">{held}</span>
						{/if}
					{/if}
				</p>
			{/if}
			{#if status.kind === "error"}
				<p class="text-[0.8125rem] text-destructive" role="alert">{status.text}</p>
			{/if}
		{/if}
	</form>
{:else if family || link}
	<div data-slot="donate-wallet" class={cn("flex flex-col gap-2.5", className)}>
		{#if family}
			<p class="text-sm text-foreground/85">
				No {familyName[family]} wallet that reaches {route.chain.name} in this browser. Send from
				{#each famousWallets[family] as f, i (f.name)}{i ? (i === famousWallets[family].length - 1 ? " or " : ", ") : ""}<a href={f.url} target="_blank" rel="noreferrer" class="text-primary underline underline-offset-3">{f.name}</a>{/each}, or scan the code with a phone wallet.
			</p>
		{:else}
			<p class="text-sm text-foreground/85">Pay from a wallet app on this device, or scan the code with your phone.</p>
		{/if}
		{#if link}
			<Button href={link} variant="outline" size="sm" class="self-start"><Wallet class="lucide" />Open in wallet app</Button>
		{/if}
	</div>
{/if}
