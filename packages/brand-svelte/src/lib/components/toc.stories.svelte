<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Toc from './toc.svelte'

	const items = [
		{ id: 'install', label: 'Install' },
		{ id: 'quick-start', label: 'Quick start' },
		{ id: 'queries', label: 'Queries' },
		{ id: 'persistence', label: 'Persistence' },
	]

	const { Story } = defineMeta({
		id: 'custom-toc',
		title: 'Components/Navigation/Toc',
		component: Toc,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Toc {items} current="quick-start" />
</Story>

<Story name="Numbered" tags={['!dev', '!autodocs']} asChild>
	<Toc {items} current="queries" numbered />
</Story>
