import { encode } from "uqr";
import type { DonateOption, DonateRoute } from "./chains";
import type { DonateWallet, WalletFamily } from "./wallets";

export const familyName = { evm: "EVM", solana: "Solana", tron: "Tron", bitcoin: "Bitcoin" } as const satisfies Record<WalletFamily, string>;

export function startState(options: readonly DonateOption[], coin?: string, chain?: string) {
	return { coinId: coin ?? options[0]?.id ?? "", chainId: chain ?? "" };
}

export const coinOf = (options: readonly DonateOption[], id: string) => options.find((o) => o.id === id) ?? options[0];

export const routeOf = (coin: DonateOption, chainId: string): DonateRoute => coin.routes.find((r) => r.chain.id === chainId) ?? coin.routes[0];

export function namedChainId(coin: DonateOption, query: string): string | undefined {
	const q = query.trim().toLowerCase();
	return q ? coin.routes.find((r) => r.chain.name.toLowerCase().includes(q))?.chain.id : undefined;
}

/** A QR code as one SVG path in a `size`×`size` box, black modules only. */
export function qrPath(data: string) {
	const qr = encode(data, { ecc: "H", border: 0 });
	let d = "";
	qr.data.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
	return { size: qr.size, d, data: qr.data };
}

/** Space-separated groups of four characters. */
export const groupAddress = (a: string) => a.match(/.{1,4}/g)?.join(" ") ?? a;

/** Keeps the first 6 and last 4 characters, e.g. `0xdAC1…1ec7`. */
export const shortAddress = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

export const qrLabel = (coin: DonateOption, route: DonateRoute) => `${coin.ticker} address on ${route.chain.name} as a QR code`;

export const payLink = (route: DonateRoute) => (/^[a-z][a-z0-9+.-]*:/i.test(route.uri) ? route.uri : undefined);

export function sendSteps(family: WalletFamily | undefined, wallet: DonateWallet | undefined, chainName: string) {
	return [
		{ id: "connect" as const, label: `Connect ${wallet?.name ?? "your wallet"}` },
		family === "evm" && { id: "network" as const, label: `Switch to ${chainName}` },
		{ id: "confirm" as const, label: "Approve the payment in the wallet" },
		wallet?.confirm && { id: "chain" as const, label: `Wait for ${chainName} to include it` },
	].filter((s) => !!s);
}
