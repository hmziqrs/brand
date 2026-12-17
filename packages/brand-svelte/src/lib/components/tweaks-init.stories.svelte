<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import TweaksInit from './tweaks-init.svelte'
	import type { TweaksConfig } from '@hmziqrs/brand-core/tweaks'

	const config: TweaksConfig = {
		fields: [
			{ key: 'density', kind: 'segmented', label: 'Density', options: [{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }] },
			{ key: 'reduceMotion', kind: 'toggle', label: 'Reduce motion' },
		],
		defaults: { density: 'comfortable', reduceMotion: false },
	}

	const { Story } = defineMeta({
		id: 'piece-tweaks-init',
		title: 'Components/Site setup/Tweaks init',
		component: TweaksInit,
		parameters: { layout: 'padded' },
	})
</script>

<script lang="ts">
	import CodeBlock from './code-block.svelte'

	let injected = $state('')

	function readScript() {
		injected = document.head.querySelector('script[data-slot="tweaks-init"]')?.textContent ?? ''
	}
</script>

<Story name="Default" asChild>
	<div class="flex max-w-3xl flex-col gap-4">
		<TweaksInit {config} />
		<p class="text-sm text-muted-foreground">TweaksInit renders nothing in the page. It adds this script to the document head, where it restores saved tweaks before the page paints. Storybook renders on the client, so here the script is inserted but not run.</p>
		<div class="max-h-80 overflow-auto" {@attach readScript}><CodeBlock lang="typescript" label="script[data-slot=tweaks-init]" code={injected} /></div>
	</div>
</Story>
