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
