<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import ThemeInit from './theme-init.svelte'

	const { Story } = defineMeta({
		id: 'piece-theme-init',
		title: 'Components/Site setup/Theme init',
		component: ThemeInit,
		parameters: { layout: 'padded' },
	})
</script>

<script lang="ts">
	import CodeBlock from './code-block.svelte'

	let injected = $state('')

	function readScript() {
		injected = document.head.querySelector('script[data-slot="theme-init"]')?.textContent ?? ''
	}
</script>

<Story name="Default" asChild>
	<div class="flex max-w-3xl flex-col gap-4">
		<ThemeInit />
		<p class="text-sm text-muted-foreground">ThemeInit renders nothing in the page. It adds this script to the document head, where it applies the saved light or dark theme before the page paints. Storybook renders on the client, so here the script is inserted but not run.</p>
		<div class="max-h-80 overflow-auto" {@attach readScript}><CodeBlock lang="typescript" label="script[data-slot=theme-init]" code={injected} /></div>
	</div>
</Story>
