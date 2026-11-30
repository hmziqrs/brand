import { encode } from "uqr";
import { searchOptions, type DonateOption, type DonateRoute } from "./crypto-chains.js";

/** What the visitor picked, shared by every look of the donate card. */
export class DonateState {
	options: readonly DonateOption[];
	coinId = $state("");
	chainId = $state("");
	query = $state("");

	constructor(options: readonly DonateOption[], coin?: string, chain?: string) {
		this.options = options;
		this.coinId = coin ?? options[0]?.id ?? "";
		this.chainId = chain ?? "";
	}

	coin = $derived.by(() => this.options.find((o) => o.id === this.coinId) ?? this.options[0]);
	route: DonateRoute = $derived.by(() => this.coin.routes.find((r) => r.chain.id === this.chainId) ?? this.coin.routes[0]);
	results = $derived.by(() => searchOptions(this.options, this.query));

	/** Picks a coin, keeping the chain when the coin is on it too (or the chain the search named). */
	pick(id: string) {
		this.coinId = id;
		const q = this.query.trim().toLowerCase();
		const named = q && this.coin.routes.find((r) => r.chain.name.toLowerCase().includes(q));
		if (named) this.chainId = named.chain.id;
	}
}

/** A QR code as one SVG path in a `size`×`size` box, black modules only. */
export function qrPath(data: string) {
	const qr = encode(data, { ecc: "H", border: 0 });
	let d = "";
	qr.data.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
	return { size: qr.size, d, data: qr.data };
}

/** An address in groups of four, easier to check by eye. */
export const groupAddress = (a: string) => a.match(/.{1,4}/g)?.join(" ") ?? a;

/** `0xdAC1…1ec7`: enough to check a contract against an explorer. */
export const shortAddress = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

export type Eip1193 = { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> };

export function toUnits(input: string, decimals: number): bigint | undefined {
	const m = input.trim().match(new RegExp(`^(\\d*)(?:\\.(\\d{0,${decimals}}))?$`));
	if (!m || (!m[1] && !m[2])) return undefined;
	const units = BigInt(m[1] || "0") * 10n ** BigInt(decimals) + BigInt((m[2] ?? "").padEnd(decimals, "0") || "0");
	return units > 0n ? units : undefined;
}

export type SendStep = "connect" | "network" | "confirm" | "chain";

/** Sends from an EVM wallet: the chain's coin as value, a token through its `transfer`. Calls `onStep` as each wallet prompt opens. Returns the transaction hash. */
export async function sendFromWallet(provider: Eip1193, route: DonateRoute, units: bigint, onStep: (step: SendStep) => void = () => {}): Promise<string> {
	onStep("connect");
	const [from] = (await provider.request({ method: "eth_requestAccounts" })) as string[];
	const chainId = `0x${route.chain.chainId!.toString(16)}`;
	const current = (await provider.request({ method: "eth_chainId" }).catch(() => undefined)) as string | undefined;
	if (current?.toLowerCase() !== chainId) {
		onStep("network");
		await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
	}
	onStep("confirm");
	const word = (hex: string) => hex.replace(/^0x/, "").toLowerCase().padStart(64, "0");
	const tx = route.token
		? { from, to: route.token, data: `0xa9059cbb${word(route.address)}${word(units.toString(16))}` }
		: { from, to: route.address, value: `0x${units.toString(16)}` };
	return (await provider.request({ method: "eth_sendTransaction", params: [tx] })) as string;
}

/** Polls for the receipt until the chain includes the transaction. True when it went through, false when it reverted, undefined when it took too long. */
export async function waitForReceipt(provider: Eip1193, hash: string, { every = 1500, tries = 40 } = {}): Promise<boolean | undefined> {
	for (let i = 0; i < tries; i++) {
		const receipt = (await provider.request({ method: "eth_getTransactionReceipt", params: [hash] }).catch(() => null)) as { status?: string } | null;
		if (receipt) return receipt.status !== "0x0";
		await new Promise((r) => setTimeout(r, every));
	}
	return undefined;
}

/** A wallet extension found through EIP-6963, or the single injected `window.ethereum`. */
export type FoundWallet = { id: string; name: string; icon?: string; provider: Eip1193 };

/** Asks every installed wallet extension to announce itself. Calls `onChange` with the full list each time one answers; returns a stop function. */
export function discoverWallets(onChange: (wallets: FoundWallet[]) => void): () => void {
	const found = new Map<string, FoundWallet>();
	const injected = (window as unknown as { ethereum?: Eip1193 }).ethereum;
	const emit = () => onChange(found.size ? [...found.values()] : injected ? [{ id: "injected", name: "Browser wallet", provider: injected }] : []);
	const announce = (e: Event) => {
		const { info, provider } = (e as CustomEvent<{ info: { uuid: string; name: string; icon?: string }; provider: Eip1193 }>).detail;
		found.set(info.uuid, { id: info.uuid, name: info.name, icon: info.icon, provider });
		emit();
	};
	window.addEventListener("eip6963:announceProvider", announce);
	window.dispatchEvent(new Event("eip6963:requestProvider"));
	emit();
	return () => window.removeEventListener("eip6963:announceProvider", announce);
}

export function walletError(e: unknown, chain: string) {
	const err = e as { code?: number; message?: string };
	if (err.code === 4001) return "Cancelled in the wallet.";
	if (err.code === 4902) return `Add ${chain} to your wallet first.`;
	return err.message ?? "The wallet refused.";
}
