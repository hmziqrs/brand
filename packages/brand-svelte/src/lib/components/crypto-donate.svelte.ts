import { searchOptions, type DonateOption, type DonateRoute } from "@hmziq/brand-core/donate/chains";
import { coinOf, namedChainId, routeOf, startState } from "@hmziq/brand-core/donate/state";

export { groupAddress, qrPath, shortAddress } from "@hmziq/brand-core/donate/state";

/** What the visitor picked, shared by every look of the donate card. */
export class DonateState {
	options: readonly DonateOption[];
	coinId = $state("");
	chainId = $state("");
	query = $state("");

	constructor(options: readonly DonateOption[], coin?: string, chain?: string) {
		this.options = options;
		const start = startState(options, coin, chain);
		this.coinId = start.coinId;
		this.chainId = start.chainId;
	}

	coin = $derived.by(() => coinOf(this.options, this.coinId));
	route: DonateRoute = $derived.by(() => routeOf(this.coin, this.chainId));
	results = $derived.by(() => searchOptions(this.options, this.query));

	/** Picks a coin, keeping the chain when the coin is on it too (or the chain the search named). */
	pick(id: string) {
		this.coinId = id;
		const named = namedChainId(coinOf(this.options, id), this.query);
		if (named) this.chainId = named;
	}
}
