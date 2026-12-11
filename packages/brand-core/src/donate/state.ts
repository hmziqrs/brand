import { encode } from "uqr";
import type { DonateOption, DonateRoute } from "./chains.ts";
import type { DonateWallet, SendStep, WalletFamily } from "./wallets.ts";

export const familyName = { evm: "EVM", solana: "Solana", tron: "Tron", bitcoin: "Bitcoin" } as const satisfies Record<
  WalletFamily,
  string
>;

export function startState(options: readonly DonateOption[], coin?: string, chain?: string) {
  return { coinId: coin ?? options[0]?.id ?? "", chainId: chain ?? "" };
}

export const coinOf = (options: readonly DonateOption[], id: string): DonateOption => {
  const coin = options.find((o) => o.id === id) ?? options[0];
  if (!coin) throw new Error("Donate has no coin options");
  return coin;
};

export const routeOf = (coin: DonateOption, chainId: string): DonateRoute => {
  const route = coin.routes.find((r) => r.chain.id === chainId) ?? coin.routes[0];
  if (!route) throw new Error(`Donate option "${coin.id}" has no routes`);
  return route;
};

export function namedChainId(coin: DonateOption, query: string): string | undefined {
  const q = query.trim().toLowerCase();
  return q ? coin.routes.find((r) => r.chain.name.toLowerCase().includes(q))?.chain.id : undefined;
}

export function qrPath(data: string) {
  const qr = encode(data, { ecc: "H", border: 0 });
  let d = "";
  qr.data.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
  return { size: qr.size, d, data: qr.data };
}

export const groupAddress = (a: string) => a.match(/.{1,4}/g)?.join(" ") ?? a;

export const shortAddress = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

export const qrLabel = (coin: DonateOption, route: DonateRoute) =>
  `${coin.ticker} address on ${route.chain.name} as a QR code`;

export const payLink = (route: DonateRoute) => (/^[a-z][a-z0-9+.-]*:/i.test(route.uri) ? route.uri : undefined);

export function sendSteps(family: WalletFamily | undefined, wallet: DonateWallet | undefined, chainName: string) {
  const steps: { id: SendStep; label: string }[] = [
    { id: "connect", label: `Connect ${wallet?.name ?? "your wallet"}` },
  ];
  if (family === "evm") steps.push({ id: "network", label: `Switch to ${chainName}` });
  steps.push({ id: "confirm", label: "Approve the payment in the wallet" });
  if (wallet?.confirm) steps.push({ id: "chain", label: `Wait for ${chainName} to include it` });
  return steps;
}
