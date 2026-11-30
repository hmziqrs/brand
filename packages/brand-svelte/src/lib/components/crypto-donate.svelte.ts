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

/** Sends from an injected EVM wallet: the chain's coin as value, a token through its `transfer`. Returns the transaction hash. */
export async function sendFromWallet(provider: Eip1193, route: DonateRoute, units: bigint): Promise<string> {
	const [from] = (await provider.request({ method: "eth_requestAccounts" })) as string[];
	await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${route.chain.chainId!.toString(16)}` }] });
	const word = (hex: string) => hex.replace(/^0x/, "").toLowerCase().padStart(64, "0");
	const tx = route.token
		? { from, to: route.token, data: `0xa9059cbb${word(route.address)}${word(units.toString(16))}` }
		: { from, to: route.address, value: `0x${units.toString(16)}` };
	return (await provider.request({ method: "eth_sendTransaction", params: [tx] })) as string;
}

export function walletError(e: unknown, chain: string) {
	const err = e as { code?: number; message?: string };
	if (err.code === 4001) return "Cancelled in the wallet.";
	if (err.code === 4902) return `Add ${chain} to your wallet first.`;
	return err.message ?? "The wallet refused.";
}
