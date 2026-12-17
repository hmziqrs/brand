<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Bold from '@lucide/svelte/icons/bold'
	import Italic from '@lucide/svelte/icons/italic'
	import Toggle from './toggle.svelte'

	const { Story } = defineMeta({
		id: 'ui-base-toggle',
		title: 'Primitives/Inputs & Controls/Toggle',
		component: Toggle,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Toggle aria-label="Toggle bold">
		<Bold class="lucide size-4" />
	</Toggle>
</Story>

<Story name="Outline" tags={['!dev', '!autodocs']} asChild>
	<Toggle variant="outline" aria-label="Toggle italic">
		<Italic class="lucide size-4" />
	</Toggle>
</Story>

<Story name="With text" tags={['!dev', '!autodocs']} asChild>
	<Toggle variant="outline" aria-label="Toggle italic">
		<Italic class="lucide size-4" />
		Italic
	</Toggle>
</Story>

<Story name="Small" tags={['!dev', '!autodocs']} asChild>
	<Toggle size="sm" aria-label="Toggle bold">
		<Bold class="lucide size-4" />
	</Toggle>
</Story>

<Story name="Large" tags={['!dev', '!autodocs']} asChild>
	<Toggle size="lg" aria-label="Toggle bold">
		<Bold class="lucide size-4" />
	</Toggle>
</Story>

<Story name="Disabled" tags={['!dev', '!autodocs']} asChild>
	<Toggle disabled aria-label="Toggle bold">
		<Bold class="lucide size-4" />
	</Toggle>
</Story>
