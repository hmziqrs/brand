<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import CryptoDonate from './crypto-donate.svelte'
	import Scene from './scene.svelte'
	import { donateOptions } from './crypto-chains'

	const options = donateOptions({
		evm: '0x52908400098527886E0F7030069857D2E4169EE7',
		bitcoin: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
		solana: 'mvines9iiHiQTysrwkJjGf2gb9Ex9jXJX8ns3qwf2kN',
		tron: 'TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7',
		ton: 'EQBvW8Z5huBkMJYdnfAEM5JqTNkuWX3diqYENkWsIL0XggGG',
		xrp: 'rEb8TK3gBgk5auZkwc6sHnwrGVJH8DuaLh',
		litecoin: 'ltc1qg82tpz2yqdsk7lsdn3wgy5pc3lsqfw2zexl8fu',
		dogecoin: 'DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L',
		monero: '44AFFq5kSiGBoZ4NMDwYtN18obc8AemS33DBLWs3H7otXft3XjrpDtQGv7SqSsaBYBb98uNbr2VBBEt7f2wfn3RVGQBEP3A',
		cardano: 'addr1qx2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3n0d3vllmyqwsx5wktcd8cc3sq835lu7drv2xwl2wywfgse35a3x',
	})

	const icons = options.map((o) => o.icon.path)

	const { Story } = defineMeta({
		title: 'Custom/Crypto donate',
		component: CryptoDonate,
		parameters: { layout: 'fullscreen' },
	})
</script>

<script>
	let pick = $state(0)
</script>

{#snippet email()}Coin not listed? Email <a href="mailto:hello@example.com" class="text-primary underline underline-offset-3">hello@example.com</a>.{/snippet}

<Story name="Panel" asChild>
	<div class="mx-auto max-w-[62rem] p-6 md:p-10">
		<CryptoDonate {options} coin="usdt" chain="tron" note={email} />
	</div>
</Story>

<Story name="Compact" asChild>
	<div class="grid min-h-svh place-items-center p-6">
		<CryptoDonate {options} variant="compact" title="Tip in crypto" note="Replies from a person · weekdays" />
	</div>
</Story>

<Story name="Rows" asChild>
	<div class="mx-auto max-w-[56rem] p-6 md:p-10">
		<CryptoDonate {options} variant="rows" coin="usdc" note={email} />
	</div>
</Story>

<Story name="Band" asChild>
	<div class="py-10">
		<CryptoDonate {options} variant="band" title="Keep it free. Chip in with crypto." intro="No account, no middleman. Pick a coin and the chain your wallet uses; it lands straight in my wallet." note={email} />
	</div>
</Story>

<Story name="Showcase" asChild>
	<div class="mx-auto grid max-w-[82rem] items-center gap-10 p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
		<Scene kind="coins" seed="donate" settings={{ icons, pick }} class="aspect-[4/3] w-full" />
		<CryptoDonate {options} variant="compact" class="justify-self-center" onPick={(c) => (pick = options.findIndex((o) => o.id === c))} />
	</div>
</Story>

<Story name="Coin scene" asChild>
	<div class="mx-auto max-w-[56rem] p-6 md:p-10">
		<Scene kind="coins" seed="coins" settings={{ icons, pick: 2 }} class="aspect-[16/10] w-full rounded-2xl ring-1 ring-foreground/10" />
	</div>
</Story>
