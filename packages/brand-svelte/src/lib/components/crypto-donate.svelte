<!--
  Takes crypto donations. Coins and chains are separate: the visitor picks a
  coin (USDT), then the chain it travels on (Tron, Ethereum, Solana…), and
  gets that chain's address as a QR code and text. On EVM chains with a
  browser wallet installed they can also send straight from the extension.
  Build `options` with `donateOptions` from `crypto-chains.ts`.

  Looks: panel (coin grid beside a solid oxide panel), compact (one narrow
  card with a searchable coin picker, for a sidebar or a popover), rows
  (one ruled row per coin that opens in place), band (a full-width orange
  section).
-->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
	import type { Snippet } from "svelte";
	import BrandIcon from "./brand-icon.svelte";
	import Marker from "./marker.svelte";
	import * as Command from "$brand/ui/command/index.js";
	import * as Popover from "$brand/ui/popover/index.js";
	import type { DonateOption } from "./crypto-chains.js";
	import { DonateState } from "./crypto-donate.svelte.js";
	import DonateAddress from "./donate/donate-address.svelte";
	import DonateChains from "./donate/donate-chains.svelte";
	import DonateCoins from "./donate/donate-coins.svelte";
	import DonateQr from "./donate/donate-qr.svelte";
	import DonateRings from "./donate/donate-rings.svelte";
	import DonateText from "./donate/donate-text.svelte";
	import DonateSearch from "./donate/donate-search.svelte";
	import DonateWallet from "./donate/donate-wallet.svelte";

	let {
		options,
		variant = "panel",
		/** The coin picked first, by id (`usdt`). */
		coin,
		/** The chain picked first, by id (`tron`), when the coin is on it. */
		chain,
		kicker = "› Crypto",
		title = "Send some crypto",
		intro = "Pick a coin, then the chain your wallet sends on. Scan the code or copy the address.",
		/** The line at the bottom with an orange ring, e.g. who to email when a coin is missing. */
		note,
		/** Called with the picked coin and chain whenever either changes, e.g. to turn a coin scene. */
		onPick,
		class: className,
	}: {
		options: readonly DonateOption[];
		variant?: "panel" | "compact" | "rows" | "band";
		coin?: string;
		chain?: string;
		kicker?: string;
		title?: string;
		intro?: string;
		note?: Snippet | string;
		onPick?: (coin: string, chain: string) => void;
		class?: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	const s = new DonateState(options, coin, chain);
	let picker = $state(false);
	let rowsOpen = $state(true);

	$effect(() => {
		onPick?.(s.coin.id, s.route.chain.id);
	});

	const qrLabel = $derived(`${s.coin.ticker} address on ${s.route.chain.name} as a QR code`);
</script>

{#snippet head(big = false)}
	<p class="font-mono text-xs tracking-[0.14em] text-primary uppercase">{kicker}</p>
	<h3 class={cn("mt-5 font-medium", big ? "text-4xl leading-[1.02] tracking-[-0.04em] md:text-[3.25rem]" : "text-[1.75rem] leading-tight tracking-[-0.03em]")}>{title}</h3>
	<p class={cn("mt-3 max-w-[34rem] leading-snug text-foreground/85", big ? "text-lg" : "text-[1rem]")}>{intro}</p>
{/snippet}

{#snippet noteLine()}
	{#if note}
		<p class="flex items-center gap-2 text-sm text-foreground/80">
			<Marker class="text-primary" />
			<span>{#if typeof note === "string"}{note}{:else}{@render note()}{/if}</span>
		</p>
	{/if}
{/snippet}

{#if variant === "panel"}
	<section data-slot="crypto-donate" data-variant="panel" class={cn("grid min-w-0 overflow-hidden rounded-2xl ring-1 ring-foreground/10 md:grid-cols-[minmax(0,1fr)_21rem]", className)}>
		<div class="flex min-w-0 flex-col gap-7 p-6 sm:p-8">
			<div>{@render head()}</div>
			<div class="flex flex-col gap-3">
				<DonateSearch bind:value={s.query} />
				<DonateCoins state={s} />
			</div>
			<DonateChains state={s} />
			<DonateWallet coin={s.coin} route={s.route} class="border-t pt-6" />
			<div class="mt-auto">{@render noteLine()}</div>
		</div>
		<div class="band-orange relative isolate flex min-w-0 flex-col gap-5 overflow-hidden p-6 sm:p-8">
			<DonateRings seed={`donate ${s.coin.id} ${s.route.chain.id}`} color="var(--on-orange)" class="-z-10 w-3/4 opacity-60" />
			<p class="flex items-center gap-2 font-mono text-xs tracking-[0.14em] uppercase"><BrandIcon icon={s.coin.icon} /><DonateText text={`${s.coin.ticker} · ${s.route.chain.name}`} /></p>
			<DonateQr value={s.route.uri} icon={s.coin.icon} label={qrLabel} paper="var(--orange)" class="w-44 self-center" />
			<DonateAddress coin={s.coin} route={s.route} />
		</div>
	</section>
{:else if variant === "compact"}
	<section data-slot="crypto-donate" data-variant="compact" class={cn("flex w-full max-w-[24rem] min-w-0 flex-col gap-5 rounded-2xl p-6 ring-1 ring-foreground/10", className)}>
		<div>
			<p class="font-mono text-xs tracking-[0.14em] text-primary uppercase">{kicker}</p>
			<h3 class="mt-4 text-[1.375rem] leading-tight font-medium tracking-[-0.02em]">{title}</h3>
		</div>
		<Popover.Root bind:open={picker}>
			<Popover.Trigger
				class="flex h-12 w-full items-center gap-3 rounded-xl px-2 pr-3 text-left ring-1 ring-foreground/10 transition-shadow outline-none hover:ring-primary/50 focus-visible:ring-3 focus-visible:ring-ring/60 motion-reduce:transition-none"
				aria-label="Coin: {s.coin.name}"
			>
				<span class="grid size-8 shrink-0 place-items-center rounded-lg border"><BrandIcon icon={s.coin.icon} /></span>
				<span class="min-w-0 flex-1 truncate text-sm font-medium">{s.coin.name} <span class="font-mono text-xs font-normal text-muted-foreground">{s.coin.ticker}</span></span>
				<ChevronsUpDown class="lucide size-4 text-muted-foreground" />
			</Popover.Trigger>
			<Popover.Content align="start" class="w-(--bits-popover-anchor-width) p-0">
				<Command.Root>
					<Command.Input placeholder="Search coins or chains…" />
					<Command.List>
						<Command.Empty>No coin or chain by that name.</Command.Empty>
						<Command.Group>
							{#each s.options as c (c.id)}
								<Command.Item
									value={c.id}
									keywords={[c.name, c.ticker, ...c.routes.map((r) => r.chain.name)]}
									data-checked={c.id === s.coin.id}
									onSelect={() => {
										s.pick(c.id);
										picker = false;
									}}
								>
									<BrandIcon icon={c.icon} />
									<span>{c.name}</span>
									<span class="font-mono text-xs text-muted-foreground">{c.ticker}</span>
								</Command.Item>
							{/each}
						</Command.Group>
					</Command.List>
				</Command.Root>
			</Popover.Content>
		</Popover.Root>
		<DonateChains state={s} />
		<DonateQr value={s.route.uri} icon={s.coin.icon} label={qrLabel} class="w-44 self-center" />
		<DonateAddress coin={s.coin} route={s.route} />
		<DonateWallet coin={s.coin} route={s.route} class="border-t pt-5" />
		{@render noteLine()}
	</section>
{:else if variant === "rows"}
	<section data-slot="crypto-donate" data-variant="rows" class={cn("flex min-w-0 flex-col gap-7", className)}>
		<div>{@render head()}</div>
		<DonateSearch bind:value={s.query} class="max-w-[28rem]" />
		<ul class="border-t">
			{#each s.results as c (c.id)}
				{@const open = rowsOpen && c.id === s.coin.id}
				<li class="border-b">
					<button
						type="button"
						aria-expanded={open}
						onclick={() => {
							rowsOpen = !(rowsOpen && c.id === s.coin.id);
							s.pick(c.id);
						}}
						class="grid w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-1 py-4 text-left outline-none transition-colors hover:bg-foreground/4 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none sm:grid-cols-[2.5rem_10rem_minmax(0,1fr)_auto]"
					>
						<span class={cn("grid size-10 place-items-center rounded-[22%] border", open && "border-primary/60 text-primary")}><BrandIcon icon={c.icon} class="size-4" /></span>
						<span class="flex flex-col">
							<b class="font-medium">{c.name}</b>
							<span class="font-mono text-xs text-muted-foreground">{c.ticker}</span>
						</span>
						<span class="hidden min-w-0 flex-wrap gap-1.5 sm:flex">
							{#each c.routes as r (r.chain.id)}
								<span class="inline-flex h-5 items-center gap-1 rounded-4xl bg-secondary px-2 text-xs font-medium whitespace-nowrap text-secondary-foreground"><BrandIcon icon={r.chain.icon} class="size-2.5" />{r.chain.name}</span>
							{/each}
						</span>
						<ChevronDown class={cn("lucide size-4 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-180 text-primary")} />
					</button>
					{#if open}
						<div class="grid gap-6 px-1 pt-2 pb-7 sm:grid-cols-[11rem_minmax(0,1fr)] sm:pl-[3.375rem]">
							<DonateQr value={s.route.uri} icon={s.coin.icon} label={qrLabel} class="w-44 sm:w-full" />
							<div class="flex min-w-0 flex-col gap-5">
								<DonateChains state={s} />
								<DonateAddress coin={s.coin} route={s.route} class="max-w-[26rem]" />
								<DonateWallet coin={s.coin} route={s.route} class="max-w-[26rem]" />
							</div>
						</div>
					{/if}
				</li>
			{:else}
				<li class="border-b px-1 py-6 text-sm text-muted-foreground">No coin or chain called “{s.query}”.</li>
			{/each}
		</ul>
		{@render noteLine()}
	</section>
{:else}
	<section data-slot="crypto-donate" data-variant="band" class={cn("band-orange relative isolate overflow-hidden", className)}>
		<DonateRings seed={`donate band ${s.coin.id} ${s.route.chain.id}`} color="var(--on-orange)" class="-z-10 w-[42rem] max-w-full opacity-50" />
		<div class="mx-auto grid w-full max-w-[82rem] gap-12 px-6 py-16 md:py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
			<div class="flex min-w-0 flex-col gap-8">
				<div>{@render head(true)}</div>
				<div class="flex flex-col gap-3">
					<DonateSearch bind:value={s.query} class="max-w-[28rem]" />
					<DonateCoins state={s} />
				</div>
				{@render noteLine()}
			</div>
			<div class="flex min-w-0 flex-col gap-6 self-start rounded-2xl bg-background p-6 ring-1 ring-border sm:p-8 lg:mt-14">
				<div class="grid gap-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
					<DonateQr value={s.route.uri} icon={s.coin.icon} label={qrLabel} paper="var(--orange)" class="w-44 sm:w-full" />
					<div class="flex min-w-0 flex-col gap-5">
						<p class="flex items-center gap-2 font-mono text-xs tracking-[0.14em] uppercase"><BrandIcon icon={s.coin.icon} /><DonateText text={`${s.coin.ticker} · ${s.route.chain.name}`} /></p>
						<DonateChains state={s} />
					</div>
				</div>
				<DonateAddress coin={s.coin} route={s.route} />
				<DonateWallet coin={s.coin} route={s.route} />
			</div>
		</div>
	</section>
{/if}
